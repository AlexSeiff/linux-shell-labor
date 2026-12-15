/** printf-Formatierung (geteilt von printf-Builtin und awk). */

export interface FormatConv {
  int(v: string | number): number;
  float(v: string | number): number;
  str(v: string | number): string;
}

const SIMPLE_ESC: Record<string, string> = {
  n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', e: '\x1b', E: '\x1b', '\\': '\\', '"': '"', "'": "'",
};

/**
 * Backslash-Escapes auflösen. mode 'printf': \NNN oktal; mode 'echo'/'b': \0NNN oktal und \c beendet.
 */
export function processEscapes(s: string, mode: 'printf' | 'echo'): { text: string; stop: boolean } {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\' || i + 1 >= s.length) {
      out += c;
      continue;
    }
    const n = s[i + 1];
    if (n in SIMPLE_ESC && !(mode === 'echo' && (n === '"' || n === "'"))) {
      out += SIMPLE_ESC[n];
      i++;
    } else if (n === 'c' && mode === 'echo') {
      return { text: out, stop: true };
    } else if (n === 'x') {
      const m = /^[0-9a-fA-F]{1,2}/.exec(s.slice(i + 2));
      if (m) {
        out += String.fromCharCode(parseInt(m[0], 16));
        i += 1 + m[0].length;
      } else out += '\\';
    } else if (mode === 'echo' && n === '0') {
      const m = /^[0-7]{0,3}/.exec(s.slice(i + 2))![0];
      out += String.fromCharCode(parseInt(m || '0', 8));
      i += 1 + m.length;
    } else if (mode === 'printf' && /[0-7]/.test(n)) {
      const m = /^[0-7]{1,3}/.exec(s.slice(i + 1))![0];
      out += String.fromCharCode(parseInt(m, 8));
      i += m.length;
    } else out += '\\';
  }
  return { text: out, stop: false };
}

function pad(s: string, width: number, left: boolean, zero = false): string {
  if (s.length >= width) return s;
  if (left) return s + ' '.repeat(width - s.length);
  if (zero) {
    const sign = /^[+\- ]/.test(s) ? s[0] : '';
    const rest = sign ? s.slice(1) : s;
    const pre = /^0[xX]/.test(rest) ? rest.slice(0, 2) : '';
    return sign + pre + '0'.repeat(width - s.length) + rest.slice(pre.length);
  }
  return ' '.repeat(width - s.length) + s;
}

function fixExp(s: string): string {
  return s.replace(/e([+-])(\d)$/, 'e$10$2');
}

/** Wie C-printf %.<p>f für x >= 0: exakte Halbwerte werden zur geraden Ziffer gerundet (2.25 → 2.2). */
export function cFixed(x: number, p: number): string {
  p = Math.min(p, 100);
  if (x >= 1e21) return BigInt(Math.round(x)).toString() + (p ? '.' + '0'.repeat(p) : '');
  const s = x.toFixed(p);
  const more = Math.min(100, p + 60);
  if (more === p) return s;
  const exact = x.toFixed(more);
  const tail = exact.slice(exact.length - (more - p));
  if (!/^50*$/.test(tail)) return s;
  const down = exact.slice(0, exact.length - tail.length).replace(/\.$/, '');
  return Number(down[down.length - 1]) % 2 === 0 ? down : s;
}

export function formatG(x: number, prec: number, alt = false): string {
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : x < 0 ? '-inf' : 'nan';
  if (prec === 0) prec = 1;
  if (x === 0) return alt ? '0.' + '0'.repeat(prec - 1) : '0';
  const e = Number(x.toExponential(prec - 1).split('e')[1]);
  let s: string;
  if (e < -4 || e >= prec) {
    s = x.toExponential(prec - 1);
    if (!alt) s = s.replace(/\.?0+e/, 'e');
    s = fixExp(s);
  } else {
    s = x.toFixed(Math.max(0, prec - 1 - e));
    if (!alt && s.includes('.')) s = s.replace(/\.?0+$/, '');
  }
  return s;
}

/**
 * Formatiert einmal durch das Format; liefert Text, verbrauchte Argumente und ob
 * überhaupt Konversionen vorkamen.
 */
export function formatOnce(
  fmt: string,
  args: (string | number)[],
  start: number,
  conv: FormatConv,
  escapes: boolean,
): { text: string; next: number; convs: number; stop: boolean } {
  let out = '';
  let ai = start;
  let convs = 0;
  const nextArg = (): string | number | undefined => (ai < args.length ? args[ai++] : undefined);
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c === '\\' && escapes) {
      const m = /^\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|.)/s.exec(fmt.slice(i));
      if (m) {
        out += processEscapes(m[0], 'printf').text;
        i += m[0].length - 1;
        continue;
      }
    }
    if (c !== '%') {
      out += c;
      continue;
    }
    if (fmt[i + 1] === '%') {
      out += '%';
      i++;
      continue;
    }
    const m = /^%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d*))?([diouxXeEfFgGsbcq])/.exec(fmt.slice(i));
    if (!m) {
      out += c;
      continue;
    }
    i += m[0].length - 1;
    convs++;
    const flags = m[1];
    let width = 0;
    let left = flags.includes('-');
    if (m[2] === '*') {
      width = conv.int(nextArg() ?? 0);
      if (width < 0) {
        left = true;
        width = -width;
      }
    } else if (m[2]) width = Number(m[2]);
    let prec: number | null = null;
    if (m[3] !== undefined) prec = m[3] === '*' ? conv.int(nextArg() ?? 0) : Number(m[3] || 0);
    const zero = flags.includes('0') && !left;
    const sign = (n: number, s: string) => (n < 0 || Object.is(n, -0) ? s : flags.includes('+') ? '+' + s : flags.includes(' ') ? ' ' + s : s);
    const type = m[4];
    const a = nextArg();
    switch (type) {
      case 's':
      case 'q': {
        let s = a === undefined ? '' : conv.str(a);
        if (type === 'q') s = s === '' ? "''" : /^[\w@%+=:,./-]+$/.test(s) ? s : s.replace(/[^\w@%+=:,./-]/g, '\\$&');
        if (prec !== null) s = s.slice(0, prec);
        out += pad(s, width, left);
        break;
      }
      case 'b': {
        const r = processEscapes(a === undefined ? '' : conv.str(a), 'echo');
        let s = r.text;
        if (prec !== null) s = s.slice(0, prec);
        out += pad(s, width, left);
        if (r.stop) return { text: out, next: ai, convs, stop: true };
        break;
      }
      case 'c': {
        const s = a === undefined ? '' : typeof a === 'number' ? String.fromCharCode(a) : (conv.str(a)[0] ?? '');
        out += pad(s, width, left);
        break;
      }
      case 'd':
      case 'i': {
        const n = a === undefined ? 0 : conv.int(a);
        let s = String(Math.abs(n));
        if (prec !== null) s = s.padStart(prec, '0');
        out += pad(sign(n, n < 0 ? '-' + s : s), width, left, zero && prec === null);
        break;
      }
      case 'o':
      case 'u':
      case 'x':
      case 'X': {
        const n = a === undefined ? 0 : conv.int(a);
        const big = n < 0 ? BigInt.asUintN(64, BigInt(n)) : BigInt(n);
        let s = big.toString(type === 'o' ? 8 : type === 'u' ? 10 : 16);
        if (type === 'X') s = s.toUpperCase();
        if (prec !== null) s = s.padStart(prec, '0');
        if (flags.includes('#') && n !== 0) s = (type === 'o' ? '0' : type === 'x' ? '0x' : type === 'X' ? '0X' : '') + s;
        out += pad(s, width, left, zero && prec === null);
        break;
      }
      default: {
        const n = a === undefined ? 0 : conv.float(a);
        const p = prec ?? 6;
        let s: string;
        if (!Number.isFinite(n)) s = Number.isNaN(n) ? 'nan' : n > 0 ? 'inf' : '-inf';
        else if (type === 'f' || type === 'F') s = cFixed(Math.abs(n), p);
        else if (type === 'e' || type === 'E') s = fixExp(Math.abs(n).toExponential(p));
        else s = formatG(Math.abs(n), p, flags.includes('#'));
        if (type === 'E' || type === 'G' || type === 'F') s = s.toUpperCase();
        out += pad(sign(n, n < 0 ? '-' + s : s), width, left, zero);
      }
    }
  }
  return { text: out, next: ai, convs, stop: false };
}
