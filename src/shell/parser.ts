import type { Assign, CaseItem, CondExpr, ListNode, Node, ParamExp, ParamMod, Redir, Word, WordPart } from './ast';

export class ShellSyntaxError extends Error {
  constructor(
    msg: string,
    readonly line: number,
  ) {
    super(msg);
  }
}

class BadSubst {}

type WordTok = { k: 'word'; w: Word; pos: number };
type OpTok = { k: 'op'; v: string; fd: number | null; pos: number };
type Tok = WordTok | OpTok | { k: 'nl'; pos: number } | { k: 'eof'; pos: number };

const OPS = [
  '&>>', '<<<', '<<-', ';;&', '&&', '||', ';;', ';&', '((', '<<', '>>', '>&', '<&', '&>', '>|', '|&', '<>',
  '|', '&', ';', '(', ')', '<', '>',
];
const REDIR_OPS = new Set(['<', '>', '>>', '>|', '<<', '<<-', '<<<', '&>', '&>>', '>&', '<&', '<>']);
const META = ' \t\n\r;&|<>()';
const RESERVED_END = new Set(['then', 'elif', 'else', 'fi', 'do', 'done', 'esac', '}']);
const COND_UNARY = new Set([
  '-e', '-f', '-d', '-r', '-w', '-x', '-s', '-z', '-n', '-L', '-h', '-a', '-b', '-c', '-p', '-S', '-t', '-g',
  '-u', '-k', '-O', '-G', '-N', '-v',
]);
const COND_BINARY = new Set(['==', '=', '!=', '=~', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-nt', '-ot', '-ef']);
export const ASSIGN_RE = /^([A-Za-z_]\w*)(?:\[([^\]]*)\])?(\+?)=/;
export const DECL_BUILTINS = new Set(['local', 'declare', 'typeset', 'export', 'readonly']);

/** Text eines unquotierten Wortes (für Schlüsselwörter), sonst null. */
function kw(t: Tok): string | null {
  if (t.k !== 'word' || t.w.arr) return null;
  if (!t.w.parts.every((p) => p.t === 'lit')) return null;
  return t.w.parts.map((p) => (p as { v: string }).v).join('');
}

export function literalText(parts: WordPart[]): string {
  let s = '';
  for (const p of parts) {
    if (p.t === 'lit' || p.t === 'sq' || p.t === 'esc') s += p.v;
    else if (p.t === 'dq') s += literalText(p.parts);
    else if (p.t === 'param') s += '$' + p.p.name;
  }
  return s;
}

function newlinePositions(src: string): number[] {
  const out: number[] = [];
  for (let i = src.indexOf('\n'); i >= 0; i = src.indexOf('\n', i + 1)) out.push(i);
  return out;
}

const ANSI: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };

export class Parser {
  pos: number;
  private peeked: Tok | null = null;
  private heredocs: { r: Redir; delim: string; strip: boolean; line: number }[] = [];
  /** Warnungen (z. B. Here-Doc ohne Endmarke), die der Interpreter ausgibt. */
  warnings: { line: number; msg: string }[] = [];
  private readonly nls: number[];
  private dqDepth = 0;
  /** In "${x:-'…'}" sind einfache Anführungszeichen normale Zeichen. */
  private sqLiteral = false;

  constructor(
    private readonly src: string,
    pos = 0,
    private readonly lineBase = 0,
    nls?: number[],
  ) {
    this.pos = pos;
    this.nls = nls ?? newlinePositions(src);
  }

  lineAt(pos: number): number {
    let lo = 0;
    let hi = this.nls.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.nls[mid] < pos) lo = mid + 1;
      else hi = mid;
    }
    return lo + 1 + this.lineBase;
  }

  private err(msg: string, pos = this.pos): ShellSyntaxError {
    return new ShellSyntaxError(msg, this.lineAt(pos));
  }

  private unexpected(t: Tok): ShellSyntaxError {
    if (t.k === 'eof') return this.err('syntax error: unexpected end of file', t.pos);
    const s = t.k === 'nl' ? 'newline' : t.k === 'op' ? t.v : t.w.raw;
    return this.err(`syntax error near unexpected token \`${s}'`, t.pos);
  }

  // ---------- Lexer ----------

  private next(): Tok {
    let t: Tok;
    if (this.peeked) {
      t = this.peeked;
      this.peeked = null;
    } else t = this.lex();
    this.lastEnd = this.tokEnd.get(t) ?? this.pos;
    return t;
  }

  private peek(): Tok {
    if (!this.peeked) this.peeked = this.lex();
    return this.peeked;
  }

  private tokEnd = new WeakMap<Tok, number>();
  /** Endposition des zuletzt verbrauchten Tokens. */
  private lastEnd = 0;

  private lex(): Tok {
    const t = this.lexToken();
    this.tokEnd.set(t, this.pos);
    return t;
  }

  private lexToken(): Tok {
    const s = this.src;
    for (;;) {
      const c = s[this.pos];
      if (c === ' ' || c === '\t' || c === '\r') this.pos++;
      else if (c === '\\' && s[this.pos + 1] === '\n') this.pos += 2;
      else break;
    }
    if (s[this.pos] === '#') while (this.pos < s.length && s[this.pos] !== '\n') this.pos++;
    const start = this.pos;
    if (start >= s.length) {
      this.readHeredocs();
      return { k: 'eof', pos: start };
    }
    if (s[start] === '\n') {
      this.pos++;
      this.readHeredocs();
      return { k: 'nl', pos: start };
    }
    const m = /^(\d+)(<<<|<<-|<<|>>|>&|<&|>\||<>|>|<)/.exec(s.slice(start, start + 12));
    if (m) {
      this.pos += m[0].length;
      return { k: 'op', v: m[2], fd: Number(m[1]), pos: start };
    }
    if ((s[start] === '<' || s[start] === '>') && s[start + 1] === '(') {
      // Prozessersetzung <(…) / >(…)
      const sub = new Parser(s, start + 2, this.lineBase, this.nls);
      const node = sub.parseSubst();
      this.pos = sub.pos;
      const w = this.readWordParts((c) => META.includes(c));
      const part: WordPart = { t: 'procsub', dir: s[start] as '<' | '>', node };
      return { k: 'word', w: { parts: [part, ...w.parts], raw: s.slice(start, this.pos) }, pos: start };
    }
    for (const op of OPS) {
      if (s.startsWith(op, start)) {
        this.pos += op.length;
        return { k: 'op', v: op, fd: null, pos: start };
      }
    }
    const w = this.readWordParts((c) => META.includes(c));
    if (/^[A-Za-z_]\w*(\[[^\]]*\])?\+?=$/.test(w.raw) && s[this.pos] === '(') {
      this.pos++;
      const arr: Word[] = [];
      for (;;) {
        while (this.pos < s.length) {
          const ch = s[this.pos];
          if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') this.pos++;
          else if (ch === '#') while (this.pos < s.length && s[this.pos] !== '\n') this.pos++;
          else if (ch === '\\' && s[this.pos + 1] === '\n') this.pos += 2;
          else break;
        }
        if (this.pos >= s.length) throw this.err('syntax error: unexpected end of file');
        if (s[this.pos] === ')') {
          this.pos++;
          break;
        }
        const ew = this.readWordParts((c) => META.includes(c));
        if (!ew.raw) throw this.err(`syntax error near unexpected token \`${s[this.pos]}'`);
        arr.push(ew);
      }
      w.arr = arr;
      w.raw = s.slice(start, this.pos);
    }
    return { k: 'word', w, pos: start };
  }

  private readHeredocs(): void {
    const s = this.src;
    for (const h of this.heredocs) {
      const lines: string[] = [];
      let closed = false;
      while (this.pos < s.length) {
        let e = s.indexOf('\n', this.pos);
        if (e < 0) e = s.length;
        let line = s.slice(this.pos, e);
        this.pos = Math.min(e + 1, s.length);
        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (h.strip) line = line.replace(/^\t+/, '');
        if (line === h.delim) {
          closed = true;
          break;
        }
        lines.push(line);
      }
      if (!closed) {
        this.warnings.push({
          line: this.lineAt(this.pos),
          msg: `warning: here-document at line ${h.line} delimited by end-of-file (wanted \`${h.delim}')`,
        });
      }
      h.r.heredoc!.body = lines.length ? lines.join('\n') + '\n' : '';
    }
    this.heredocs = [];
  }

  /** Liest ein Wort bis stop(c) für ein unquotiertes Zeichen true liefert. */
  readWordParts(stop: (c: string) => boolean): Word {
    const s = this.src;
    const start = this.pos;
    const parts: WordPart[] = [];
    let lit = '';
    const flush = () => {
      if (lit) parts.push({ t: 'lit', v: lit });
      lit = '';
    };
    while (this.pos < s.length) {
      const c = s[this.pos];
      if (stop(c)) break;
      if (c === '\\') {
        const n = s[this.pos + 1];
        if (n === '\n') {
          this.pos += 2;
          continue;
        }
        if (n === undefined) {
          lit += '\\';
          this.pos++;
          continue;
        }
        flush();
        parts.push({ t: 'esc', v: n });
        this.pos += 2;
        continue;
      }
      if (c === "'" && !this.sqLiteral) {
        flush();
        const end = s.indexOf("'", this.pos + 1);
        if (end < 0) throw this.err("unexpected EOF while looking for matching `''");
        parts.push({ t: 'sq', v: s.slice(this.pos + 1, end) });
        this.pos = end + 1;
        continue;
      }
      if (c === '"') {
        flush();
        this.pos++;
        parts.push({ t: 'dq', parts: this.readDq('"', false) });
        continue;
      }
      if (c === '$') {
        const p = this.readDollar();
        if (p) {
          flush();
          parts.push(p);
        } else {
          lit += '$';
          this.pos++;
        }
        continue;
      }
      if (c === '`') {
        flush();
        parts.push(this.readBacktick());
        continue;
      }
      if ('?*+@!'.includes(c) && s[this.pos + 1] === '(') {
        // extglob-Muster wie +(…) bleibt Teil des Wortes
        const e = this.extglobEnd(this.pos + 1);
        if (e > 0) {
          lit += s.slice(this.pos, e + 1);
          this.pos = e + 1;
          continue;
        }
      }
      lit += c;
      this.pos++;
    }
    flush();
    return { parts, raw: s.slice(start, this.pos) };
  }

  private extglobEnd(i: number): number {
    const s = this.src;
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (c === '\\') j++;
      else if (c === '\n') return -1;
      else if (c === '(') depth++;
      else if (c === ')' && --depth === 0) return j;
    }
    return -1;
  }

  /** Inhalt in doppelten Anführungszeichen (term='"') bzw. Here-Doc/Template (term=null). */
  readDq(term: string | null, heredoc: boolean): WordPart[] {
    const s = this.src;
    const parts: WordPart[] = [];
    let lit = '';
    const flush = () => {
      if (lit) parts.push({ t: 'lit', v: lit });
      lit = '';
    };
    const escapable = heredoc ? '$`\\\n' : term ? '$`"\\\n' : '$`\\\n"';
    this.dqDepth++;
    try {
      for (;;) {
        if (this.pos >= s.length) {
          if (term) throw this.err('unexpected EOF while looking for matching `"\'');
          break;
        }
        const c = s[this.pos];
        if (term && c === term) {
          this.pos++;
          break;
        }
        if (c === '\\') {
          const n = s[this.pos + 1];
          if (n !== undefined && escapable.includes(n)) {
            if (n !== '\n') lit += n;
            this.pos += 2;
          } else {
            lit += '\\';
            this.pos++;
          }
          continue;
        }
        if (c === '$') {
          const p = this.readDollar();
          if (p) {
            flush();
            parts.push(p);
          } else {
            lit += '$';
            this.pos++;
          }
          continue;
        }
        if (c === '`') {
          flush();
          parts.push(this.readBacktick());
          continue;
        }
        lit += c;
        this.pos++;
      }
    } finally {
      this.dqDepth--;
    }
    flush();
    return parts;
  }

  private readBacktick(): WordPart {
    const s = this.src;
    const startLine = this.lineAt(this.pos);
    let j = this.pos + 1;
    let buf = '';
    while (s[j] !== '`') {
      if (j >= s.length) throw this.err('unexpected EOF while looking for matching ``\'');
      if (s[j] === '\\' && '$`\\'.includes(s[j + 1] ?? '')) {
        buf += s[j + 1];
        j += 2;
      } else buf += s[j++];
    }
    this.pos = j + 1;
    return { t: 'cmd', node: new Parser(buf, 0, startLine - 1).parseAll() };
  }

  private readDollar(): WordPart | null {
    const s = this.src;
    const n = s[this.pos + 1];
    if (n === '(') {
      if (s[this.pos + 2] === '(') {
        const end = this.findArithEnd(this.pos + 3);
        if (end >= 0) {
          const raw = s.slice(this.pos + 3, end);
          this.pos = end + 2;
          return { t: 'arith', parts: this.template(raw), raw };
        }
      }
      const sub = new Parser(s, this.pos + 2, this.lineBase, this.nls);
      const node = sub.parseSubst();
      this.pos = sub.pos;
      return { t: 'cmd', node };
    }
    if (n === '{') {
      const end = this.findBraceEnd(this.pos + 2);
      const content = s.slice(this.pos + 2, end);
      this.pos = end + 1;
      return { t: 'param', p: this.parseParam(content) };
    }
    if (n === "'" && this.dqDepth === 0) {
      let j = this.pos + 2;
      let v = '';
      while (s[j] !== "'") {
        if (j >= s.length) throw this.err("unexpected EOF while looking for matching `''");
        if (s[j] === '\\') {
          const e = s[j + 1] ?? '';
          if (e in ANSI) {
            v += ANSI[e];
            j += 2;
          } else if (/[0-7]/.test(e)) {
            const m = /^[0-7]{1,3}/.exec(s.slice(j + 1))![0];
            v += String.fromCharCode(parseInt(m, 8));
            j += 1 + m.length;
          } else if (e === 'x' || e === 'u') {
            const m = (e === 'x' ? /^[0-9a-fA-F]{1,2}/ : /^[0-9a-fA-F]{1,4}/).exec(s.slice(j + 2));
            if (m) {
              v += String.fromCharCode(parseInt(m[0], 16));
              j += 2 + m[0].length;
            } else {
              v += '\\' + e;
              j += 2;
            }
          } else {
            v += '\\' + e;
            j += 2;
          }
        } else v += s[j++];
      }
      this.pos = j + 1;
      return { t: 'sq', v };
    }
    if (n === '"' && this.dqDepth === 0) {
      this.pos += 2;
      return { t: 'dq', parts: this.readDq('"', false) };
    }
    if (n !== undefined && /[A-Za-z_]/.test(n)) {
      let j = this.pos + 1;
      while (j < s.length && /\w/.test(s[j])) j++;
      const name = s.slice(this.pos + 1, j);
      this.pos = j;
      return { t: 'param', p: { name } };
    }
    if (n !== undefined && /[0-9#?$!@*-]/.test(n)) {
      this.pos += 2;
      return { t: 'param', p: { name: n } };
    }
    return null;
  }

  private findArithEnd(start: number): number {
    const s = this.src;
    let depth = 0;
    for (let i = start; i < s.length; i++) {
      const c = s[i];
      if (c === '(') depth++;
      else if (c === ')') {
        if (depth === 0) return s[i + 1] === ')' ? i : -1;
        depth--;
      }
    }
    return -1;
  }

  private findBraceEnd(start: number): number {
    const s = this.src;
    let depth = 0;
    for (let i = start; i < s.length; i++) {
      const c = s[i];
      if (c === '\\') i++;
      else if (c === "'" && this.dqDepth === 0) {
        const e = s.indexOf("'", i + 1);
        if (e >= 0) i = e;
      } else if (c === '"') {
        for (i++; i < s.length && s[i] !== '"'; i++) if (s[i] === '\\') i++;
      } else if (c === '$' && s[i + 1] === '{') {
        depth++;
        i++;
      } else if (c === '}') {
        if (depth === 0) return i;
        depth--;
      }
    }
    throw this.err("unexpected EOF while looking for matching `}'");
  }

  private template(raw: string, heredoc = false): WordPart[] {
    return new Parser(raw, 0, this.lineAt(this.pos) - 1).readDq(null, heredoc);
  }

  private argWord(raw: string, sqLiteral = false): Word {
    const p = new Parser(raw, 0, this.lineAt(this.pos) - 1);
    p.dqDepth = this.dqDepth;
    p.sqLiteral = sqLiteral;
    return p.readWordParts(() => false);
  }

  private parseParam(c: string): ParamExp {
    try {
      return this.parseParamInner(c);
    } catch (e) {
      // wie Bash: "bad substitution" ist ein Laufzeitfehler der Expansion, kein Syntaxfehler
      if (e instanceof BadSubst) return { name: '', bad: c };
      throw e;
    }
  }

  private parseParamInner(c: string): ParamExp {
    const bad = () => new BadSubst();
    if (/^(\d+|[#?$!@*-])$/.test(c)) return { name: c };
    let i = 0;
    let op: ParamExp['op'];
    if (c[0] === '#') {
      op = 'len';
      i = 1;
    } else if (c[0] === '!') {
      op = 'indirect';
      i = 1;
    }
    const rest = c.slice(i);
    const pm = op === 'indirect' ? /^([A-Za-z_]\w*)([*@])$/.exec(rest) : null;
    if (pm) return { name: pm[1], op: 'names', index: pm[2] as '*' | '@' };
    const m = /^[A-Za-z_]\w*/.exec(rest) ?? /^\d+/.exec(rest) ?? /^[@*#?$!-]/.exec(rest);
    if (!m) throw bad();
    const p: ParamExp = { name: m[0] };
    i += m[0].length;
    if (op) p.op = op;
    if (c[i] === '[') {
      let depth = 0;
      let j = i;
      for (; j < c.length; j++) {
        if (c[j] === '[') depth++;
        else if (c[j] === ']' && --depth === 0) break;
      }
      if (j >= c.length) throw bad();
      const sub = c.slice(i + 1, j);
      p.index = sub === '@' || sub === '*' ? sub : this.template(sub);
      i = j + 1;
    }
    if (op === 'indirect' && (p.index === '@' || p.index === '*') && i === c.length) p.op = 'keys';
    const r = c.slice(i);
    if (!r) return p;
    if (op === 'len') throw bad();
    let mm: RegExpExecArray | null;
    let mod: ParamMod;
    if ((mm = /^(:?)([-=+?])/.exec(r))) {
      mod = { kind: mm[2] as '-', colon: mm[1] === ':', arg: this.argWord(r.slice(mm[0].length), this.dqDepth > 0) };
    } else if ((mm = /^(##|#|%%|%)/.exec(r))) {
      mod = { kind: mm[1] as '#', arg: this.argWord(r.slice(mm[0].length)) };
    } else if ((mm = /^(\/\/|\/#|\/%|\/)/.exec(r))) {
      const body = r.slice(mm[0].length);
      const k = splitFirst(body, '/');
      mod = { kind: mm[1] as '/', arg: this.argWord(k[0]), repl: k.length > 1 ? this.argWord(k[1]) : null };
    } else if ((mm = /^(\^\^|\^|,,|,)/.exec(r))) {
      const a = r.slice(mm[0].length);
      mod = { kind: mm[1] as '^', arg: a ? this.argWord(a) : null };
    } else if (r[0] === ':') {
      const k = splitFirst(r.slice(1), ':');
      mod = { kind: ':', off: this.template(k[0]), len: k.length > 1 ? this.template(k[1]) : null };
    } else throw bad();
    p.mod = mod;
    return p;
  }

  private readArithBody(): string {
    const s = this.src;
    let depth = 0;
    for (let i = this.pos; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') {
        if (depth === 0 && s[i + 1] === ')') {
          const raw = s.slice(this.pos, i);
          this.pos = i + 2;
          return raw;
        }
        depth--;
      }
    }
    throw this.err("unexpected EOF while looking for matching `)'");
  }

  private readRegexWord(): Word {
    const s = this.src;
    while (s[this.pos] === ' ' || s[this.pos] === '\t') this.pos++;
    let depth = 0;
    const w = this.readWordParts((c) => {
      if (c === '(') depth++;
      else if (c === ')') {
        if (depth === 0) return true;
        depth--;
      }
      return depth === 0 && (c === ' ' || c === '\t' || c === '\n');
    });
    if (!w.raw) throw this.unexpected(this.peek());
    return w;
  }

  // ---------- Parser ----------

  /** Eine Eingabezeile (bis zum Zeilenende auf oberster Ebene); null am Ende. */
  parseLine(): Node[] | null {
    for (;;) {
      const t = this.peek();
      if (t.k === 'nl') this.next();
      else if (t.k === 'eof') return null;
      else break;
    }
    const items: Node[] = [];
    for (;;) {
      items.push(this.parseAndOr());
      const t = this.peek();
      if (t.k === 'op' && (t.v === ';' || t.v === '&')) {
        this.next();
        const n = this.peek();
        if (n.k === 'nl') {
          this.next();
          break;
        }
        if (n.k === 'eof') break;
        continue;
      }
      if (t.k === 'nl') {
        this.next();
        break;
      }
      if (t.k === 'eof') break;
      throw this.unexpected(t);
    }
    return items;
  }

  parseAll(): ListNode {
    const items: Node[] = [];
    for (let line = this.parseLine(); line; line = this.parseLine()) items.push(...line);
    return { t: 'list', items };
  }

  parseSubst(): ListNode {
    const list = this.parseList();
    const t = this.next();
    if (t.k === 'eof') throw this.err("unexpected EOF while looking for matching `)'");
    if (t.k !== 'op' || t.v !== ')') throw this.unexpected(t);
    return list;
  }

  private parseList(): ListNode {
    const items: Node[] = [];
    for (;;) {
      let t = this.peek();
      while (t.k === 'nl') {
        this.next();
        t = this.peek();
      }
      if (t.k === 'eof') break;
      if (t.k === 'op' && (t.v === ')' || t.v === ';;' || t.v === ';&' || t.v === ';;&')) break;
      const k = kw(t);
      if (k && RESERVED_END.has(k)) break;
      items.push(this.parseAndOr());
      t = this.peek();
      if (t.k === 'op' && (t.v === ';' || t.v === '&')) {
        this.next();
        continue;
      }
      if (t.k === 'nl') {
        this.next();
        continue;
      }
      break;
    }
    return { t: 'list', items };
  }

  private nonEmpty(l: ListNode): ListNode {
    if (!l.items.length) throw this.unexpected(this.peek());
    return l;
  }

  private parseAndOr(): Node {
    const first = this.parsePipeline();
    const rest: { op: '&&' | '||'; node: Node }[] = [];
    for (;;) {
      const t = this.peek();
      if (t.k !== 'op' || (t.v !== '&&' && t.v !== '||')) break;
      this.next();
      this.skipNl();
      rest.push({ op: t.v, node: this.parsePipeline() });
    }
    return rest.length ? { t: 'andor', first, rest } : first;
  }

  private parsePipeline(): Node {
    let neg = false;
    let time = false;
    if (kw(this.peek()) === 'time') {
      this.next();
      time = true;
      if (kw(this.peek()) === '-p') this.next();
      const n = this.peek();
      if (n.k === 'nl' || n.k === 'eof' || (n.k === 'op' && (n.v === ';' || n.v === '&' || n.v === '&&' || n.v === '||'))) {
        return { t: 'pipeline', neg, cmds: [], time };
      }
    }
    while (kw(this.peek()) === '!') {
      this.next();
      neg = !neg;
    }
    const cmds = [this.parseCommand()];
    for (;;) {
      const t = this.peek();
      if (t.k !== 'op' || (t.v !== '|' && t.v !== '|&')) break;
      this.next();
      if (t.v === '|&') {
        const last = cmds[cmds.length - 1];
        if ('redirs' in last) last.redirs.push({ fd: 2, op: '>&', target: { parts: [{ t: 'lit', v: '1' }], raw: '1' } });
      }
      this.skipNl();
      cmds.push(this.parseCommand());
    }
    if (cmds.length === 1 && !neg && !time) return cmds[0];
    return time ? { t: 'pipeline', neg, cmds, time } : { t: 'pipeline', neg, cmds };
  }

  private skipNl(): void {
    while (this.peek().k === 'nl') this.next();
  }

  private expectOp(v: string): void {
    const t = this.next();
    if (t.k !== 'op' || t.v !== v) throw this.unexpected(t);
  }

  private expectKw(v: string): void {
    const t = this.next();
    if (kw(t) !== v) throw this.unexpected(t);
  }

  private withRedirs(n: Node): Node {
    if (!('redirs' in n)) return n;
    for (;;) {
      const t = this.peek();
      if (t.k !== 'op' || !REDIR_OPS.has(t.v)) return n;
      this.next();
      n.redirs.push(this.parseRedir(t));
    }
  }

  private parseRedir(op: OpTok): Redir {
    const t = this.next();
    if (t.k !== 'word') throw this.unexpected(t);
    const r: Redir = { fd: op.fd, op: op.v, target: t.w };
    if (op.v === '<<' || op.v === '<<-') {
      const quoted = t.w.parts.some((p) => p.t !== 'lit');
      r.heredoc = { body: '', quoted };
      this.heredocs.push({ r, delim: literalText(t.w.parts), strip: op.v === '<<-', line: this.lineAt(op.pos) });
    }
    return r;
  }

  private parseCommand(): Node {
    const t = this.peek();
    const line = this.lineAt(t.pos);
    if (t.k === 'op') {
      if (t.v === '(') {
        this.next();
        const body = this.nonEmpty(this.parseList());
        this.expectOp(')');
        return this.withRedirs({ t: 'subshell', body, redirs: [] });
      }
      if (t.v === '((') {
        this.next();
        const raw = this.readArithBody();
        return this.withRedirs({ t: 'arith', parts: this.template(raw), raw, line, redirs: [] });
      }
      if (REDIR_OPS.has(t.v)) return this.parseSimple();
      throw this.unexpected(t);
    }
    if (t.k !== 'word') throw this.unexpected(t);
    switch (kw(t)) {
      case 'if':
        return this.withRedirs(this.parseIf());
      case 'while':
      case 'until': {
        this.next();
        const cond = this.nonEmpty(this.parseList());
        this.expectKw('do');
        const body = this.nonEmpty(this.parseList());
        this.expectKw('done');
        return this.withRedirs({ t: 'loop', until: kw(t) === 'until', cond, body, redirs: [] });
      }
      case 'for':
        return this.withRedirs(this.parseFor(line));
      case 'select':
        return this.withRedirs(this.parseFor(line, true));
      case 'case':
        return this.withRedirs(this.parseCase(line));
      case 'function': {
        this.next();
        const nt = this.next();
        if (nt.k !== 'word') throw this.unexpected(nt);
        const p = this.peek();
        if (p.k === 'op' && p.v === '(') {
          this.next();
          this.expectOp(')');
        }
        return this.parseFuncBody(nt.w.raw, line);
      }
      case '{': {
        this.next();
        const body = this.nonEmpty(this.parseList());
        this.expectKw('}');
        return this.withRedirs({ t: 'group', body, redirs: [] });
      }
      case '[[': {
        this.next();
        const expr = this.condOr();
        const c = this.next();
        if (kw(c) !== ']]') throw this.unexpected(c);
        return this.withRedirs({ t: 'cond', expr, line, redirs: [] });
      }
    }
    const k = kw(t);
    if (k && RESERVED_END.has(k)) throw this.unexpected(t);
    this.next();
    const p = this.peek();
    if (p.k === 'op' && p.v === '(' && !t.w.arr && /^[^\s$`'"=]+$/.test(t.w.raw)) {
      this.next();
      this.expectOp(')');
      return this.parseFuncBody(t.w.raw, line);
    }
    return this.parseSimple(t as WordTok);
  }

  private parseFuncBody(name: string, line: number): Node {
    this.skipNl();
    const start = this.peek().pos;
    const body = this.parseCommand();
    if (body.t === 'simple' || body.t === 'func') throw this.err(`syntax error near unexpected token \`${name}'`);
    return { t: 'func', name, body, line, src: this.src.slice(start, this.lastEnd) };
  }

  private parseIf(): Node {
    this.next();
    const clauses: { cond: ListNode; body: ListNode }[] = [];
    let cond = this.nonEmpty(this.parseList());
    this.expectKw('then');
    let body = this.nonEmpty(this.parseList());
    clauses.push({ cond, body });
    for (;;) {
      const t = this.next();
      const k = kw(t);
      if (k === 'elif') {
        cond = this.nonEmpty(this.parseList());
        this.expectKw('then');
        body = this.nonEmpty(this.parseList());
        clauses.push({ cond, body });
      } else if (k === 'else') {
        const els = this.nonEmpty(this.parseList());
        this.expectKw('fi');
        return { t: 'if', clauses, else: els, redirs: [] };
      } else if (k === 'fi') {
        return { t: 'if', clauses, redirs: [] };
      } else throw this.unexpected(t);
    }
  }

  private parseFor(line: number, select = false): Node {
    this.next();
    const p = this.peek();
    if (!select && p.k === 'op' && p.v === '((') {
      this.next();
      const raw = this.readArithBody();
      const parts = splitAll(raw, ';');
      if (parts.length !== 3) throw this.err(`syntax error: \`;' unexpected`);
      for (let t = this.peek(); (t.k === 'op' && t.v === ';') || t.k === 'nl'; t = this.peek()) this.next();
      let body: ListNode;
      const d = this.peek();
      if (kw(d) === '{') {
        this.next();
        body = this.nonEmpty(this.parseList());
        this.expectKw('}');
      } else {
        this.expectKw('do');
        body = this.nonEmpty(this.parseList());
        this.expectKw('done');
      }
      const [init, cond, step] = parts.map((x) => this.template(x));
      return { t: 'cfor', init, cond, step, body, redirs: [], line };
    }
    const nt = this.next();
    if (nt.k !== 'word') throw this.unexpected(nt);
    if (!/^[A-Za-z_]\w*$/.test(nt.w.raw)) throw this.err(`\`${nt.w.raw}': not a valid identifier`);
    let words: Word[] | null = null;
    this.skipNl();
    const q = this.peek();
    if (kw(q) === 'in') {
      this.next();
      words = [];
      for (let w = this.peek(); w.k === 'word'; w = this.peek()) {
        this.next();
        words.push(w.w);
      }
      const sep = this.next();
      if (!(sep.k === 'nl' || (sep.k === 'op' && sep.v === ';'))) throw this.unexpected(sep);
    } else if (q.k === 'op' && q.v === ';') this.next();
    this.skipNl();
    this.expectKw('do');
    const body = this.nonEmpty(this.parseList());
    this.expectKw('done');
    return select ? { t: 'for', name: nt.w.raw, words, body, redirs: [], line, select } : { t: 'for', name: nt.w.raw, words, body, redirs: [], line };
  }

  private parseCase(line: number): Node {
    this.next();
    const wt = this.next();
    if (wt.k !== 'word') throw this.unexpected(wt);
    this.skipNl();
    this.expectKw('in');
    const items: CaseItem[] = [];
    for (;;) {
      this.skipNl();
      const t = this.peek();
      if (kw(t) === 'esac') {
        this.next();
        break;
      }
      if (t.k === 'op' && t.v === '(') this.next();
      const pats: Word[] = [];
      for (;;) {
        const pt = this.next();
        if (pt.k !== 'word') throw this.unexpected(pt);
        pats.push(pt.w);
        const sep = this.next();
        if (sep.k === 'op' && sep.v === '|') continue;
        if (sep.k === 'op' && sep.v === ')') break;
        throw this.unexpected(sep);
      }
      const body = this.parseList();
      const e = this.peek();
      let term = ';;';
      if (e.k === 'op' && (e.v === ';;' || e.v === ';&' || e.v === ';;&')) {
        this.next();
        term = e.v;
      } else if (kw(e) !== 'esac') throw this.unexpected(e);
      items.push({ pats, body, term });
    }
    return { t: 'case', word: wt.w, items, redirs: [], line };
  }

  private condOr(): CondExpr {
    let a = this.condAnd();
    for (let t = this.peek(); t.k === 'op' && t.v === '||'; t = this.peek()) {
      this.next();
      a = { k: 'or', a, b: this.condAnd() };
    }
    return a;
  }

  private condAnd(): CondExpr {
    let a = this.condNot();
    for (let t = this.peek(); t.k === 'op' && t.v === '&&'; t = this.peek()) {
      this.next();
      a = { k: 'and', a, b: this.condNot() };
    }
    return a;
  }

  private condNot(): CondExpr {
    if (kw(this.peek()) === '!') {
      this.next();
      return { k: 'not', e: this.condNot() };
    }
    return this.condPrimary();
  }

  private condPrimary(): CondExpr {
    const t = this.next();
    if (t.k === 'op' && t.v === '(') {
      const e = this.condOr();
      this.expectOp(')');
      return e;
    }
    if (t.k !== 'word' || kw(t) === ']]') throw this.unexpected(t);
    const tv = kw(t);
    if (tv && COND_UNARY.has(tv)) {
      const p = this.peek();
      if (p.k === 'word' && kw(p) !== ']]') {
        this.next();
        return { k: 'un', op: tv, w: p.w };
      }
    }
    const p = this.peek();
    if (p.k === 'word') {
      const pv = kw(p);
      if (pv && COND_BINARY.has(pv)) {
        this.next();
        if (pv === '=~') return { k: 'bin', op: pv, l: t.w, r: this.readRegexWord() };
        const r = this.next();
        if (r.k !== 'word') throw this.unexpected(r);
        return { k: 'bin', op: pv, l: t.w, r: r.w };
      }
    }
    if (p.k === 'op' && (p.v === '<' || p.v === '>')) {
      this.next();
      const r = this.next();
      if (r.k !== 'word') throw this.unexpected(r);
      return { k: 'bin', op: p.v, l: t.w, r: r.w };
    }
    return { k: 'word', w: t.w };
  }

  private parseSimple(first?: WordTok): Node {
    const startTok = first ?? this.peek();
    const node = { t: 'simple' as const, line: this.lineAt(startTok.pos), assigns: [] as Assign[], words: [] as Word[], redirs: [] as Redir[] };
    let pending: WordTok | undefined = first;
    for (;;) {
      let t: WordTok;
      if (pending) {
        t = pending;
        pending = undefined;
      } else {
        const p = this.peek();
        if (p.k === 'op' && REDIR_OPS.has(p.v)) {
          this.next();
          node.redirs.push(this.parseRedir(p));
          continue;
        }
        if (p.k !== 'word') break;
        this.next();
        t = p;
      }
      if (node.words.length === 0 && ASSIGN_RE.test(t.w.raw)) {
        node.assigns.push(this.makeAssign(t.w));
        continue;
      }
      if (t.w.arr && !(node.words.length > 0 && DECL_BUILTINS.has(node.words[0].raw))) {
        throw this.err("syntax error near unexpected token `('", t.pos);
      }
      node.words.push(t.w);
    }
    if (!node.assigns.length && !node.words.length && !node.redirs.length) throw this.unexpected(this.peek());
    return node;
  }

  private makeAssign(w: Word): Assign {
    const m = ASSIGN_RE.exec(w.raw)!;
    const a: Assign = { name: m[1], append: m[3] === '+', raw: w.raw };
    if (m[2] !== undefined) a.index = this.template(m[2]);
    if (w.arr) a.array = w.arr;
    else a.value = this.argWord(w.raw.slice(m[0].length));
    return a;
  }
}

/** Teilt am ersten unquotierten Trennzeichen (Klammer-/Anführungszeichen beachtend). */
function splitFirst(s: string, sep: string): string[] {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') i++;
    else if (c === "'") {
      const e = s.indexOf("'", i + 1);
      if (e >= 0) i = e;
    } else if (c === '"') {
      for (i++; i < s.length && s[i] !== '"'; i++) if (s[i] === '\\') i++;
    } else if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') depth--;
    else if (c === sep && depth <= 0) return [s.slice(0, i), s.slice(i + 1)];
  }
  return [s];
}

function splitAll(s: string, sep: string): string[] {
  const out: string[] = [];
  let rest = s;
  for (;;) {
    const k = splitFirst(rest, sep);
    out.push(k[0]);
    if (k.length === 1) return out;
    rest = k[1];
  }
}

export function parseTemplate(raw: string, heredoc = false): WordPart[] {
  return new Parser(raw).readDq(null, heredoc);
}
