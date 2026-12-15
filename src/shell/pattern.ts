/** Glob-Muster, POSIX-Regex → JS, Sortierung. */

const CLASSES: Record<string, string> = {
  alpha: 'a-zA-Z',
  digit: '0-9',
  alnum: 'a-zA-Z0-9',
  upper: 'A-Z',
  lower: 'a-z',
  space: ' \\t\\n\\r\\f\\v',
  blank: ' \\t',
  punct: '!-\\/:-@\\[-`{-~',
  xdigit: '0-9A-Fa-f',
  cntrl: '\\x00-\\x1f\\x7f',
  print: '\\x20-\\x7e',
  graph: '\\x21-\\x7e',
  word: '\\w',
};

function escRe(c: string): string {
  return c.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
}

/**
 * Liest einen Klammerausdruck ab p[i] === '['. Liefert JS-Klasse und Endindex
 * (Index nach ']') oder null, wenn er nicht geschlossen wird.
 */
function bracket(p: string, i: number, glob: boolean): { re: string; end: number } | null {
  let j = i + 1;
  let neg = false;
  if (p[j] === '^' || (glob && p[j] === '!')) {
    neg = true;
    j++;
  }
  let body = '';
  let first = true;
  for (; j < p.length; j++) {
    const c = p[j];
    if (c === ']' && !first) return { re: '[' + (neg ? '^' : '') + body + ']', end: j + 1 };
    first = false;
    if (c === '[' && p[j + 1] === ':') {
      const e = p.indexOf(':]', j + 2);
      if (e > 0) {
        const cls = CLASSES[p.slice(j + 2, e)];
        if (cls !== undefined) {
          body += cls;
          j = e + 1;
          continue;
        }
      }
    }
    if (c === '\\' && glob && j + 1 < p.length) {
      body += escRe(p[++j]);
      continue;
    }
    if (c === '-' && body && p[j + 1] !== ']' && p[j + 1] !== undefined) {
      body += '-';
      continue;
    }
    body += c === '\\' ? '\\\\' : escRe(c);
  }
  return null;
}

/** Index der schließenden Klammer eines extglob-Musters ab p[i] === '(' oder -1. */
function extEnd(p: string, i: number): number {
  let depth = 0;
  for (let j = i; j < p.length; j++) {
    if (p[j] === '\\') j++;
    else if (p[j] === '(') depth++;
    else if (p[j] === ')' && --depth === 0) return j;
  }
  return -1;
}

/** Teilt extglob-Alternativen an | auf oberster Ebene. */
function extAlts(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (c === '\\') {
      cur += c + (s[j + 1] ?? '');
      j++;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (c === '|' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Glob-Muster (Backslash maskiert) → Regex-Quelltext ohne Anker. extglob ?(…) *(…) +(…) @(…) !(…) wird unterstützt. */
export function globToRegex(p: string, pathname = false): string {
  let out = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if ('?*+@!'.includes(c) && p[i + 1] === '(') {
      const e = extEnd(p, i + 1);
      if (e > 0) {
        const alts = extAlts(p.slice(i + 2, e)).map((a) => globToRegex(a, pathname)).join('|');
        const rest = globToRegex(p.slice(e + 1), pathname);
        const q = { '?': '?', '*': '*', '+': '+', '@': '' }[c as '?'];
        // !(…): passt auf alles, was zusammen mit dem Rest nicht auf eine Alternative passt
        if (c === '!') return out + `(?:(?!(?:${alts})${rest}$)${pathname ? '[^/]' : '[\\s\\S]'}*?)` + rest;
        out += `(?:${alts})${q}`;
        i = e;
        continue;
      }
    }
    if (c === '\\' && i + 1 < p.length) out += escRe(p[++i]);
    else if (c === '*') out += pathname ? '[^/]*' : '[\\s\\S]*';
    else if (c === '?') out += pathname ? '[^/]' : '[\\s\\S]';
    else if (c === '[') {
      const b = bracket(p, i, true);
      if (b) {
        out += b.re;
        i = b.end - 1;
      } else out += '\\[';
    } else out += escRe(c);
  }
  return out;
}

const cache = new Map<string, RegExp>();
export function globRegex(p: string, nocase = false): RegExp {
  const key = (nocase ? 'i:' : 's:') + p;
  let re = cache.get(key);
  if (!re) {
    re = new RegExp('^(?:' + globToRegex(p) + ')$', nocase ? 'i' : '');
    if (cache.size > 2000) cache.clear();
    cache.set(key, re);
  }
  return re;
}

export function globMatch(p: string, s: string, nocase = false): boolean {
  return globRegex(p, nocase).test(s);
}

export function hasGlob(p: string): boolean {
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '\\') i++;
    else if (c === '*' || c === '?') return true;
    else if ((c === '+' || c === '@' || c === '!') && p[i + 1] === '(' && extEnd(p, i + 1) > 0) return true;
    else if (c === '[' && bracket(p, i, true)) return true;
  }
  return false;
}

export function escapeGlob(s: string): string {
  return s.replace(/[\\*?[\]()]/g, '\\$&');
}

export function unescapeGlob(s: string): string {
  return s.replace(/\\(.)/g, '$1');
}

/** POSIX BRE/ERE → JS-Regex-Quelltext. */
export function posixToJs(p: string, ere: boolean): string {
  let out = '';
  let atStart = true;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    const start = atStart;
    atStart = false;
    if (c === '\\') {
      const n = p[++i];
      if (n === undefined) out += '\\\\';
      else if (!ere && '(){}|+?'.includes(n)) {
        out += n;
        if (n === '(' || n === '|') atStart = true;
      } else if (n === '<' || n === '>') out += '\\b';
      else if ('wWsSbB'.includes(n)) out += '\\' + n;
      else if (/[1-9]/.test(n)) out += '\\' + n;
      else if (n === 'n') out += '\\n';
      else if (n === 't') out += '\\t';
      else out += escRe(n);
      continue;
    }
    if (c === '[') {
      const b = bracket(p, i, false);
      if (b) {
        out += b.re;
        i = b.end - 1;
      } else out += '\\[';
      continue;
    }
    if (!ere && '(){}|+?'.includes(c)) {
      out += '\\' + c;
      continue;
    }
    if (c === '*' && start) {
      out += '\\*';
      continue;
    }
    if (ere && c === '{' && !/^\{\d*(,\d*)?\}/.test(p.slice(i))) {
      out += '\\{';
      continue;
    }
    if (ere && (c === '(' || c === '|')) atStart = true;
    if (c === '^') atStart = true;
    if (c === '/') {
      out += '\\/';
      continue;
    }
    out += c;
  }
  return out;
}

/** Sortierung ähnlich glibc en_US.UTF-8: Satzzeichen ignorieren, Groß/klein zweitrangig. */
export function collate(a: string, b: string): number {
  const ka = a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const kb = b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  if (ka !== kb) return ka < kb ? -1 : 1;
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  if (la !== lb) return la < lb ? -1 : 1;
  if (a !== b) {
    // Kleinbuchstaben vor Großbuchstaben
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] !== b[i]) return a[i] > b[i] ? -1 : 1;
    }
    return a.length - b.length;
  }
  return 0;
}

/** Brace-Sequenz {a..b[..step]} → Liste oder null. */
export function braceSequence(s: string): string[] | null {
  const m = /^(-?\d+|[A-Za-z])\.\.(-?\d+|[A-Za-z])(?:\.\.(-?\d+))?$/.exec(s);
  if (!m) return null;
  const [, a, b, st] = m;
  const isNum = /\d/.test(a);
  if (isNum !== /\d/.test(b)) return null;
  let step = Math.abs(Number(st ?? 1)) || 1;
  const out: string[] = [];
  if (isNum) {
    const x = Number(a);
    const y = Number(b);
    const pad = /^-?0\d/.test(a) || /^-?0\d/.test(b) ? Math.max(a.length, b.length) : 0;
    if (x > y) step = -step;
    for (let v = x; step > 0 ? v <= y : v >= y; v += step) {
      let t = String(Math.abs(v)).padStart(pad - (v < 0 ? 1 : 0), '0');
      if (v < 0) t = '-' + t;
      out.push(t);
      if (out.length > 100000) break;
    }
  } else {
    const x = a.charCodeAt(0);
    const y = b.charCodeAt(0);
    if (x > y) step = -step;
    for (let v = x; step > 0 ? v <= y : v >= y; v += step) out.push(String.fromCharCode(v));
  }
  return out;
}
