export class ArithError extends Error {}

export interface ArithHost {
  get(name: string, index?: number): string | undefined;
  set(name: string, value: string, index?: number): void;
  nounset: boolean;
}

type Tok = { k: 'num' | 'id' | 'op' | 'eof'; v: string; pos: number };

const OPS = [
  '<<=', '>>=', '**', '++', '--', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
  '<<', '>>', '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '?', ':', '(', ')', '[', ']', ',',
];
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '|=', '^=']);

function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9][0-9a-zA-Z_#@]*/.exec(s.slice(i))!;
      out.push({ k: 'num', v: m[0], pos: i });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_]\w*/.exec(s.slice(i))!;
      out.push({ k: 'id', v: m[0], pos: i });
      i += m[0].length;
      continue;
    }
    const op = OPS.find((o) => s.startsWith(o, i));
    if (!op) throw new ArithError(`syntax error: invalid arithmetic operator (error token is "${s.slice(i)}")`);
    out.push({ k: 'op', v: op, pos: i });
    i += op.length;
  }
  out.push({ k: 'eof', v: '', pos: s.length });
  return out;
}

export function parseNumber(v: string): number {
  let m: RegExpExecArray | null;
  if (/^0[xX][0-9a-fA-F]+$/.test(v)) return parseInt(v.slice(2), 16);
  if (/^0[0-7]+$/.test(v)) return parseInt(v, 8);
  if (/^[0-9]+$/.test(v)) {
    if (/^0\d/.test(v)) throw new ArithError(`value too great for base (error token is "${v}")`);
    return Number(v);
  }
  if ((m = /^(\d+)#([0-9a-zA-Z@_]+)$/.exec(v))) {
    const base = Number(m[1]);
    if (base < 2 || base > 64) throw new ArithError(`invalid arithmetic base (error token is "${v}")`);
    let n = 0;
    for (const ch of m[2]) {
      let d: number;
      if (/[0-9]/.test(ch)) d = ch.charCodeAt(0) - 48;
      else if (/[a-z]/.test(ch)) d = ch.charCodeAt(0) - 87;
      else if (/[A-Z]/.test(ch)) d = base <= 36 ? ch.charCodeAt(0) - 55 : ch.charCodeAt(0) - 29;
      else d = ch === '@' ? 62 : 63;
      if (d >= base) throw new ArithError(`value too great for base (error token is "${v}")`);
      n = n * base + d;
    }
    return n;
  }
  throw new ArithError(`value too great for base (error token is "${v}")`);
}

/** 64-Bit-Ganzzahl wie in Bash. */
function big(n: bigint): number {
  return Number(BigInt.asIntN(64, n));
}

function int(n: number): number {
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

class Evaluator {
  private toks: Tok[];
  private i = 0;
  private skip = 0;

  constructor(
    private readonly src: string,
    private readonly host: ArithHost,
    private readonly depth: number,
  ) {
    if (depth > 64) throw new ArithError('expression recursion level exceeded');
    this.toks = tokenize(src);
  }

  run(): number {
    if (this.toks.length === 1) return 0;
    const v = this.comma();
    if (this.cur.k !== 'eof') this.fail('syntax error in expression');
    return v;
  }

  private get cur(): Tok {
    return this.toks[this.i];
  }

  private fail(what: string): never {
    // Wie Bash: am Ende des Ausdrucks zeigt der Fehler auf das letzte gelesene Token.
    const t = this.cur.k === 'eof' && this.i > 0 ? this.toks[this.i - 1] : this.cur;
    throw new ArithError(`${what} (error token is "${this.src.slice(t.pos).trimEnd()}")`);
  }

  private isOp(v: string): boolean {
    return this.cur.k === 'op' && this.cur.v === v;
  }

  private eat(v: string): void {
    if (!this.isOp(v)) this.fail('syntax error in expression');
    this.i++;
  }

  private comma(): number {
    let v = this.assign();
    while (this.isOp(',')) {
      this.i++;
      v = this.assign();
    }
    return v;
  }

  /** Prüft, ob ab Position i ein L-Wert mit Zuweisungsoperator folgt. */
  private lvalueAhead(): boolean {
    if (this.cur.k !== 'id') return false;
    let j = this.i + 1;
    if (this.toks[j].k === 'op' && this.toks[j].v === '[') {
      let depth = 0;
      for (; j < this.toks.length; j++) {
        const t = this.toks[j];
        if (t.k === 'op' && t.v === '[') depth++;
        else if (t.k === 'op' && t.v === ']' && --depth === 0) break;
      }
      j++;
    }
    const t = this.toks[j];
    return !!t && t.k === 'op' && ASSIGN_OPS.has(t.v);
  }

  private lvalue(): { name: string; index?: number } {
    const name = this.cur.v;
    this.i++;
    if (this.isOp('[')) {
      this.i++;
      const index = this.comma();
      this.eat(']');
      return { name, index };
    }
    return { name };
  }

  private assign(): number {
    if (this.lvalueAhead()) {
      const lv = this.lvalue();
      const op = this.cur.v;
      this.i++;
      const rhs = this.assign();
      let v = rhs;
      if (op !== '=') v = this.binary(op.slice(0, -1), this.valueOf(lv), rhs);
      this.store(lv, v);
      return v;
    }
    return this.ternary();
  }

  private ternary(): number {
    const c = this.binop(0);
    if (!this.isOp('?')) return c;
    this.i++;
    if (!c) this.skip++;
    const a = this.assign();
    if (!c) this.skip--;
    this.eat(':');
    if (c) this.skip++;
    const b = this.ternary();
    if (c) this.skip--;
    return c ? a : b;
  }

  private static LEVELS: string[][] = [
    ['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%'],
  ];

  private binop(level: number): number {
    if (level >= Evaluator.LEVELS.length) return this.power();
    const ops = Evaluator.LEVELS[level];
    let a = this.binop(level + 1);
    while (this.cur.k === 'op' && ops.includes(this.cur.v)) {
      const op = this.cur.v;
      this.i++;
      if (op === '&&' || op === '||') {
        const short = op === '&&' ? !a : !!a;
        if (short) this.skip++;
        const b = this.binop(level + 1);
        if (short) this.skip--;
        a = short ? (op === '||' ? 1 : 0) : b ? 1 : 0;
        continue;
      }
      const b = this.binop(level + 1);
      a = this.binary(op, a, b);
    }
    return a;
  }

  private binary(op: string, a: number, b: number): number {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/':
      case '%':
        if (b === 0) {
          if (this.skip) return 0;
          throw new ArithError(`division by 0 (error token is "${this.src.slice(this.toks[this.i - 1].pos).trim() || String(b)}")`);
        }
        return op === '/' ? int(a / b) : a % b;
      case '**':
        if (b < 0) {
          if (this.skip) return 0;
          throw new ArithError('exponent less than 0');
        }
        return int(a ** b);
      case '<<': return big(BigInt(a) << BigInt(b & 63));
      case '>>': return big(BigInt(a) >> BigInt(b & 63));
      case '&': return big(BigInt(a) & BigInt(b));
      case '|': return big(BigInt(a) | BigInt(b));
      case '^': return big(BigInt(a) ^ BigInt(b));
      case '==': return a === b ? 1 : 0;
      case '!=': return a !== b ? 1 : 0;
      case '<': return a < b ? 1 : 0;
      case '>': return a > b ? 1 : 0;
      case '<=': return a <= b ? 1 : 0;
      case '>=': return a >= b ? 1 : 0;
    }
    return this.fail('syntax error in expression');
  }

  private power(): number {
    const a = this.unary();
    if (this.isOp('**')) {
      this.i++;
      const b = this.power();
      return this.binary('**', a, b);
    }
    return a;
  }

  private unary(): number {
    const t = this.cur;
    if (t.k === 'op') {
      switch (t.v) {
        case '!':
          this.i++;
          return this.unary() ? 0 : 1;
        case '~':
          this.i++;
          return big(~BigInt(this.unary()));
        case '-':
          this.i++;
          return -this.unary();
        case '+':
          this.i++;
          return this.unary();
        case '++':
        case '--': {
          this.i++;
          if (this.cur.k !== 'id') this.fail('syntax error: operand expected');
          const lv = this.lvalue();
          const v = this.valueOf(lv) + (t.v === '++' ? 1 : -1);
          this.store(lv, v);
          return v;
        }
      }
    }
    return this.postfix();
  }

  private postfix(): number {
    const t = this.cur;
    if (t.k === 'num') {
      this.i++;
      return parseNumber(t.v);
    }
    if (t.k === 'id') {
      const lv = this.lvalue();
      const v = this.valueOf(lv);
      if (this.isOp('++') || this.isOp('--')) {
        const d = this.cur.v === '++' ? 1 : -1;
        this.i++;
        this.store(lv, v + d);
      }
      return v;
    }
    if (this.isOp('(')) {
      this.i++;
      const v = this.comma();
      this.eat(')');
      return v;
    }
    return this.fail('syntax error: operand expected');
  }

  private valueOf(lv: { name: string; index?: number }): number {
    if (this.skip) return 0;
    const s = this.host.get(lv.name, lv.index);
    if (s === undefined && this.host.nounset) throw new ArithError(`${lv.name}: unbound variable`);
    return evalArith(s ?? '', this.host, this.depth + 1);
  }

  private store(lv: { name: string; index?: number }, v: number): void {
    if (!this.skip) this.host.set(lv.name, String(v), lv.index);
  }
}

/** Wertet einen arithmetischen Ausdruck aus (bereits $-expandiert). */
export function evalArith(src: string, host: ArithHost, depth = 0): number {
  const t = src.trim();
  if (t === '') return 0;
  if (/^-?\d+$/.test(t) && !/^-?0\d/.test(t)) return Number(t);
  return new Evaluator(src, host, depth).run();
}
