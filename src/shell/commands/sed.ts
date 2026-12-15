/** Teilmenge von GNU sed: Adressen (N, $, /re/, Bereiche, !), Blöcke und die Befehle s y p d q Q = a i c n N P D h H g G x. */
import { posixToJs } from '../pattern';
import type { Command } from './types';
import { fail, parseArgs } from './util';

type Addr = { t: 'line'; n: number } | { t: 'last' } | { t: 're'; re: RegExp } | { t: 'step'; first: number; step: number };

interface Cmd {
  a1?: Addr;
  a2?: Addr;
  neg: boolean;
  name: string;
  /** s */
  re?: RegExp;
  repl?: string;
  global?: boolean;
  nth?: number;
  print?: boolean;
  /** y */
  from?: string[];
  to?: string[];
  /** a i c */
  text?: string;
  /** { … } */
  block?: Cmd[];
  /** q Q */
  code?: number;
  /** Bereichszustand */
  active?: boolean;
  endLine?: number;
}

class SedError extends Error {}

class SedParser {
  i = 0;
  constructor(
    readonly s: string,
    readonly ere: boolean,
  ) {}

  err(msg: string): never {
    throw new SedError(`-e expression #1, char ${this.i}: ${msg}`);
  }

  ws() {
    while (this.i < this.s.length && ' \t'.includes(this.s[this.i]!)) this.i++;
  }

  /** Text bis zum nicht maskierten Trenner. */
  delimited(d: string, what: string): string {
    let out = '';
    while (this.i < this.s.length) {
      const c = this.s[this.i++]!;
      if (c === '\\' && this.i < this.s.length) {
        const n = this.s[this.i++]!;
        if (n === d) out += d === '&' ? '\\&' : d;
        else if (n === 'n') out += '\n';
        else out += '\\' + n;
        continue;
      }
      if (c === d) return out;
      if (c === '\n' && what !== 'y') this.err(`unterminated \`${what}' command`);
      out += c;
    }
    this.err(`unterminated ${what === 'addr' ? 'address regex' : `\`${what}' command`}`);
  }

  regex(src: string, flags: string): RegExp {
    try {
      return new RegExp(posixToJs(src, this.ere), flags);
    } catch {
      this.err('Invalid regular expression');
    }
  }

  addr(): Addr | undefined {
    const rest = this.s.slice(this.i);
    let m = /^(\d+)~(\d+)/.exec(rest);
    if (m) {
      this.i += m[0].length;
      return { t: 'step', first: Number(m[1]), step: Number(m[2]) };
    }
    m = /^\d+/.exec(rest);
    if (m) {
      this.i += m[0].length;
      return { t: 'line', n: Number(m[0]) };
    }
    if (rest[0] === '$') {
      this.i++;
      return { t: 'last' };
    }
    if (rest[0] === '/' || rest[0] === '\\') {
      let d = '/';
      if (rest[0] === '\\') {
        d = rest[1]!;
        this.i++;
      }
      this.i++;
      const src = this.delimited(d, 'addr');
      let flags = '';
      while (this.s[this.i] === 'I' || this.s[this.i] === 'M') {
        if (this.s[this.i] === 'I') flags += 'i';
        this.i++;
      }
      return { t: 're', re: this.regex(src, flags) };
    }
    return undefined;
  }

  /** Text für a/i/c: GNU-Einzeiler „a text“ oder klassisch „a\<newline>text“. */
  text(): string {
    this.ws();
    if (this.s[this.i] === '\\') {
      this.i++;
      if (this.s[this.i] === '\n') this.i++;
    }
    let out = '';
    while (this.i < this.s.length && this.s[this.i] !== '\n') {
      if (this.s[this.i] === '\\' && this.s[this.i + 1] === '\n') {
        out += '\n';
        this.i += 2;
        continue;
      }
      if (this.s[this.i] === '\\') this.i++;
      out += this.s[this.i++];
    }
    return out;
  }

  endOfCmd() {
    this.ws();
    const c = this.s[this.i];
    if (c === undefined || c === '}' || c === '#') return;
    if (c === ';' || c === '\n') {
      this.i++;
      return;
    }
    this.err(`extra characters after command`);
  }

  list(inBlock: boolean): Cmd[] {
    const cmds: Cmd[] = [];
    for (;;) {
      while (this.i < this.s.length && ' \t\n;'.includes(this.s[this.i]!)) this.i++;
      if (this.i >= this.s.length) {
        if (inBlock) this.err('unmatched `{\'');
        return cmds;
      }
      if (this.s[this.i] === '#') {
        while (this.i < this.s.length && this.s[this.i] !== '\n') this.i++;
        continue;
      }
      if (this.s[this.i] === '}') {
        if (!inBlock) this.err('unexpected `}\'');
        this.i++;
        return cmds;
      }
      const cmd: Cmd = { neg: false, name: '' };
      cmd.a1 = this.addr();
      if (cmd.a1 && this.s[this.i] === ',') {
        this.i++;
        this.ws();
        cmd.a2 = this.addr();
        if (!cmd.a2) this.err('unexpected `,\'');
      }
      this.ws();
      while (this.s[this.i] === '!') {
        cmd.neg = true;
        this.i++;
        this.ws();
      }
      const name = this.s[this.i++];
      if (name === undefined) this.err('missing command');
      cmd.name = name;
      switch (name) {
        case '{':
          cmd.block = this.list(true);
          break;
        case 's': {
          const d = this.s[this.i++];
          if (d === undefined || d === '\n' || d === '\\') this.err('unterminated `s\' command');
          const pat = this.delimited(d, 's');
          cmd.repl = this.delimited(d, 's');
          let flags = '';
          cmd.nth = 1;
          for (;;) {
            const c = this.s[this.i];
            if (c === 'g') cmd.global = true;
            else if (c === 'p') cmd.print = true;
            else if (c === 'i' || c === 'I') flags += 'i';
            else if (c !== undefined && /\d/.test(c)) {
              const m = /^\d+/.exec(this.s.slice(this.i))!;
              cmd.nth = Number(m[0]);
              this.i += m[0].length - 1;
            } else break;
            this.i++;
          }
          cmd.re = this.regex(pat, flags + 'g');
          this.endOfCmd();
          break;
        }
        case 'y': {
          const d = this.s[this.i++]!;
          const from = [...this.delimited(d, 'y').replace(/\\\\/g, '\\')];
          const to = [...this.delimited(d, 'y').replace(/\\\\/g, '\\')];
          if (from.length !== to.length) this.err('strings for `y\' command are different lengths');
          cmd.from = from;
          cmd.to = to;
          this.endOfCmd();
          break;
        }
        case 'a':
        case 'i':
        case 'c':
          cmd.text = this.text();
          break;
        case 'q':
        case 'Q': {
          this.ws();
          const m = /^\d+/.exec(this.s.slice(this.i));
          if (m) {
            cmd.code = Number(m[0]);
            this.i += m[0].length;
          }
          this.endOfCmd();
          break;
        }
        case 'p': case 'd': case '=': case 'n': case 'N': case 'P': case 'D':
        case 'h': case 'H': case 'g': case 'G': case 'x': case 'l':
          this.endOfCmd();
          break;
        default:
          this.err(`unknown command: \`${name}'`);
      }
      cmds.push(cmd);
    }
  }
}

/** Ersetzungstext mit & und \1…\9 auswerten. */
function expandRepl(repl: string, m: RegExpExecArray): string {
  let out = '';
  let caseMode: '' | 'U' | 'L' = '';
  const put = (s: string) => (out += caseMode === 'U' ? s.toUpperCase() : caseMode === 'L' ? s.toLowerCase() : s);
  for (let i = 0; i < repl.length; i++) {
    const c = repl[i]!;
    if (c === '&') put(m[0]);
    else if (c === '\\' && i + 1 < repl.length) {
      const n = repl[++i]!;
      if (/\d/.test(n)) put(m[Number(n)] ?? '');
      else if (n === 'n') put('\n');
      else if (n === 't') put('\t');
      else if (n === 'U' || n === 'L') caseMode = n;
      else if (n === 'E') caseMode = '';
      else put(n);
    } else put(c);
  }
  return out;
}

export const sed: Command = (ctx) => {
  const p = parseArgs(ctx, {
    bool: 'nEris',
    value: 'ef',
    long: { quiet: 'n', silent: 'n', 'regexp-extended': 'E', 'in-place': 'i', expression: 'e', file: 'f', separate: 's' },
  });
  if (!p) return 1;
  const scripts = [...(p.multi.get('e') ?? [])];
  for (const sf of p.multi.get('f') ?? []) {
    const n = ctx.fs.lookup(ctx.abs(sf));
    if (typeof n === 'string' || n.kind !== 'file') {
      fail(ctx, `couldn't open file ${sf}: No such file or directory`);
      return 1;
    }
    scripts.push(n.content);
  }
  if (!scripts.length) {
    const s = p.rest.shift();
    if (s === undefined) {
      ctx.io.err.write('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n');
      return 1;
    }
    scripts.push(s);
  }
  let prog: Cmd[];
  try {
    prog = new SedParser(scripts.join('\n'), p.flags.has('E') || p.flags.has('r')).list(false);
  } catch (e) {
    if (e instanceof SedError) {
      fail(ctx, e.message);
      return 1;
    }
    throw e;
  }
  const quiet = p.flags.has('n');
  const inPlace = p.flags.has('i');
  if (inPlace && !p.rest.length) {
    fail(ctx, 'no input files');
    return 1;
  }

  const streams: { name: string; text: string }[] = [];
  let failed = false;
  const files = p.rest.length ? p.rest : ['-'];
  for (const name of files) {
    if (name === '-') {
      streams.push({ name, text: ctx.io.in.readAll() });
      continue;
    }
    const n = ctx.fs.lookup(ctx.abs(name));
    if (typeof n === 'string') {
      fail(ctx, `can't read ${name}: No such file or directory`);
      failed = true;
      continue;
    }
    if (n.kind === 'dir') {
      fail(ctx, `couldn't edit ${name}: not a regular file`);
      failed = true;
      continue;
    }
    streams.push({ name, text: n.content });
  }
  const separate = inPlace || p.flags.has('s');
  const groups = separate ? streams.map((s) => [s]) : [streams];
  let exitCode = 0;
  let quit = false;

  for (const group of groups) {
    if (quit) break;
    const text = group.map((g) => g.text).join('');
    const lines = text.match(/[^\n]*\n|[^\n]+$/g)?.map((l) => l.replace(/\n$/, '')) ?? [];
    const lastNl = text.endsWith('\n') || text === '';
    let out = '';
    const emit = (s: string, nl = true) => (out += s + (nl ? '\n' : ''));
    const reset = (cmds: Cmd[]) => cmds.forEach((c) => {
      c.active = false;
      if (c.block) reset(c.block);
    });
    reset(prog);
    let hold = '';
    let idx = 0;

    const matchAddr = (a: Addr, ps: string, ln: number, last: boolean): boolean => {
      switch (a.t) {
        case 'line': return ln === a.n;
        case 'last': return last;
        case 're': a.re.lastIndex = 0; return a.re.test(ps);
        case 'step': return a.step <= 0 ? ln === a.first : ln >= a.first && (ln - a.first) % a.step === 0;
      }
    };
    const selected = (c: Cmd, ps: string, ln: number, last: boolean): boolean => {
      let hit: boolean;
      if (!c.a1) hit = true;
      else if (!c.a2) hit = matchAddr(c.a1, ps, ln, last);
      else if (c.active) {
        hit = true;
        const a2 = c.a2;
        if (a2.t === 'line') {
          if (ln >= a2.n) c.active = false;
        } else if (matchAddr(a2, ps, ln, last)) c.active = false;
      } else if (matchAddr(c.a1, ps, ln, last)) {
        hit = true;
        const a2 = c.a2;
        c.active = !(a2.t === 'line' && a2.n <= ln) && !(a2.t === 'last' && last);
      } else hit = false;
      return c.neg ? !hit : hit;
    };

    while (idx < lines.length && !quit) {
      let ps = lines[idx]!;
      let ln = ++idx;
      let append = '';
      let deleted = false;
      let autoprint = !quiet;
      const isLast = () => idx >= lines.length;

      const run = (cmds: Cmd[]): 'next' | 'restart' | undefined => {
        for (const c of cmds) {
          ctx.tick();
          if (!selected(c, ps, ln, isLast())) continue;
          switch (c.name) {
            case '{': {
              const r = run(c.block!);
              if (r) return r;
              break;
            }
            case 's': {
              const re = c.re!;
              re.lastIndex = 0;
              let count = 0;
              let res = '';
              let pos = 0;
              let did = false;
              let m: RegExpExecArray | null;
              while ((m = re.exec(ps))) {
                count++;
                if (count >= c.nth! && (c.global || count === c.nth)) {
                  res += ps.slice(pos, m.index) + expandRepl(c.repl!, m);
                  pos = m.index + m[0].length;
                  did = true;
                  if (!c.global) break;
                }
                if (m[0] === '') re.lastIndex++;
              }
              if (did) {
                ps = res + ps.slice(pos);
                if (c.print) emit(ps);
              }
              break;
            }
            case 'y':
              ps = [...ps].map((ch) => {
                const k = c.from!.indexOf(ch);
                return k >= 0 ? c.to![k]! : ch;
              }).join('');
              break;
            case 'p': emit(ps); break;
            case 'P': emit(ps.split('\n')[0]!); break;
            case 'd': deleted = true; return 'next';
            case 'D': {
              const nlAt = ps.indexOf('\n');
              if (nlAt < 0) { deleted = true; return 'next'; }
              ps = ps.slice(nlAt + 1);
              return 'restart';
            }
            case '=': emit(String(ln)); break;
            case 'a': append += c.text + '\n'; break;
            case 'i': emit(c.text!); break;
            case 'c':
              if (!c.a2 || !c.active || c.neg) emit(c.text!);
              deleted = true;
              return 'next';
            case 'q':
              exitCode = c.code ?? 0;
              quit = true;
              return 'next';
            case 'Q':
              exitCode = c.code ?? 0;
              quit = true;
              autoprint = false;
              deleted = true;
              return 'next';
            case 'n':
              if (isLast()) { quit = true; return 'next'; }
              if (!quiet) emit(ps);
              ps = lines[idx++]!;
              ln = idx;
              break;
            case 'N':
              if (isLast()) { quit = true; return 'next'; }
              ps += '\n' + lines[idx++]!;
              ln = idx;
              break;
            case 'h': hold = ps; break;
            case 'H': hold += '\n' + ps; break;
            case 'g': ps = hold; break;
            case 'G': ps += '\n' + hold; break;
            case 'x': [ps, hold] = [hold, ps]; break;
            case 'l': emit(JSON.stringify(ps).slice(1, -1).replace(/\\"/g, '"') + '$'); break;
          }
        }
        return undefined;
      };
      let r = run(prog);
      while (r === 'restart') r = run(prog);
      if (!deleted && autoprint) emit(ps, !(isLast() && !lastNl && !append));
      out += append;
    }

    if (inPlace) {
      try {
        ctx.fs.write(ctx.abs(group[0]!.name), out);
      } catch (e) {
        fail(ctx, `couldn't open temporary file ${group[0]!.name}: ${(e as Error).message}`);
        failed = true;
      }
    } else ctx.io.out.write(out);
  }
  return failed ? 2 : exitCode;
};
