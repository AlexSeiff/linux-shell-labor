/** Textwerkzeuge im Stil von GNU coreutils/grep (Locale: C). */
import { byteLength, canAccess } from '../fs';
import { posixToJs } from '../pattern';
import type { CmdCtx, Command } from './types';
import { fail, inputs, joinLines, parseArgs, splitLines, usage } from './util';

/** Zeilen mit Zeilenende (letzte Zeile evtl. ohne). */
function chunks(text: string): string[] {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

function cmpC(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// ---------------------------------------------------------------- grep

export const grep: Command = (ctx) => {
  const args = ctx.args.filter((a) => !a.startsWith('--color'));
  const p = parseArgs(
    { ...ctx, args },
    {
      bool: 'ivcnqEFGoxwlLhHrRsy',
      value: 'efmABC',
      long: {
        'ignore-case': 'i', 'invert-match': 'v', count: 'c', 'line-number': 'n', quiet: 'q', silent: 'q',
        'extended-regexp': 'E', 'fixed-strings': 'F', 'basic-regexp': 'G', 'only-matching': 'o', 'line-regexp': 'x',
        'word-regexp': 'w', 'files-with-matches': 'l', 'files-without-match': 'L', 'no-filename': 'h',
        'with-filename': 'H', recursive: 'r', 'no-messages': 's', regexp: 'e', file: 'f', 'max-count': 'm',
        'after-context': 'A', 'before-context': 'B', context: 'C',
      },
    },
  );
  if (!p) return 2;
  const f = p.flags;
  let patterns: string[] = [...(p.multi.get('e') ?? [])];
  for (const pf of p.multi.get('f') ?? []) {
    const n = ctx.fs.lookup(ctx.abs(pf));
    if (typeof n === 'string' || n.kind !== 'file') {
      fail(ctx, `${pf}: No such file or directory`);
      return 2;
    }
    patterns.push(...splitLines(n.content));
  }
  if (!p.multi.has('e') && !p.multi.has('f')) {
    const pat = p.rest.shift();
    if (pat === undefined) {
      ctx.io.err.write("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n");
      return 2;
    }
    patterns = pat.split('\n');
  }
  const ere = f.has('E');
  let re: RegExp;
  try {
    const parts = patterns.map((s) => (f.has('F') ? s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') : posixToJs(s, ere)));
    let src = parts.map((s) => `(?:${s})`).join('|');
    if (f.has('x')) src = `^(?:${src})$`;
    else if (f.has('w')) src = `(?<![A-Za-z0-9_])(?:${src})(?![A-Za-z0-9_])`;
    re = new RegExp(src, f.has('i') || f.has('y') ? 'i' : '');
  } catch {
    fail(ctx, 'Unmatched ( or \\(');
    return 2;
  }
  const recursive = f.has('r') || f.has('R');
  const quietErr = f.has('s');
  let files = p.rest;
  if (!files.length) files = recursive ? ['.'] : ['-'];

  // Dateien sammeln (rekursiv)
  const targets: { name: string; text: string }[] = [];
  let error = false;
  const addPath = (name: string) => {
    if (name === '-') {
      targets.push({ name: '(standard input)', text: ctx.io.in.readAll() });
      return;
    }
    const node = ctx.fs.lookup(ctx.abs(name));
    if (typeof node === 'string') {
      if (!quietErr) fail(ctx, `${name}: No such file or directory`);
      error = true;
      return;
    }
    if (node.kind === 'dir') {
      if (!recursive) {
        if (!quietErr) fail(ctx, `${name}: Is a directory`);
        error = true;
        return;
      }
      for (const child of [...node.children.keys()].sort(cmpC)) addPath(name.endsWith('/') ? name + child : `${name}/${child}`);
      return;
    }
    if (!canAccess(node, 4)) {
      if (!quietErr) fail(ctx, `${name}: Permission denied`);
      error = true;
      return;
    }
    targets.push({ name: recursive && name.startsWith('./') && !p.rest.length ? name.slice(2) : name, text: node.content });
  };
  files.forEach(addPath);

  const withName = f.has('H') || (!f.has('h') && (targets.length > 1 || files.length > 1 || recursive));
  const max = f.has('m') ? Number(f.get('m')) : Infinity;
  const after = Number(f.get('A') ?? f.get('C') ?? 0);
  const before = Number(f.get('B') ?? f.get('C') ?? 0);
  const invert = f.has('v');
  let any = false;
  let out = '';

  for (const t of targets) {
    const lines = splitLines(t.text);
    const prefix = withName ? t.name : '';
    let count = 0;
    let lastPrinted = -1;
    let afterLeft = 0;
    const emit = (i: number, sep: ':' | '-') => {
      if (lastPrinted >= 0 && i > lastPrinted + 1 && (after || before)) out += '--\n';
      out += (prefix ? prefix + sep : '') + (f.has('n') ? `${i + 1}${sep}` : '') + lines[i] + '\n';
      lastPrinted = i;
    };
    for (let i = 0; i < lines.length; i++) {
      if (count >= max) {
        if (afterLeft > 0 && i > lastPrinted) {
          emit(i, '-');
          afterLeft--;
          continue;
        }
        break;
      }
      const line = lines[i]!;
      const hit = re.test(line) !== invert;
      if (!hit) {
        if (afterLeft > 0 && !f.has('c') && !f.has('l') && !f.has('L') && !f.has('q') && !f.has('o')) {
          emit(i, '-');
          afterLeft--;
        }
        continue;
      }
      count++;
      any = true;
      if (f.has('q')) return 0;
      if (f.has('c') || f.has('l') || f.has('L')) continue;
      if (f.has('o')) {
        if (invert) continue;
        const g = new RegExp(re.source, re.flags + 'g');
        for (const m of line.matchAll(g)) {
          if (m[0] === '') continue;
          out += (prefix ? prefix + ':' : '') + (f.has('n') ? `${i + 1}:` : '') + m[0] + '\n';
        }
        continue;
      }
      for (let b = Math.max(lastPrinted + 1, i - before); b < i; b++) emit(b, '-');
      emit(i, ':');
      afterLeft = after;
    }
    if (f.has('c')) out += (prefix ? prefix + ':' : '') + count + '\n';
    else if (f.has('l') && count) out += t.name + '\n';
    else if (f.has('L') && !count) out += t.name + '\n';
  }
  ctx.io.out.write(out);
  if (f.has('L')) return error ? 2 : out ? 0 : 1;
  return error ? 2 : any ? 0 : 1;
};

// ---------------------------------------------------------------- wc

export const wc: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'lwcmL', long: { lines: 'l', words: 'w', bytes: 'c', chars: 'm', 'max-line-length': 'L' } });
  if (!p) return 1;
  const data = inputs(ctx, p.rest);
  const order = ['l', 'w', 'm', 'c', 'L'] as const;
  let sel = order.filter((k) => p.flags.has(k));
  if (!sel.length) sel = ['l', 'w', 'c'];
  type Counts = Record<(typeof order)[number], number>;
  const count = (text: string): Counts => ({
    l: (text.match(/\n/g) ?? []).length,
    w: (text.match(/[^ \t\n\r\v\f]+/g) ?? []).length,
    m: [...text].length,
    c: byteLength(text),
    L: Math.max(0, ...text.split('\n').map((l) => [...l].length)),
  });
  const rows = data.items.map((it) => ({ name: it.name === '-' && !p.rest.length ? '' : it.name, c: count(it.text) }));
  const total: Counts = { l: 0, w: 0, m: 0, c: 0, L: 0 };
  for (const r of rows) for (const k of order) total[k] = k === 'L' ? Math.max(total.L, r.c.L) : total[k] + r.c[k];
  const fromStdin = data.items.some((it) => it.name === '-');
  let width: number;
  if (sel.length === 1 && rows.length === 1) width = 1;
  else if (fromStdin) width = 7;
  else width = String(total.c).length;
  const line = (c: Counts, name: string) => sel.map((k) => String(c[k]).padStart(width)).join(' ') + (name ? ' ' + name : '') + '\n';
  let out = rows.map((r) => line(r.c, r.name)).join('');
  if (rows.length > 1) out += line(total, 'total');
  ctx.io.out.write(out);
  return data.failed ? 1 : 0;
};

// ---------------------------------------------------------------- sort

interface SortKey {
  sf: number;
  sc: number;
  ef: number;
  ec: number;
  opts: string;
}

function parseKey(spec: string): SortKey | null {
  const m = /^(\d+)(?:\.(\d+))?([bdfgnrhMV]*)(?:,(\d+)(?:\.(\d+))?([bdfgnrhMV]*))?$/.exec(spec);
  if (!m || Number(m[1]) < 1) return null;
  return {
    sf: Number(m[1]),
    sc: Number(m[2] ?? 1),
    ef: m[4] ? Number(m[4]) : Infinity,
    ec: m[5] ? Number(m[5]) : 0,
    opts: (m[3] ?? '') + (m[6] ?? ''),
  };
}

/** Feldgrenzen [start, end) – ohne -t gehören führende Leerzeichen zum Feld (wie GNU sort). */
function fieldBounds(line: string, sep: string | undefined): [number, number][] {
  const out: [number, number][] = [];
  if (sep !== undefined) {
    let start = 0;
    for (;;) {
      const i = line.indexOf(sep, start);
      if (i < 0) {
        out.push([start, line.length]);
        return out;
      }
      out.push([start, i]);
      start = i + sep.length;
    }
  }
  let i = 0;
  while (i < line.length) {
    const start = i;
    while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
    while (i < line.length && line[i] !== ' ' && line[i] !== '\t') i++;
    out.push([start, i]);
  }
  if (!out.length) out.push([0, 0]);
  return out;
}

function numPrefix(s: string): number {
  const m = /^[ \t]*(-?)(\d*)(?:\.(\d*))?/.exec(s);
  if (!m || (!m[2] && !m[3])) return 0;
  return Number(`${m[1]}${m[2] || '0'}.${m[3] || '0'}`);
}

function humanNum(s: string): number {
  const m = /^[ \t]*(-?\d*\.?\d+)\s*([KMGTPE])?/i.exec(s);
  if (!m) return 0;
  const pow = m[2] ? 'KMGTPE'.indexOf(m[2].toUpperCase()) + 1 : 0;
  return Number(m[1]) * 1024 ** pow;
}

export const sort: Command = (ctx) => {
  const p = parseArgs(ctx, {
    bool: 'bdfghnrsuMVc',
    value: 'kto',
    long: {
      'numeric-sort': 'n', reverse: 'r', unique: 'u', 'ignore-case': 'f', key: 'k', 'field-separator': 't',
      output: 'o', stable: 's', 'human-numeric-sort': 'h', 'ignore-leading-blanks': 'b', check: 'c', 'version-sort': 'V',
    },
  });
  if (!p) return 2;
  const g = p.flags;
  const globalOpts = 'bdfghnrMV'.split('').filter((c) => g.has(c)).join('');
  let sep: string | undefined;
  if (g.has('t')) {
    sep = String(g.get('t'));
    if (sep === '\\t') sep = '\t';
    if ([...sep].length !== 1) {
      fail(ctx, 'multi-character tab ‘' + sep + '’');
      return 2;
    }
  }
  const keys: SortKey[] = [];
  for (const spec of p.multi.get('k') ?? []) {
    const k = parseKey(spec);
    if (!k) {
      fail(ctx, `invalid number at field start: invalid count at start of ‘${spec}’`);
      return 2;
    }
    if (!k.opts) k.opts = globalOpts;
    keys.push(k);
  }
  if (!keys.length) keys.push({ sf: 1, sc: 1, ef: Infinity, ec: 0, opts: globalOpts });

  const extract = (line: string, k: SortKey): string => {
    const fb = fieldBounds(line, sep);
    const sfb = fb[k.sf - 1];
    if (!sfb) return '';
    let startPos = sfb[0];
    if (k.opts.includes('b') && sep === undefined) while (line[startPos] === ' ' || line[startPos] === '\t') startPos++;
    startPos = Math.min(sfb[1], startPos + k.sc - 1);
    let endPos = line.length;
    if (k.ef !== Infinity) {
      const efb = fb[k.ef - 1];
      if (efb) endPos = k.ec ? Math.min(efb[1], efb[0] + k.ec) : efb[1];
    }
    return endPos > startPos ? line.slice(startPos, endPos) : '';
  };

  const cmpKey = (a: string, b: string, k: SortKey): number => {
    let x = extract(a, k);
    let y = extract(b, k);
    const o = k.opts;
    let c: number;
    if (o.includes('n')) c = Math.sign(numPrefix(x) - numPrefix(y));
    else if (o.includes('g')) c = Math.sign((parseFloat(x) || 0) - (parseFloat(y) || 0));
    else if (o.includes('h')) c = Math.sign(humanNum(x) - humanNum(y));
    else if (o.includes('V')) c = x.localeCompare(y, undefined, { numeric: true });
    else {
      if (o.includes('b')) {
        x = x.replace(/^[ \t]+/, '');
        y = y.replace(/^[ \t]+/, '');
      }
      if (o.includes('d')) {
        x = x.replace(/[^A-Za-z0-9 \t]/g, '');
        y = y.replace(/[^A-Za-z0-9 \t]/g, '');
      }
      if (o.includes('f')) {
        x = x.toUpperCase();
        y = y.toUpperCase();
      }
      c = cmpC(x, y);
    }
    return o.includes('r') ? -c : c;
  };
  const cmpKeys = (a: string, b: string) => {
    for (const k of keys) {
      const c = cmpKey(a, b, k);
      if (c) return c;
    }
    return 0;
  };
  const cmp = (a: string, b: string) => {
    const c = cmpKeys(a, b);
    if (c || g.has('s') || g.has('u')) return c;
    const last = cmpC(a, b);
    return g.has('r') ? -last : last;
  };

  const data = inputs(ctx, p.rest);
  if (data.failed && !data.items.length) return 2;
  const lines = data.items.flatMap((it) => splitLines(it.text));

  if (g.has('c')) {
    for (let i = 1; i < lines.length; i++) {
      const c = cmp(lines[i - 1]!, lines[i]!);
      if (c > 0 || (g.has('u') && c === 0)) {
        ctx.io.err.write(`sort: ${p.rest[0] ?? '-'}:${i + 1}: disorder: ${lines[i]}\n`);
        return 1;
      }
    }
    return 0;
  }

  let sorted = [...lines].sort(cmp);
  if (g.has('u')) sorted = sorted.filter((l, i) => i === 0 || cmpKeys(sorted[i - 1]!, l) !== 0);
  const text = joinLines(sorted);
  if (g.has('o')) {
    try {
      ctx.fs.write(ctx.abs(String(g.get('o'))), text);
    } catch (e) {
      fail(ctx, `open failed: ${String(g.get('o'))}: ${(e as Error).message}`);
      return 2;
    }
  } else ctx.io.out.write(text);
  return data.failed ? 2 : 0;
};

// ---------------------------------------------------------------- uniq

export const uniq: Command = (ctx) => {
  const p = parseArgs(ctx, {
    bool: 'cdDui',
    value: 'fsw',
    long: { count: 'c', repeated: 'd', unique: 'u', 'ignore-case': 'i', 'skip-fields': 'f', 'skip-chars': 's', 'check-chars': 'w', 'all-repeated': 'D' },
  });
  if (!p) return 1;
  const f = p.flags;
  if (p.rest.length > 2) {
    usage(ctx, `extra operand ‘${p.rest[2]}’`);
    return 1;
  }
  const data = inputs(ctx, p.rest.slice(0, 1));
  if (data.failed) return 1;
  const skipF = Number(f.get('f') ?? 0);
  const skipS = Number(f.get('s') ?? 0);
  const width = f.has('w') ? Number(f.get('w')) : Infinity;
  const keyOf = (line: string) => {
    let s = line;
    for (let i = 0; i < skipF; i++) s = s.replace(/^[ \t]*[^ \t]*/, '');
    s = s.slice(skipS);
    if (width !== Infinity) s = s.slice(0, width);
    return f.has('i') ? s.toLowerCase() : s;
  };
  const groups: { lines: string[]; key: string }[] = [];
  for (const line of splitLines(data.items[0]?.text ?? '')) {
    const k = keyOf(line);
    const last = groups[groups.length - 1];
    if (last && last.key === k) last.lines.push(line);
    else groups.push({ lines: [line], key: k });
  }
  const out: string[] = [];
  for (const gr of groups) {
    const n = gr.lines.length;
    if (f.has('d') && n < 2) continue;
    if (f.has('D')) {
      if (n > 1) out.push(...gr.lines);
      continue;
    }
    if (f.has('u') && n > 1) continue;
    out.push((f.has('c') ? String(n).padStart(7) + ' ' : '') + gr.lines[0]);
  }
  const text = joinLines(out);
  if (p.rest[1]) ctx.fs.write(ctx.abs(p.rest[1]), text);
  else ctx.io.out.write(text);
  return 0;
};

// ---------------------------------------------------------------- head / tail

export const headTail: Command = (ctx) => {
  const isHead = ctx.name === 'head';
  const args = ctx.args.map((a, i) => (/^-\d+$/.test(a) && !['-n', '-c', '--lines', '--bytes'].includes(ctx.args[i - 1] ?? '') ? '-n' + a.slice(1) : a));
  const p = parseArgs({ ...ctx, args }, { bool: 'qvf', value: 'nc', long: { lines: 'n', bytes: 'c', quiet: 'q', silent: 'q', verbose: 'v' } });
  if (!p) return 1;
  const raw = String(p.flags.get('n') ?? p.flags.get('c') ?? '10');
  const m = /^([+-]?)(\d+)$/.exec(raw);
  if (!m) {
    fail(ctx, `invalid number of ${p.flags.has('c') ? 'bytes' : 'lines'}: ‘${raw}’`);
    return 1;
  }
  const n = Number(m[2]);
  const bytes = p.flags.has('c');
  const data = inputs(ctx, p.rest);
  const many = (p.rest.length > 1 && !p.flags.has('q')) || p.flags.has('v');
  let out = '';
  data.items.forEach((it, idx) => {
    if (many) out += (idx ? '\n' : '') + `==> ${it.name === '-' ? 'standard input' : it.name} <==\n`;
    const units = bytes ? [...it.text] : chunks(it.text);
    let sel: string[];
    if (isHead) sel = m[1] === '-' ? units.slice(0, Math.max(0, units.length - n)) : units.slice(0, n);
    else sel = m[1] === '+' ? units.slice(Math.max(0, n - 1)) : n === 0 ? [] : units.slice(-n);
    out += sel.join('');
  });
  ctx.io.out.write(out);
  return data.failed ? 1 : 0;
};

// ---------------------------------------------------------------- cut

function parseList(spec: string): ((i: number) => boolean) | null {
  const ranges: [number, number][] = [];
  for (const part of spec.split(',')) {
    const m = /^(\d*)(-?)(\d*)$/.exec(part);
    if (!m || (!m[1] && !m[3]) || (m[1] && Number(m[1]) < 1)) return null;
    const a = m[1] ? Number(m[1]) : 1;
    const b = m[2] ? (m[3] ? Number(m[3]) : Infinity) : a;
    if (b < a) return null;
    ranges.push([a, b]);
  }
  return (i) => ranges.some(([a, b]) => i >= a && i <= b);
}

export const cut: Command = (ctx) => {
  const args = ctx.args.flatMap((a) => (a.startsWith('--output-delimiter=') ? ['-O', a.slice(19)] : a === '--complement' ? ['-N'] : [a]));
  const p = parseArgs({ ...ctx, args }, { bool: 'snN', value: 'dfcbO', long: { delimiter: 'd', fields: 'f', characters: 'c', bytes: 'b', 'only-delimited': 's' } });
  if (!p) return 1;
  const f = p.flags;
  const modes = ['f', 'c', 'b'].filter((k) => f.has(k));
  if (modes.length === 0) {
    usage(ctx, 'you must specify a list of bytes, characters, or fields');
    return 1;
  }
  if (modes.length > 1) {
    usage(ctx, 'only one type of list may be specified');
    return 1;
  }
  const mode = modes[0]!;
  const sel0 = parseList(String(f.get(mode)));
  if (!sel0) {
    usage(ctx, mode === 'f' ? 'invalid field range' : 'invalid byte or character range');
    return 1;
  }
  const sel = f.has('N') ? (i: number) => !sel0(i) : sel0;
  const delim = f.has('d') ? String(f.get('d')) : '\t';
  if (f.has('d') && [...delim].length !== 1) {
    usage(ctx, 'the delimiter must be a single character');
    return 1;
  }
  if (f.has('d') && mode !== 'f') {
    usage(ctx, 'an input delimiter may be specified only when operating on fields');
    return 1;
  }
  const outDelim = f.has('O') ? String(f.get('O')) : mode === 'f' ? delim : '';
  const data = inputs(ctx, p.rest);
  const out: string[] = [];
  for (const it of data.items) {
    for (const line of splitLines(it.text)) {
      if (mode === 'f') {
        if (!line.includes(delim)) {
          if (!f.has('s')) out.push(line);
          continue;
        }
        out.push(line.split(delim).filter((_, i) => sel(i + 1)).join(outDelim));
      } else {
        out.push([...line].filter((_, i) => sel(i + 1)).join(outDelim));
      }
    }
  }
  ctx.io.out.write(joinLines(out));
  return data.failed ? 1 : 0;
};

// ---------------------------------------------------------------- tr

const CLASSES: Record<string, string> = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digit: '0123456789',
  space: ' \t\n\v\f\r',
  blank: ' \t',
  punct: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
};
CLASSES.alpha = CLASSES.upper! + CLASSES.lower!;
CLASSES.alnum = CLASSES.alpha + CLASSES.digit!;
CLASSES.xdigit = '0123456789ABCDEFabcdef';

function trSet(spec: string): string[] | string {
  const out: string[] = [];
  const unesc = (s: string, i: number): [string, number] => {
    if (s[i] !== '\\' || i + 1 >= s.length) return [s[i]!, i + 1];
    const n = s[i + 1]!;
    const oct = /^[0-7]{1,3}/.exec(s.slice(i + 1));
    if (oct) return [String.fromCharCode(parseInt(oct[0], 8)), i + 1 + oct[0].length];
    const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', f: '\f', v: '\v', a: '\x07', b: '\b', '\\': '\\' };
    return [map[n] ?? n, i + 2];
  };
  let i = 0;
  while (i < spec.length) {
    const cls = /^\[:(\w+):\]/.exec(spec.slice(i));
    if (cls) {
      const c = CLASSES[cls[1]!];
      if (!c) return `invalid character class ‘${cls[1]}’`;
      out.push(...c);
      i += cls[0].length;
      continue;
    }
    const rep = /^\[(.)\*(\d*)\]/.exec(spec.slice(i));
    if (rep) {
      out.push(...Array(Number(rep[2] || 0) || 0).fill(rep[1]));
      if (!rep[2]) out.push(`\u0000REP${rep[1]}`);
      i += rep[0].length;
      continue;
    }
    const [c, j] = unesc(spec, i);
    if (spec[j] === '-' && j + 1 < spec.length) {
      const [d, k] = unesc(spec, j + 1);
      if (d.charCodeAt(0) < c.charCodeAt(0)) return `range-endpoints of ‘${c}-${d}’ are in reverse collating sequence order`;
      for (let x = c.charCodeAt(0); x <= d.charCodeAt(0); x++) out.push(String.fromCharCode(x));
      i = k;
      continue;
    }
    out.push(c);
    i = j;
  }
  return out;
}

export const tr: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'cCdst', long: { complement: 'c', delete: 'd', 'squeeze-repeats': 's', 'truncate-set1': 't' } });
  if (!p) return 1;
  const f = p.flags;
  const comp = f.has('c') || f.has('C');
  const del = f.has('d');
  const squeeze = f.has('s');
  const need = del && squeeze ? 2 : del || (squeeze && p.rest.length < 2) ? 1 : 2;
  if (p.rest.length < need) {
    usage(ctx, p.rest.length ? `missing operand after ‘${p.rest[p.rest.length - 1]}’` : 'missing operand');
    return 1;
  }
  if (p.rest.length > need) {
    usage(ctx, `extra operand ‘${p.rest[need]}’`);
    return 1;
  }
  const s1r = trSet(p.rest[0]!);
  const s2r = p.rest[1] !== undefined ? trSet(p.rest[1]) : [];
  if (typeof s1r === 'string' || typeof s2r === 'string') {
    fail(ctx, (typeof s1r === 'string' ? s1r : s2r) as string);
    return 1;
  }
  const s1 = s1r.filter((c) => !c.startsWith('\u0000REP'));
  // [c*] in set2 füllt bis zur Länge von set1
  let s2: string[] = [];
  for (const c of s2r) {
    if (c.startsWith('\u0000REP')) {
      const fill = c.slice(4);
      const rest = s2r.filter((x) => !x.startsWith('\u0000REP')).length;
      s2.push(...Array(Math.max(0, s1.length - rest)).fill(fill));
    } else s2.push(c);
  }
  if (f.has('t')) s1.length = Math.min(s1.length, s2.length);
  const in1 = new Set(s1);
  const inSet1 = (c: string) => (comp ? !in1.has(c) : in1.has(c));
  const map = new Map<string, string>();
  if (!del && !comp && p.rest.length === 2) {
    if (!s2.length && s1.length) {
      fail(ctx, 'when not truncating set1, string2 must be non-empty');
      return 1;
    }
    s1.forEach((c, i) => map.set(c, s2[Math.min(i, s2.length - 1)]!));
  }
  const squeezeSet = new Set(del ? s2 : p.rest.length === 2 ? s2 : s1);
  const squeezeTest = (c: string) => (!del && p.rest.length === 1 && comp ? !in1.has(c) : squeezeSet.has(c));
  let out = '';
  let prev = '';
  for (const c of ctx.io.in.readAll()) {
    let o: string;
    if (del) {
      if (inSet1(c)) continue;
      o = c;
    } else if (p.rest.length === 2) {
      o = comp ? (in1.has(c) ? c : s2[s2.length - 1] ?? c) : map.get(c) ?? c;
    } else o = c;
    if (squeeze && o === prev && squeezeTest(o)) continue;
    out += o;
    prev = o;
  }
  ctx.io.out.write(out);
  return 0;
};

// ---------------------------------------------------------------- nl, paste, rev, xargs

export const nl: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: '', value: 'bwsv' });
  if (!p) return 1;
  const all = p.flags.get('b') === 'a';
  const width = Number(p.flags.get('w') ?? 6);
  const sep = p.flags.has('s') ? String(p.flags.get('s')) : '\t';
  let n = Number(p.flags.get('v') ?? 1);
  const data = inputs(ctx, p.rest);
  let out = '';
  for (const line of data.items.flatMap((it) => splitLines(it.text))) {
    if (!all && line === '') out += ' '.repeat(width) + ' '.repeat(sep.length) + '\n';
    else out += String(n++).padStart(width) + sep + line + '\n';
  }
  ctx.io.out.write(out.replace(/ +\n/g, '\n'));
  return data.failed ? 1 : 0;
};

export const paste: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 's', value: 'd' });
  if (!p) return 1;
  const delims = [...String(p.flags.get('d') ?? '\t').replace(/\\t/g, '\t').replace(/\\n/g, '\n')];
  const data = inputs(ctx, p.rest.length ? p.rest : ['-']);
  const cols = data.items.map((it) => splitLines(it.text));
  const joinD = (parts: string[]) => parts.reduce((acc, s, i) => (i === 0 ? s : acc + delims[(i - 1) % delims.length] + s), '');
  let out = '';
  if (p.flags.has('s')) for (const c of cols) out += joinD(c) + '\n';
  else {
    const rows = Math.max(0, ...cols.map((c) => c.length));
    for (let r = 0; r < rows; r++) out += joinD(cols.map((c) => c[r] ?? '')) + '\n';
  }
  ctx.io.out.write(out);
  return data.failed ? 1 : 0;
};

export const rev: Command = (ctx) => {
  const data = inputs(ctx, ctx.args);
  ctx.io.out.write(data.items.map((it) => chunks(it.text).map((l) => [...l.replace(/\n$/, '')].reverse().join('') + (l.endsWith('\n') ? '\n' : '')).join('')).join(''));
  return data.failed ? 1 : 0;
};

export const xargs: Command = (ctx: CmdCtx) => {
  const p = parseArgs({ ...ctx, args: splitXargsOpts(ctx.args) }, { bool: 'trx0', value: 'nIdL' });
  if (!p) return 1;
  const input = ctx.io.in.readAll();
  let items: string[];
  if (p.flags.has('0')) items = input.split('\0').filter((s) => s !== '');
  else if (p.flags.has('d')) items = input.split(String(p.flags.get('d')).replace('\\n', '\n')).filter((s) => s !== '');
  else if (p.flags.has('I') || p.flags.has('L')) items = splitLines(input).filter((s) => s.trim() !== '');
  else items = [...input.matchAll(/"([^"]*)"|'([^']*)'|((?:\\.|[^\s"'\\])+)/g)].map((m) => m[1] ?? m[2] ?? m[3]!.replace(/\\(.)/g, '$1'));
  const cmd = p.rest.length ? p.rest : ['echo'];
  if (!items.length && p.flags.has('r')) return 0;
  const per = p.flags.has('n') ? Math.max(1, Number(p.flags.get('n'))) : p.flags.has('L') ? Math.max(1, Number(p.flags.get('L'))) : Infinity;
  const batches: string[][] = [];
  if (p.flags.has('I')) items.forEach((it) => batches.push([it]));
  else if (per === Infinity) batches.push(items);
  else for (let i = 0; i < items.length; i += per) batches.push(items.slice(i, i + per));
  if (!batches.length) batches.push([]);
  let status = 0;
  for (const b of batches) {
    ctx.tick();
    const argv = p.flags.has('I') ? cmd.map((a) => a.split(String(p.flags.get('I'))).join(b[0]!)) : [...cmd, ...b];
    if (p.flags.has('t')) ctx.io.err.write(argv.join(' ') + '\n');
    const st = ctx.run(argv, { ...ctx.io, in: emptyInput(ctx) });
    if (st === 127) return 127;
    if (st) status = 123;
  }
  return status;
};

function splitXargsOpts(args: string[]): string[] {
  // Optionen nur bis zum ersten Nicht-Options-Argument (danach gehört alles zum Befehl)
  const out: string[] = [];
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i]!;
    if (!a.startsWith('-') || a === '-') break;
    out.push(a);
    if (/^-[nIdL]$/.test(a) && i + 1 < args.length) out.push(args[++i]!);
  }
  return [...out, '--', ...args.slice(i)];
}

function emptyInput(ctx: CmdCtx) {
  const In = ctx.io.in.constructor as new (s: string) => typeof ctx.io.in;
  return new In('');
}
