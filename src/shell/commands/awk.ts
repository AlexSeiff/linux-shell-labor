/**
 * Kleines awk (POSIX-Teilmenge): Muster (BEGIN, END, /re/, Ausdrücke, Bereiche), Felder, Variablen,
 * assoziative Arrays, if/while/do/for/for-in, print/printf mit > und >>, next/exit/break/continue/delete,
 * Funktionen length substr index split sub gsub match sprintf toupper tolower int sqrt exp log sin cos.
 */
import { posixToJs } from '../pattern';
import { formatOnce, type FormatConv } from './format';
import type { CmdCtx, Command } from './types';
import { fail, readFile, splitLines } from './util';

// ---------------------------------------------------------------- Werte

/** Feldwerte und Eingaben sind „strnum“: wie Zahlen vergleichbar, wenn sie numerisch aussehen. */
class StrNum {
  constructor(readonly s: string) {}
}
const UNINIT = new StrNum('');
type Val = number | string | StrNum;

const NUM_RE = /^[ \t\n]*[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?[ \t\n]*$/;

function toNum(v: Val): number {
  if (typeof v === 'number') return v;
  const s = typeof v === 'string' ? v : v.s;
  const m = /^[ \t\n]*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/.exec(s);
  return m ? Number(m[1]) : 0;
}

function fmtNum(n: number, fmt: string): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e16) return String(n);
  if (Number.isNaN(n)) return 'nan';
  if (!Number.isFinite(n)) return n > 0 ? 'inf' : '-inf';
  return sprintf(fmt, [n]);
}

function toStr(v: Val, fmt = '%.6g'): string {
  if (typeof v === 'number') return fmtNum(v, fmt);
  return typeof v === 'string' ? v : v.s;
}

function toBool(v: Val): boolean {
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v !== '';
  if (v === UNINIT) return false;
  return NUM_RE.test(v.s) ? toNum(v) !== 0 : v.s !== '';
}

function isNumeric(v: Val): boolean {
  if (typeof v === 'number') return true;
  if (typeof v === 'string') return false;
  return v === UNINIT || NUM_RE.test(v.s);
}

function compare(a: Val, b: Val): number {
  if (isNumeric(a) && isNumeric(b)) {
    const x = toNum(a);
    const y = toNum(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const x = toStr(a);
  const y = toStr(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

const CONV: FormatConv = {
  int: (v) => Math.trunc(typeof v === 'number' ? v : toNum(v)),
  float: (v) => (typeof v === 'number' ? v : toNum(v)),
  str: (v) => (typeof v === 'number' ? fmtNum(v, '%.6g') : v),
};

function sprintf(fmt: string, args: Val[]): string {
  const plain = args.map((a) => (a instanceof StrNum ? (NUM_RE.test(a.s) && false ? toNum(a) : a.s) : a));
  return formatOnce(fmt, plain, 0, CONV, false).text;
}

// ---------------------------------------------------------------- Lexer

type Tok =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 're'; v: string }
  | { k: 'name'; v: string }
  | { k: 'func'; v: string }
  | { k: 'kw'; v: string }
  | { k: 'op'; v: string }
  | { k: 'nl' }
  | { k: 'eof' };

const KEYWORDS = new Set(['BEGIN', 'END', 'if', 'else', 'while', 'for', 'do', 'break', 'continue', 'next', 'exit', 'print', 'printf', 'delete', 'in', 'getline', 'function', 'return', 'nextfile']);
const BUILTIN_FUNCS = new Set(['length', 'substr', 'index', 'split', 'sub', 'gsub', 'match', 'sprintf', 'toupper', 'tolower', 'int', 'sqrt', 'exp', 'log', 'sin', 'cos', 'atan2', 'rand', 'srand', 'system']);
const OPS = ['+=', '-=', '*=', '/=', '%=', '^=', '==', '<=', '>=', '!=', '++', '--', '&&', '||', '>>', '!~', '**', '{', '}', '(', ')', '[', ']', ';', ',', '+', '-', '*', '/', '%', '^', '!', '>', '<', '|', '?', ':', '~', '$', '='];

class AwkSyntax extends Error {}

function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  const regexAllowed = () => {
    const t = toks[toks.length - 1];
    if (!t) return true;
    if (t.k === 'num' || t.k === 'str' || t.k === 'name' || t.k === 're') return false;
    if (t.k === 'kw') return t.v !== 'getline';
    if (t.k === 'func') return false;
    if (t.k === 'op') return ![')', ']', '$', '++', '--'].includes(t.v);
    return true;
  };
  while (i < src.length) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '\n') {
      toks.push({ k: 'nl' });
      i++;
      continue;
    }
    if (c === '"') {
      let s = '';
      i++;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\' && i + 1 < src.length) {
          const n = src[i + 1]!;
          const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', '/': '/', a: '\x07', b: '\b', f: '\f', v: '\v' };
          if (/[0-7]/.test(n)) {
            const m = /^[0-7]{1,3}/.exec(src.slice(i + 1))!;
            s += String.fromCharCode(parseInt(m[0], 8));
            i += 1 + m[0].length;
            continue;
          }
          s += map[n] ?? '\\' + n;
          i += 2;
          continue;
        }
        s += src[i++];
      }
      if (src[i] !== '"') throw new AwkSyntax('non-terminated string');
      i++;
      toks.push({ k: 'str', v: s });
      continue;
    }
    if (c === '/' && regexAllowed()) {
      let s = '';
      i++;
      let inBracket = false;
      while (i < src.length && (src[i] !== '/' || inBracket)) {
        if (src[i] === '\n') throw new AwkSyntax('unterminated regexp');
        if (src[i] === '\\' && i + 1 < src.length) {
          s += src[i + 1] === '/' ? '/' : src[i]! + src[i + 1]!;
          i += 2;
          continue;
        }
        if (src[i] === '[') inBracket = true;
        else if (src[i] === ']') inBracket = false;
        s += src[i++];
      }
      if (src[i] !== '/') throw new AwkSyntax('unterminated regexp');
      i++;
      toks.push({ k: 're', v: s });
      continue;
    }
    const num = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/.exec(src.slice(i));
    if (num) {
      toks.push({ k: 'num', v: Number(num[0]) });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_]\w*/.exec(src.slice(i));
    if (id) {
      const w = id[0];
      if (KEYWORDS.has(w)) toks.push({ k: 'kw', v: w });
      else if (BUILTIN_FUNCS.has(w)) toks.push({ k: 'func', v: w });
      else toks.push({ k: 'name', v: w });
      i += w.length;
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new AwkSyntax(`invalid char '${c}' in expression`);
    toks.push({ k: 'op', v: op === '**' ? '^' : op });
    i += op.length;
  }
  toks.push({ k: 'eof' });
  return toks;
}

// ---------------------------------------------------------------- AST

type Expr =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 're'; re: RegExp }
  | { t: 'var'; name: string }
  | { t: 'field'; e: Expr }
  | { t: 'idx'; name: string; keys: Expr[] }
  | { t: 'assign'; op: string; target: Expr; e: Expr }
  | { t: 'cond'; c: Expr; a: Expr; b: Expr }
  | { t: 'bin'; op: string; a: Expr; b: Expr }
  | { t: 'un'; op: string; e: Expr }
  | { t: 'incdec'; op: '++' | '--'; pre: boolean; target: Expr }
  | { t: 'match'; neg: boolean; a: Expr; re: Expr }
  | { t: 'in'; keys: Expr[]; name: string }
  | { t: 'call'; name: string; args: Expr[] }
  | { t: 'ufunc'; name: string; args: Expr[] }
  | { t: 'group'; e: Expr };

type Stmt =
  | { t: 'expr'; e: Expr }
  | { t: 'print'; args: Expr[]; fmt: boolean; redir?: { op: string; e: Expr } }
  | { t: 'if'; c: Expr; a: Stmt; b?: Stmt }
  | { t: 'while'; c: Expr; body: Stmt }
  | { t: 'do'; c: Expr; body: Stmt }
  | { t: 'for'; init?: Stmt; c?: Expr; step?: Stmt; body: Stmt }
  | { t: 'forin'; v: string; arr: string; body: Stmt }
  | { t: 'block'; body: Stmt[] }
  | { t: 'next' }
  | { t: 'exit'; e?: Expr }
  | { t: 'break' }
  | { t: 'continue' }
  | { t: 'return'; e?: Expr }
  | { t: 'delete'; name: string; keys?: Expr[] };

interface Rule {
  kind: 'begin' | 'end' | 'main';
  pat?: Expr;
  pat2?: Expr;
  active?: boolean;
  body?: Stmt[];
}

interface Func {
  params: string[];
  body: Stmt[];
}

class Parser {
  i = 0;
  funcs = new Map<string, Func>();
  constructor(readonly toks: Tok[]) {}

  peek(o = 0): Tok {
    return this.toks[this.i + o]!;
  }
  next(): Tok {
    return this.toks[this.i++]!;
  }
  isOp(v: string, o = 0): boolean {
    const t = this.peek(o);
    return t.k === 'op' && t.v === v;
  }
  isKw(v: string): boolean {
    const t = this.peek();
    return t.k === 'kw' && t.v === v;
  }
  expectOp(v: string) {
    if (!this.isOp(v)) this.fail();
    this.i++;
  }
  fail(): never {
    const t = this.peek();
    const shown = t.k === 'eof' ? 'end of file' : t.k === 'nl' ? 'newline' : 'v' in t ? String(t.v) : (t as { k: string }).k;
    throw new AwkSyntax(`syntax error at source line 1, near ${shown}`);
  }
  nl() {
    while (this.peek().k === 'nl') this.i++;
  }
  term() {
    while (this.peek().k === 'nl' || this.isOp(';')) this.i++;
  }

  program(): Rule[] {
    const rules: Rule[] = [];
    this.term();
    while (this.peek().k !== 'eof') {
      if (this.isKw('function')) {
        this.i++;
        const n = this.next();
        if (n.k !== 'name' && n.k !== 'func') this.fail();
        this.expectOp('(');
        const params: string[] = [];
        while (!this.isOp(')')) {
          const p = this.next();
          if (p.k !== 'name') this.fail();
          params.push(p.v);
          if (this.isOp(',')) {
            this.i++;
            this.nl();
          }
        }
        this.i++;
        this.nl();
        this.funcs.set((n as { v: string }).v, { params, body: this.block() });
      } else if (this.isKw('BEGIN') || this.isKw('END')) {
        const kind = (this.next() as { v: string }).v === 'BEGIN' ? 'begin' : 'end';
        this.nl();
        rules.push({ kind, body: this.block() });
      } else {
        const rule: Rule = { kind: 'main' };
        if (!this.isOp('{')) {
          rule.pat = this.expr();
          if (this.isOp(',')) {
            this.i++;
            this.nl();
            rule.pat2 = this.expr();
          }
        }
        if (this.isOp('{')) rule.body = this.block();
        rules.push(rule);
      }
      this.term();
    }
    return rules;
  }

  block(): Stmt[] {
    this.expectOp('{');
    const body: Stmt[] = [];
    this.term();
    while (!this.isOp('}')) {
      if (this.peek().k === 'eof') this.fail();
      body.push(this.stmt());
      this.term();
    }
    this.i++;
    return body;
  }

  simpleOrBlock(): Stmt {
    this.nl();
    if (this.isOp(';')) {
      this.i++;
      return { t: 'block', body: [] };
    }
    return this.stmt();
  }

  endSimple() {
    if (this.isOp(';') || this.peek().k === 'nl') {
      this.i++;
      return;
    }
    if (this.isOp('}') || this.peek().k === 'eof') return;
    this.fail();
  }

  stmt(): Stmt {
    const t = this.peek();
    if (t.k === 'op' && t.v === '{') return { t: 'block', body: this.block() };
    if (t.k === 'kw') {
      switch (t.v) {
        case 'if': {
          this.i++;
          this.expectOp('(');
          const c = this.expr();
          this.expectOp(')');
          const a = this.simpleOrBlock();
          const save = this.i;
          this.term();
          if (this.isKw('else')) {
            this.i++;
            return { t: 'if', c, a, b: this.simpleOrBlock() };
          }
          this.i = save;
          return { t: 'if', c, a };
        }
        case 'while': {
          this.i++;
          this.expectOp('(');
          const c = this.expr();
          this.expectOp(')');
          if (this.isOp(';')) {
            this.i++;
            return { t: 'while', c, body: { t: 'block', body: [] } };
          }
          return { t: 'while', c, body: this.simpleOrBlock() };
        }
        case 'do': {
          this.i++;
          const body = this.simpleOrBlock();
          this.term();
          if (!this.isKw('while')) this.fail();
          this.i++;
          this.expectOp('(');
          const c = this.expr();
          this.expectOp(')');
          this.endSimple();
          return { t: 'do', c, body };
        }
        case 'for': {
          this.i++;
          this.expectOp('(');
          if (this.peek().k === 'name' && this.peek(1).k === 'kw' && (this.peek(1) as { v: string }).v === 'in' && this.peek(2).k === 'name' && this.isOp(')', 3)) {
            const v = (this.next() as { v: string }).v;
            this.i++;
            const arr = (this.next() as { v: string }).v;
            this.i++;
            return { t: 'forin', v, arr, body: this.simpleOrBlock() };
          }
          const init = this.isOp(';') ? undefined : this.simpleStmt();
          this.expectOp(';');
          this.nl();
          const c = this.isOp(';') ? undefined : this.expr();
          this.expectOp(';');
          this.nl();
          const step = this.isOp(')') ? undefined : this.simpleStmt();
          this.expectOp(')');
          if (this.isOp(';')) {
            this.i++;
            return { t: 'for', init, c, step, body: { t: 'block', body: [] } };
          }
          return { t: 'for', init, c, step, body: this.simpleOrBlock() };
        }
        case 'next':
          this.i++;
          this.endSimple();
          return { t: 'next' };
        case 'break':
          this.i++;
          this.endSimple();
          return { t: 'break' };
        case 'continue':
          this.i++;
          this.endSimple();
          return { t: 'continue' };
        case 'exit':
        case 'return': {
          this.i++;
          const e = this.isOp(';') || this.isOp('}') || this.peek().k === 'nl' || this.peek().k === 'eof' ? undefined : this.expr();
          this.endSimple();
          return t.v === 'exit' ? { t: 'exit', e } : { t: 'return', e };
        }
      }
    }
    const s = this.simpleStmt();
    this.endSimple();
    return s;
  }

  simpleStmt(): Stmt {
    const t = this.peek();
    if (t.k === 'kw' && (t.v === 'print' || t.v === 'printf')) {
      this.i++;
      let args: Expr[] = [];
      if (!(this.isOp(';') || this.isOp('}') || this.isOp('>') || this.isOp('>>') || this.isOp('|') || this.peek().k === 'nl' || this.peek().k === 'eof')) {
        if (this.isOp('(')) {
          // print (a, b) > "f"  oder  print (a)(b)
          const save = this.i;
          this.i++;
          const list = [this.expr(true)];
          while (this.isOp(',')) {
            this.i++;
            this.nl();
            list.push(this.expr(true));
          }
          if (this.isOp(')') && (this.isOp(';', 1) || this.isOp('}', 1) || this.isOp('>', 1) || this.isOp('>>', 1) || this.peek(1).k === 'nl' || this.peek(1).k === 'eof')) {
            this.i++;
            args = list;
          } else {
            this.i = save;
            args = this.exprList();
          }
        } else args = this.exprList();
      }
      let redir: { op: string; e: Expr } | undefined;
      if (this.isOp('>') || this.isOp('>>') || this.isOp('|')) {
        const op = (this.next() as { v: string }).v;
        redir = { op, e: this.concat(true) };
      }
      return { t: 'print', args, fmt: t.v === 'printf', redir };
    }
    if (t.k === 'kw' && t.v === 'delete') {
      this.i++;
      const n = this.next();
      if (n.k !== 'name') this.fail();
      if (this.isOp('[')) {
        this.i++;
        const keys = this.exprList();
        this.expectOp(']');
        return { t: 'delete', name: n.v, keys };
      }
      return { t: 'delete', name: n.v };
    }
    return { t: 'expr', e: this.expr() };
  }

  exprList(): Expr[] {
    const list = [this.expr(true)];
    while (this.isOp(',')) {
      this.i++;
      this.nl();
      list.push(this.expr(true));
    }
    return list;
  }

  /** noGt: in print ist > eine Umleitung, kein Vergleich. */
  expr(noGt = false): Expr {
    return this.ternary(noGt);
  }

  ternary(noGt: boolean): Expr {
    const c = this.or(noGt);
    if (this.isOp('?')) {
      this.i++;
      this.nl();
      const a = this.ternary(noGt);
      this.nl();
      this.expectOp(':');
      this.nl();
      const b = this.ternary(noGt);
      return { t: 'cond', c, a, b };
    }
    if (this.peek().k === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '^='].includes((this.peek() as { v: string }).v)) {
      if (c.t === 'var' || c.t === 'field' || c.t === 'idx') {
        const op = (this.next() as { v: string }).v;
        this.nl();
        return { t: 'assign', op, target: c, e: this.ternary(noGt) };
      }
    }
    return c;
  }

  or(noGt: boolean): Expr {
    let a = this.and(noGt);
    while (this.isOp('||')) {
      this.i++;
      this.nl();
      a = { t: 'bin', op: '||', a, b: this.and(noGt) };
    }
    return a;
  }

  and(noGt: boolean): Expr {
    let a = this.inExpr(noGt);
    while (this.isOp('&&')) {
      this.i++;
      this.nl();
      a = { t: 'bin', op: '&&', a, b: this.inExpr(noGt) };
    }
    return a;
  }

  inExpr(noGt: boolean): Expr {
    let a = this.matchExpr(noGt);
    while (this.isKw('in')) {
      this.i++;
      const n = this.next();
      if (n.k !== 'name') this.fail();
      a = { t: 'in', keys: a.t === 'group' && (a as { e: Expr }).e ? [a.e] : [a], name: n.v };
    }
    return a;
  }

  matchExpr(noGt: boolean): Expr {
    let a = this.comparison(noGt);
    while (this.isOp('~') || this.isOp('!~')) {
      const neg = (this.next() as { v: string }).v === '!~';
      a = { t: 'match', neg, a, re: this.comparison(noGt) };
    }
    return a;
  }

  comparison(noGt: boolean): Expr {
    const a = this.concat(noGt);
    const t = this.peek();
    if (t.k === 'op' && ['<', '<=', '!=', '==', '>=', '>'].includes(t.v) && !(noGt && t.v === '>')) {
      this.i++;
      return { t: 'bin', op: t.v, a, b: this.concat(noGt) };
    }
    return a;
  }

  startsOperand(): boolean {
    const t = this.peek();
    if (t.k === 'num' || t.k === 'str' || t.k === 're' || t.k === 'name' || t.k === 'func') return true;
    if (t.k === 'op') return ['$', '(', '!', '++', '--', '-', '+'].includes(t.v) && !['-', '+'].includes(t.v);
    return false;
  }

  concat(noGt: boolean): Expr {
    let a = this.additive();
    while (this.startsOperand() && !this.isKw('in')) {
      a = { t: 'bin', op: 'concat', a, b: this.additive() };
    }
    void noGt;
    return a;
  }

  additive(): Expr {
    let a = this.mul();
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.next() as { v: string }).v;
      a = { t: 'bin', op, a, b: this.mul() };
    }
    return a;
  }

  mul(): Expr {
    let a = this.unary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const op = (this.next() as { v: string }).v;
      a = { t: 'bin', op, a, b: this.unary() };
    }
    return a;
  }

  unary(): Expr {
    if (this.isOp('!')) {
      this.i++;
      return { t: 'un', op: '!', e: this.unary() };
    }
    if (this.isOp('-') || this.isOp('+')) {
      const op = (this.next() as { v: string }).v;
      return { t: 'un', op, e: this.unary() };
    }
    return this.power();
  }

  power(): Expr {
    const a = this.postfix();
    if (this.isOp('^')) {
      this.i++;
      return { t: 'bin', op: '^', a, b: this.unaryPow() };
    }
    return a;
  }

  unaryPow(): Expr {
    if (this.isOp('-') || this.isOp('+') || this.isOp('!')) {
      const op = (this.next() as { v: string }).v;
      return { t: 'un', op, e: this.unaryPow() };
    }
    return this.power();
  }

  postfix(): Expr {
    if (this.isOp('++') || this.isOp('--')) {
      const op = (this.next() as { v: string }).v as '++' | '--';
      return { t: 'incdec', op, pre: true, target: this.postfix() };
    }
    const e = this.primary();
    if ((e.t === 'var' || e.t === 'field' || e.t === 'idx') && (this.isOp('++') || this.isOp('--'))) {
      const op = (this.next() as { v: string }).v as '++' | '--';
      return { t: 'incdec', op, pre: false, target: e };
    }
    return e;
  }

  primary(): Expr {
    const t = this.next();
    switch (t.k) {
      case 'num':
        return { t: 'num', v: t.v };
      case 'str':
        return { t: 'str', v: t.v };
      case 're':
        try {
          return { t: 're', re: new RegExp(posixToJs(t.v, true)) };
        } catch {
          throw new AwkSyntax(`invalid regular expression /${t.v}/`);
        }
      case 'op':
        if (t.v === '$') return { t: 'field', e: this.fieldOperand() };
        if (t.v === '(') {
          const e = this.expr();
          if (this.isOp(',')) {
            // (a, b) in arr
            const keys = [e];
            while (this.isOp(',')) {
              this.i++;
              keys.push(this.expr());
            }
            this.expectOp(')');
            if (!this.isKw('in')) this.fail();
            this.i++;
            const n = this.next();
            if (n.k !== 'name') this.fail();
            return { t: 'in', keys, name: n.v };
          }
          this.expectOp(')');
          return { t: 'group', e };
        }
        break;
      case 'func': {
        const args: Expr[] = [];
        if (this.isOp('(')) {
          this.i++;
          this.nl();
          if (!this.isOp(')')) args.push(...this.exprListNoGt());
          this.expectOp(')');
        } else if (t.v !== 'length') this.fail();
        return { t: 'call', name: t.v, args };
      }
      case 'name': {
        if (this.isOp('[')) {
          this.i++;
          const keys = this.exprListNoGt();
          this.expectOp(']');
          return { t: 'idx', name: t.v, keys };
        }
        if (this.isOp('(') && this.toks[this.i - 1] && this.funcs !== undefined) {
          // Benutzerfunktion – nur wenn „(“ direkt folgt
          this.i++;
          const args: Expr[] = [];
          this.nl();
          if (!this.isOp(')')) args.push(...this.exprListNoGt());
          this.expectOp(')');
          return { t: 'ufunc', name: t.v, args };
        }
        return { t: 'var', name: t.v };
      }
      case 'kw':
        if (t.v === 'getline') throw new AwkSyntax('getline is not supported in this lab');
        break;
    }
    this.i--;
    this.fail();
  }

  fieldOperand(): Expr {
    if (this.isOp('++') || this.isOp('--')) return this.postfix();
    if (this.isOp('-')) {
      this.i++;
      return { t: 'un', op: '-', e: this.fieldOperand() };
    }
    return this.primary();
  }

  exprListNoGt(): Expr[] {
    const list = [this.expr()];
    while (this.isOp(',')) {
      this.i++;
      this.nl();
      list.push(this.expr());
    }
    return list;
  }
}

// ---------------------------------------------------------------- Interpreter

class NextSignal {}
class ExitSig {
  constructor(readonly code: number) {}
}
class BreakSig {}
class ContinueSig {}
class ReturnSig {
  constructor(readonly v: Val) {}
}
class AwkRuntime extends Error {}

type Scope = Map<string, Val | Map<string, Val>>;

class Awk {
  globals: Scope = new Map();
  locals: Scope[] = [];
  fields: string[] = [''];
  nf = 0;
  out = '';
  files = new Map<string, string>();
  rngState = 1;

  constructor(
    readonly ctx: CmdCtx,
    readonly funcs: Map<string, Func>,
  ) {
    this.globals.set('FS', ' ');
    this.globals.set('OFS', ' ');
    this.globals.set('ORS', '\n');
    this.globals.set('RS', '\n');
    this.globals.set('NR', 0);
    this.globals.set('NF', 0);
    this.globals.set('FNR', 0);
    this.globals.set('FILENAME', '');
    this.globals.set('SUBSEP', '\x1c');
    this.globals.set('CONVFMT', '%.6g');
    this.globals.set('OFMT', '%.6g');
    this.globals.set('RSTART', 0);
    this.globals.set('RLENGTH', -1);
    const env = new Map<string, Val>();
    for (const [k, v] of Object.entries(ctx.env)) env.set(k, new StrNum(v));
    this.globals.set('ENVIRON', env);
  }

  scopeOf(name: string): Scope {
    const l = this.locals[this.locals.length - 1];
    return l && l.has(name) ? l : this.globals;
  }

  getVar(name: string): Val {
    if (name === 'NF') return this.nf;
    const v = this.scopeOf(name).get(name);
    if (v instanceof Map) throw new AwkRuntime(`can't use array ${name} in scalar context`);
    return v ?? UNINIT;
  }

  setVar(name: string, v: Val) {
    if (name === 'NF') {
      this.setNF(Math.trunc(toNum(v)));
      return;
    }
    const s = this.scopeOf(name);
    if (s.get(name) instanceof Map) throw new AwkRuntime(`can't assign to ${name}; it's an array name.`);
    s.set(name, v);
  }

  arr(name: string): Map<string, Val> {
    const s = this.scopeOf(name);
    let a = s.get(name);
    if (a === undefined || a === UNINIT) {
      a = new Map();
      s.set(name, a);
    }
    if (!(a instanceof Map)) throw new AwkRuntime(`can't use scalar ${name} as array`);
    return a;
  }

  key(keys: Expr[]): string {
    return keys.map((k) => toStr(this.eval(k), this.convfmt())).join(toStr(this.getVar('SUBSEP')));
  }

  convfmt(): string {
    return toStr(this.getVar('CONVFMT'));
  }

  // ---- Felder

  splitRecord(rec: string) {
    this.fields = [rec];
    const parts = this.splitStr(rec, toStr(this.getVar('FS')));
    this.fields.push(...parts);
    this.nf = parts.length;
  }

  splitStr(s: string, fs: string): string[] {
    if (fs === ' ') return s.split(/[ \t\n]+/).filter((x, i, a) => x !== '' || (i > 0 && i < a.length - 1));
    if (s === '') return [];
    if (fs.length === 1 && fs !== '\\') return s.split(fs === '\t' ? '\t' : fs);
    try {
      return s.split(new RegExp(posixToJs(fs, true)));
    } catch {
      return s.split(fs);
    }
  }

  getField(i: number): Val {
    if (i < 0) throw new AwkRuntime(`trying to access out of range field ${i}`);
    if (i === 0) return new StrNum(this.fields[0] ?? '');
    const f = this.fields[i];
    return f === undefined ? UNINIT : new StrNum(f);
  }

  rebuild() {
    this.fields[0] = this.fields.slice(1, this.nf + 1).map((f) => f ?? '').join(toStr(this.getVar('OFS')));
  }

  setField(i: number, v: Val) {
    if (i < 0) throw new AwkRuntime(`trying to access out of range field ${i}`);
    const s = toStr(v, this.convfmt());
    if (i === 0) {
      this.splitRecord(s);
      return;
    }
    while (this.fields.length <= i) this.fields.push('');
    this.fields[i] = s;
    if (i > this.nf) this.nf = i;
    this.rebuild();
  }

  setNF(n: number) {
    while (this.fields.length <= n) this.fields.push('');
    this.fields.length = n + 1;
    this.nf = n;
    this.rebuild();
  }

  // ---- Ausdrücke

  regexOf(e: Expr): RegExp {
    if (e.t === 're') return e.re;
    const src = toStr(this.eval(e));
    try {
      return new RegExp(posixToJs(src, true));
    } catch {
      throw new AwkRuntime(`invalid regular expression ${src}`);
    }
  }

  assign(target: Expr, v: Val): Val {
    if (target.t === 'var') this.setVar(target.name, v);
    else if (target.t === 'field') this.setField(Math.trunc(toNum(this.eval(target.e))), v);
    else if (target.t === 'idx') this.arr(target.name).set(this.key(target.keys), v);
    else if (target.t === 'group') return this.assign(target.e, v);
    else throw new AwkRuntime('invalid assignment target');
    return v;
  }

  eval(e: Expr): Val {
    this.ctx.tick();
    switch (e.t) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 're': return e.re.test(this.fields[0] ?? '') ? 1 : 0;
      case 'group': return this.eval(e.e);
      case 'var': return this.getVar(e.name);
      case 'field': return this.getField(Math.trunc(toNum(this.eval(e.e))));
      case 'idx': {
        const a = this.arr(e.name);
        const k = this.key(e.keys);
        if (!a.has(k)) a.set(k, UNINIT);
        return a.get(k)!;
      }
      case 'in': return this.arr(e.name).has(this.key(e.keys)) ? 1 : 0;
      case 'assign': {
        if (e.op === '=') {
          const v = this.eval(e.e);
          return this.assign(e.target, v instanceof StrNum && v !== UNINIT ? v : v);
        }
        const cur = toNum(this.eval(e.target));
        const r = toNum(this.eval(e.e));
        const n = this.arith(e.op[0]!, cur, r);
        return this.assign(e.target, n);
      }
      case 'incdec': {
        const cur = toNum(this.eval(e.target));
        const n = e.op === '++' ? cur + 1 : cur - 1;
        this.assign(e.target, n);
        return e.pre ? n : cur;
      }
      case 'cond': return toBool(this.eval(e.c)) ? this.eval(e.a) : this.eval(e.b);
      case 'un': {
        const v = this.eval(e.e);
        if (e.op === '!') return toBool(v) ? 0 : 1;
        return e.op === '-' ? -toNum(v) : toNum(v);
      }
      case 'match': {
        const s = toStr(this.eval(e.a), this.convfmt());
        const r = this.regexOf(e.re).test(s);
        return r !== e.neg ? 1 : 0;
      }
      case 'bin': {
        if (e.op === '&&') return toBool(this.eval(e.a)) && toBool(this.eval(e.b)) ? 1 : 0;
        if (e.op === '||') return toBool(this.eval(e.a)) || toBool(this.eval(e.b)) ? 1 : 0;
        const a = this.eval(e.a);
        const b = this.eval(e.b);
        switch (e.op) {
          case 'concat': return toStr(a, this.convfmt()) + toStr(b, this.convfmt());
          case '<': return compare(a, b) < 0 ? 1 : 0;
          case '<=': return compare(a, b) <= 0 ? 1 : 0;
          case '>': return compare(a, b) > 0 ? 1 : 0;
          case '>=': return compare(a, b) >= 0 ? 1 : 0;
          case '==': return compare(a, b) === 0 ? 1 : 0;
          case '!=': return compare(a, b) !== 0 ? 1 : 0;
          default: return this.arith(e.op, toNum(a), toNum(b));
        }
      }
      case 'call': return this.call(e.name, e.args);
      case 'ufunc': return this.callUser(e.name, e.args);
    }
  }

  arith(op: string, a: number, b: number): number {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/':
        if (b === 0) throw new AwkRuntime('division by zero');
        return a / b;
      case '%':
        if (b === 0) throw new AwkRuntime('division by zero in %');
        return a % b;
      case '^': return a ** b;
    }
    throw new AwkRuntime(`unknown operator ${op}`);
  }

  call(name: string, args: Expr[]): Val {
    const str = (i: number) => toStr(this.eval(args[i]!), this.convfmt());
    const num = (i: number) => toNum(this.eval(args[i]!));
    switch (name) {
      case 'length': {
        if (!args.length) return [...(this.fields[0] ?? '')].length;
        const a = args[0]!;
        if (a.t === 'var') {
          const v = this.scopeOf(a.name).get(a.name);
          if (v instanceof Map) return v.size;
        }
        return [...str(0)].length;
      }
      case 'substr': {
        const s = [...str(0)];
        const m = Math.round(num(1));
        const n = args.length > 2 ? Math.round(num(2)) : Infinity;
        const start = Math.max(1, m);
        const end = n === Infinity ? s.length + 1 : m + n;
        return s.slice(start - 1, Math.max(start - 1, end - 1)).join('');
      }
      case 'index': {
        const i = str(0).indexOf(str(1));
        return i + 1;
      }
      case 'split': {
        const a = args[1];
        if (!a || a.t !== 'var') throw new AwkRuntime('split: second argument must be an array');
        const fs = args[2] ? (args[2].t === 're' ? args[2].re.source : str(2)) : toStr(this.getVar('FS'));
        const parts = args[2]?.t === 're' ? str(0).split(args[2].re).filter((_, _i, arr) => !(arr.length === 1 && arr[0] === '')) : this.splitStr(str(0), fs);
        const arr = this.arr(a.name);
        arr.clear();
        parts.forEach((p, i) => arr.set(String(i + 1), new StrNum(p)));
        return parts.length;
      }
      case 'sub':
      case 'gsub': {
        const re = this.regexOf(args[0]!);
        const repl = str(1);
        const target: Expr = args[2] ?? { t: 'field', e: { t: 'num', v: 0 } };
        const s = toStr(this.eval(target), this.convfmt());
        let count = 0;
        const g = new RegExp(re.source, re.flags.replace('g', '') + (name === 'gsub' ? 'g' : ''));
        const res = s.replace(g, (m) => {
          count++;
          return repl.replace(/\\\\|\\&|&/g, (x) => (x === '&' ? m : x === '\\&' ? '&' : '\\'));
        });
        if (count) this.assign(target, res);
        return count;
      }
      case 'match': {
        const m = this.regexOf(args[1]!).exec(str(0));
        this.globals.set('RSTART', m ? m.index + 1 : 0);
        this.globals.set('RLENGTH', m ? m[0].length : -1);
        return m ? m.index + 1 : 0;
      }
      case 'sprintf':
        return sprintf(str(0), args.slice(1).map((a) => this.eval(a)));
      case 'toupper': return str(0).toUpperCase();
      case 'tolower': return str(0).toLowerCase();
      case 'int': return Math.trunc(num(0));
      case 'sqrt': return Math.sqrt(num(0));
      case 'exp': return Math.exp(num(0));
      case 'log': return Math.log(num(0));
      case 'sin': return Math.sin(num(0));
      case 'cos': return Math.cos(num(0));
      case 'atan2': return Math.atan2(num(0), num(1));
      case 'rand':
        this.rngState = (this.rngState * 1103515245 + 12345) & 0x7fffffff;
        return this.rngState / 0x80000000;
      case 'srand': {
        const prev = this.rngState;
        this.rngState = args.length ? Math.trunc(num(0)) : 0;
        return prev;
      }
      case 'system':
        throw new AwkRuntime('system() is not available in the lab');
    }
    throw new AwkRuntime(`calling undefined function ${name}`);
  }

  callUser(name: string, args: Expr[]): Val {
    const f = this.funcs.get(name);
    if (!f) throw new AwkRuntime(`calling undefined function ${name}`);
    if (this.locals.length > 200) throw new AwkRuntime('function call nesting too deep');
    const scope: Scope = new Map();
    f.params.forEach((p, i) => {
      const a = args[i];
      if (!a) scope.set(p, UNINIT);
      else if (a.t === 'var' && this.scopeOf(a.name).get(a.name) instanceof Map) scope.set(p, this.scopeOf(a.name).get(a.name)!);
      else scope.set(p, this.eval(a));
    });
    this.locals.push(scope);
    try {
      this.execList(f.body);
      return UNINIT;
    } catch (e) {
      if (e instanceof ReturnSig) return e.v;
      throw e;
    } finally {
      this.locals.pop();
    }
  }

  // ---- Anweisungen

  write(text: string, redir?: { op: string; e: Expr }) {
    if (!redir) {
      this.out += text;
      return;
    }
    if (redir.op === '|') throw new AwkRuntime('output to a pipe is not available in the lab');
    const name = toStr(this.eval(redir.e));
    if (name === '/dev/stdout' || name === '-') {
      this.out += text;
      return;
    }
    if (name === '/dev/stderr') {
      this.flush();
      this.ctx.io.err.write(text);
      return;
    }
    if (!this.files.has(name)) {
      let prev = '';
      if (redir.op === '>>') {
        const n = this.ctx.fs.lookup(this.ctx.abs(name));
        if (typeof n !== 'string' && n.kind === 'file') prev = n.content;
      }
      this.files.set(name, prev);
    }
    this.files.set(name, this.files.get(name)! + text);
  }

  flush() {
    if (this.out) this.ctx.io.out.write(this.out);
    this.out = '';
  }

  execList(list: Stmt[]) {
    for (const s of list) this.exec(s);
  }

  exec(s: Stmt): void {
    this.ctx.tick();
    switch (s.t) {
      case 'expr':
        this.eval(s.e);
        return;
      case 'print': {
        if (s.fmt) {
          if (!s.args.length) throw new AwkRuntime('printf: no format');
          const vals = s.args.map((a) => this.eval(a));
          this.write(sprintf(toStr(vals[0]!), vals.slice(1)), s.redir);
        } else {
          const ofmt = toStr(this.getVar('OFMT'));
          const parts = s.args.length ? s.args.map((a) => toStr(this.eval(a), ofmt)) : [this.fields[0] ?? ''];
          this.write(parts.join(toStr(this.getVar('OFS'))) + toStr(this.getVar('ORS')), s.redir);
        }
        return;
      }
      case 'if':
        if (toBool(this.eval(s.c))) this.exec(s.a);
        else if (s.b) this.exec(s.b);
        return;
      case 'while':
        while (toBool(this.eval(s.c))) {
          try {
            this.exec(s.body);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (!(e instanceof ContinueSig)) throw e;
          }
        }
        return;
      case 'do':
        do {
          try {
            this.exec(s.body);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (!(e instanceof ContinueSig)) throw e;
          }
        } while (toBool(this.eval(s.c)));
        return;
      case 'for':
        if (s.init) this.exec(s.init);
        while (!s.c || toBool(this.eval(s.c))) {
          try {
            this.exec(s.body);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (!(e instanceof ContinueSig)) throw e;
          }
          if (s.step) this.exec(s.step);
        }
        return;
      case 'forin': {
        const keys = [...this.arr(s.arr).keys()];
        for (const k of keys) {
          this.setVar(s.v, new StrNum(k));
          try {
            this.exec(s.body);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (!(e instanceof ContinueSig)) throw e;
          }
        }
        return;
      }
      case 'block':
        this.execList(s.body);
        return;
      case 'next':
        throw new NextSignal();
      case 'exit':
        throw new ExitSig(s.e ? Math.trunc(toNum(this.eval(s.e))) : 0);
      case 'break':
        throw new BreakSig();
      case 'continue':
        throw new ContinueSig();
      case 'return':
        throw new ReturnSig(s.e ? this.eval(s.e) : UNINIT);
      case 'delete':
        if (s.keys) this.arr(s.name).delete(this.key(s.keys));
        else this.arr(s.name).clear();
        return;
    }
  }
}

function assignArg(awk: Awk, a: string): boolean {
  const m = /^([A-Za-z_]\w*)=(.*)$/s.exec(a);
  if (!m) return false;
  const v = m[2]!.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
  awk.setVar(m[1]!, new StrNum(v));
  return true;
}

export const awk: Command = (ctx) => {
  const args = [...ctx.args];
  let fs: string | undefined;
  const assigns: string[] = [];
  let progSrc: string | undefined;
  const progFiles: string[] = [];
  while (args.length) {
    const a = args[0]!;
    if (a === '--') {
      args.shift();
      break;
    }
    if (a.startsWith('-F')) {
      args.shift();
      fs = a.length > 2 ? a.slice(2) : args.shift();
    } else if (a.startsWith('-v')) {
      args.shift();
      const v = a.length > 2 ? a.slice(2) : args.shift();
      if (v) assigns.push(v);
    } else if (a.startsWith('-f')) {
      args.shift();
      const f = a.length > 2 ? a.slice(2) : args.shift();
      if (f) progFiles.push(f);
    } else if (a.startsWith('-') && a.length > 1) {
      fail(ctx, `unknown option ${a} ignored`);
      args.shift();
    } else break;
  }
  if (progFiles.length) {
    const parts: string[] = [];
    for (const f of progFiles) {
      const t = readFile(ctx, f);
      if (t === null) return 2;
      parts.push(t);
    }
    progSrc = parts.join('\n');
  } else progSrc = args.shift();
  if (progSrc === undefined) {
    ctx.io.err.write('usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]\n');
    return 2;
  }

  let rules: Rule[];
  let parser: Parser;
  try {
    parser = new Parser(lex(progSrc));
    rules = parser.program();
  } catch (e) {
    if (e instanceof AwkSyntax) {
      ctx.io.err.write(`awk: ${e.message}\n`);
      return 2;
    }
    throw e;
  }

  const vm = new Awk(ctx, parser.funcs);
  if (fs !== undefined) vm.setVar('FS', fs === 't' ? '\t' : fs.replace(/\\t/g, '\t'));
  let code = 0;
  let failed = false;
  try {
    for (const a of assigns) assignArg(vm, a);
    try {
      for (const r of rules) if (r.kind === 'begin') vm.execList(r.body ?? []);
      const mains = rules.filter((r) => r.kind === 'main');
      const ends = rules.filter((r) => r.kind === 'end');
      if (mains.length || ends.length) {
        const operands = args.length ? args : ['-'];
        let fileCount = 0;
        for (const op of operands) {
          if (assignArg(vm, op)) continue;
          fileCount++;
          const text = op === '-' ? ctx.io.in.readAll() : readFile(ctx, op);
          if (text === null) {
            failed = true;
            continue;
          }
          vm.setVar('FILENAME', op === '-' ? '' : op);
          vm.setVar('FNR', 0);
          const rs = toStr(vm.getVar('RS'));
          const records = rs === '\n' ? splitLines(text) : rs === '' ? text.split(/\n\n+/).filter(Boolean).map((r) => r.replace(/\n+$/, '')) : text.split(rs).filter((r, i, a) => i < a.length - 1 || r !== '');
          for (const rec of records) {
            vm.setVar('NR', toNum(vm.getVar('NR')) + 1);
            vm.setVar('FNR', toNum(vm.getVar('FNR')) + 1);
            vm.splitRecord(rec);
            try {
              for (const r of mains) {
                let hit: boolean;
                if (!r.pat) hit = true;
                else if (r.pat2) {
                  if (r.active) {
                    hit = true;
                    if (toBool(vm.eval(r.pat2))) r.active = false;
                  } else if (toBool(vm.eval(r.pat))) {
                    hit = true;
                    r.active = !toBool(vm.eval(r.pat2));
                  } else hit = false;
                } else hit = toBool(vm.eval(r.pat));
                if (!hit) continue;
                if (r.body) vm.execList(r.body);
                else vm.write((vm.fields[0] ?? '') + toStr(vm.getVar('ORS')));
              }
            } catch (e) {
              if (!(e instanceof NextSignal)) throw e;
            }
          }
        }
        void fileCount;
      }
      for (const r of ends) vm.execList(r.body ?? []);
    } catch (e) {
      if (!(e instanceof ExitSig)) throw e;
      code = e.code;
      // exit in einer Regel: END läuft trotzdem (POSIX)
      try {
        for (const r of rules) if (r.kind === 'end' && !(e as ExitSig & { fromEnd?: boolean }).fromEnd) vm.execList(r.body ?? []);
      } catch (e2) {
        if (e2 instanceof ExitSig) code = e2.code;
        else throw e2;
      }
    }
  } catch (e) {
    vm.flush();
    if (e instanceof AwkRuntime) {
      ctx.io.err.write(`awk: ${e.message}\n`);
      return 2;
    }
    if (e instanceof BreakSig || e instanceof ContinueSig || e instanceof NextSignal || e instanceof ReturnSig) {
      ctx.io.err.write('awk: break, continue, next or return used outside its context\n');
      return 2;
    }
    throw e;
  }
  vm.flush();
  for (const [name, text] of vm.files) ctx.fs.write(ctx.abs(name), text);
  return code || (failed ? 2 : 0);
};
