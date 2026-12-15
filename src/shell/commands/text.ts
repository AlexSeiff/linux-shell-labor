import type { Command } from './types';
import { inputs, splitLines, joinLines, parseArgs, fail } from './util';
import { byteLength } from '../fs';
import { posixToJs } from '../pattern';

export const grep: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'ivcnqEFoxwlh', value: 'e' });
  if (!p) return 2;
  const f = p.flags;
  const pattern = String(f.get('e') ?? p.rest.shift() ?? '');
  let re: RegExp;
  try {
    let source = f.has('F') ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : posixToJs(pattern, f.has('E'));
    if (f.has('x')) source = `^(?:${source})$`;
    if (f.has('w')) source = `\\b(?:${source})\\b`;
    re = new RegExp(source, f.has('i') ? 'i' : '');
  } catch { fail(ctx, 'Invalid regular expression'); return 2; }
  const data = inputs(ctx, p.rest);
  let found = false;
  for (const item of data.items) {
    let count = 0;
    const prefix = data.items.length > 1 && !f.has('h') ? item.name + ':' : '';
    splitLines(item.text).forEach((line, i) => {
      const match = re.test(line);
      if (f.has('v') ? match : !match) return;
      count++; found = true;
      if (f.has('q') || f.has('c') || f.has('l')) return;
      const head = prefix + (f.has('n') ? `${i + 1}:` : '');
      if (f.has('o')) {
        for (const m of line.matchAll(new RegExp(re.source, re.flags + 'g'))) if (m[0]) ctx.io.out.write(head + m[0] + '\n');
      } else ctx.io.out.write(head + line + '\n');
    });
    if (!f.has('q')) {
      if (f.has('c')) ctx.io.out.write(prefix + count + '\n');
      else if (f.has('l') && count) ctx.io.out.write(item.name + '\n');
    }
  }
  return data.failed ? 2 : found ? 0 : 1;
};

export const wc: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'lwcm' }); if (!p) return 1;
  const data = inputs(ctx, p.rest);
  const flags = ['l', 'w', 'c', 'm'].filter(k => p.flags.has(k));
  const selected = flags.length ? flags : ['l', 'w', 'c'];
  const values = data.items.map(item => ({
    item, l: (item.text.match(/\n/g) ?? []).length,
    w: (item.text.match(/\S+/g) ?? []).length, c: byteLength(item.text), m: [...item.text].length,
  }));
  const width = selected.length === 1 ? 0 : Math.max(1, ...values.flatMap(v => selected.map(k => String(v[k as 'l']).length)));
  for (const v of values) ctx.io.out.write(selected.map(k => String(v[k as 'l']).padStart(width)).join(' ') + (v.item.name === '-' ? '' : ' ' + v.item.name) + '\n');
  if (values.length > 1) ctx.io.out.write(selected.map(k => String(values.reduce((sum, v) => sum + v[k as 'l'], 0)).padStart(width)).join(' ') + ' total\n');
  return data.failed ? 1 : 0;
};

export const sort: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'nru f'.replace(/ /g, ''), value: 'kt' }); if (!p) return 1;
  const data = inputs(ctx, p.rest);
  let rows = data.items.flatMap(x => splitLines(x.text));
  const keySpec = String(p.flags.get('k') ?? '1');
  const key = Math.max(0, parseInt(keySpec) - 1);
  const numeric = p.flags.has('n') || keySpec.includes('n');
  const reverse = p.flags.has('r') || keySpec.includes('r');
  const value = (s: string) => {
    let v = p.flags.has('k') ? (p.flags.has('t') ? s.split(String(p.flags.get('t'))) : s.trim().split(/\s+/)).slice(key).join(' ') : s;
    if (p.flags.has('f')) v = v.toLowerCase();
    return v;
  };
  rows.sort((a, b) => {
    const x = value(a), y = value(b);
    const c = numeric ? (parseFloat(x) || 0) - (parseFloat(y) || 0) : x < y ? -1 : x > y ? 1 : 0;
    return (reverse ? -1 : 1) * (c || (a < b ? -1 : a > b ? 1 : 0));
  });
  if (p.flags.has('u')) rows = rows.filter((s, i) => i === 0 || value(s) !== value(rows[i - 1]));
  ctx.io.out.write(joinLines(rows)); return data.failed ? 1 : 0;
};

export const uniq: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'cdui' }); if (!p) return 1;
  const data = inputs(ctx, p.rest.slice(0, 1));
  const rows = splitLines(data.items.map(x => x.text).join(''));
  const groups: { text: string; n: number }[] = [];
  for (const text of rows) {
    const last = groups.at(-1);
    if (last && (p.flags.has('i') ? last.text.toLowerCase() === text.toLowerCase() : last.text === text)) last.n++;
    else groups.push({ text, n: 1 });
  }
  const result = joinLines(groups.filter(g => (!p.flags.has('d') || g.n > 1) && (!p.flags.has('u') || g.n === 1)).map(g => (p.flags.has('c') ? String(g.n).padStart(7) + ' ' : '') + g.text));
  if (p.rest[1]) ctx.fs.write(ctx.abs(p.rest[1]), result); else ctx.io.out.write(result);
  return data.failed ? 1 : 0;
};

export const headTail: Command = ctx => {
  const args = ctx.args.map(a => /^-\d+$/.test(a) ? '-n' + a.slice(1) : a);
  const p = parseArgs({ ...ctx, args }, { bool: 'qv', value: 'nc' }); if (!p) return 1;
  const raw = String(p.flags.get('n') ?? p.flags.get('c') ?? '10'), n = Math.abs(Number(raw));
  if (!Number.isFinite(n)) { fail(ctx, 'invalid number of lines'); return 1; }
  const data = inputs(ctx, p.rest);
  for (const item of data.items) {
    const rows = p.flags.has('c') ? [...item.text] : item.text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    const result = ctx.name === 'head' ? rows.slice(0, raw.startsWith('-') ? -n : n) : raw.startsWith('+') ? rows.slice(n - 1) : rows.slice(Math.max(0, rows.length - n));
    ctx.io.out.write(result.join(''));
  }
  return data.failed ? 1 : 0;
};

export const cut: Command = ctx => {
  const p = parseArgs(ctx, { bool: 's', value: 'dfcb' }); if (!p) return 1;
  const fields = p.flags.has('f'), delimiter = String(p.flags.get('d') ?? '\t');
  const ranges = String(p.flags.get('f') ?? p.flags.get('c') ?? p.flags.get('b') ?? '').split(',');
  if (!ranges[0]) { fail(ctx, 'you must specify a list of bytes, characters, or fields'); return 1; }
  const selected = (i: number) => ranges.some(r => {
    const m = /^(\d*)-(\d*)$/.exec(r);
    return m ? i >= Number(m[1] || 1) && i <= Number(m[2] || Infinity) : i === Number(r);
  });
  const data = inputs(ctx, p.rest);
  for (const item of data.items) {
    const out = splitLines(item.text).flatMap(line => {
      if (fields && !line.includes(delimiter)) return p.flags.has('s') ? [] : [line];
      return [(fields ? line.split(delimiter) : [...line]).filter((_, i) => selected(i + 1)).join(fields ? delimiter : '')];
    });
    ctx.io.out.write(joinLines(out));
  }
  return data.failed ? 1 : 0;
};

function charSet(s: string): string {
  const classes: Record<string, string> = { upper: 'A-Z', lower: 'a-z', digit: '0-9', alpha: 'a-zA-Z', alnum: 'a-zA-Z0-9', space: ' \t\n\r\v\f' };
  return s.replace(/\[:(\w+):\]/g, (_, c: string) => classes[c] ?? '').replace(/\\([ntr\\])/g, (_, c: string) => ({ n: '\n', t: '\t', r: '\r', '\\': '\\' })[c]!).replace(/(.)-(.)/g, (_, a: string, b: string) => {
    const n = b.charCodeAt(0) - a.charCodeAt(0) + 1;
    return n > 0 && n < 1000 ? Array.from({ length: n }, (_x, i) => String.fromCharCode(a.charCodeAt(0) + i)).join('') : `${a}-${b}`;
  });
}
export const tr: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'dscC' }); if (!p) return 1;
  const a = charSet(p.rest[0] ?? ''), b = charSet(p.rest[1] ?? '');
  if (!a || (!p.flags.has('d') && !p.flags.has('s') && !b)) { fail(ctx, 'missing operand'); return 1; }
  let output = '';
  for (const c of ctx.io.in.readAll()) {
    const i = a.indexOf(c), inSet = p.flags.has('c') || p.flags.has('C') ? i < 0 : i >= 0;
    if (p.flags.has('d') && inSet) continue;
    const mapped = !p.flags.has('d') && b && inSet ? b[Math.min(Math.max(0, i), b.length - 1)] : c;
    if (p.flags.has('s') && (b || a).includes(mapped) && output.endsWith(mapped)) continue;
    output += mapped;
  }
  ctx.io.out.write(output); return 0;
};

export const sed: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'nEi', value: 'e' }); if (!p) return 1;
  const script = String(p.flags.get('e') ?? p.rest.shift() ?? '');
  const commands = p.multi.get('e') ?? [script];
  const data = inputs(ctx, p.rest);
  for (const item of data.items) {
    const rows = splitLines(item.text), output: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      let line = rows[i], deleted = false;
      for (const cmd of commands) {
        if (cmd.startsWith('s') && cmd.length > 2) {
          const d = cmd[1], parts = cmd.slice(2).split(d);
          if (parts.length < 3) { fail(ctx, 'unterminated substitution'); return 1; }
          try {
            const re = new RegExp(posixToJs(parts[0], p.flags.has('E')), (parts[2].includes('g') ? 'g' : '') + (parts[2].includes('i') ? 'i' : ''));
            line = line.replace(re, parts[1].replace(/&/g, '$&').replace(/\\(\d)/g, '$$$1'));
            if (parts[2].includes('p')) output.push(line);
          } catch { fail(ctx, 'invalid regular expression'); return 1; }
        } else {
          const m = /^(\d+|\$|\/.*\/)?([pd])$/.exec(cmd.trim());
          if (!m) { fail(ctx, 'unsupported sed expression'); return 2; }
          const matches = !m[1] || m[1] === String(i + 1) || m[1] === '$' && i === rows.length - 1 || m[1].startsWith('/') && new RegExp(m[1].slice(1, -1)).test(line);
          if (matches && m[2] === 'd') { deleted = true; break; }
          if (matches && m[2] === 'p') output.push(line);
        }
      }
      if (!deleted && !p.flags.has('n')) output.push(line);
    }
    const result = joinLines(output);
    if (p.flags.has('i') && item.name !== '-') ctx.fs.write(ctx.abs(item.name), result);
    else ctx.io.out.write(result);
  }
  return data.failed ? 1 : 0;
};

/** Deliberately small awk subset: fields, print, filters and numeric sums. */
export const awk: Command = ctx => {
  const p = parseArgs(ctx, { bool: '', value: 'F' }); if (!p) return 1;
  const program = p.rest.shift() ?? '';
  const blocks = [...program.matchAll(/(BEGIN|END|\/[^/]*\/)?\s*\{([^}]*)\}/g)];
  if (!blocks.length) { fail(ctx, 'unsupported awk program'); return 2; }
  const vars: Record<string, number> = {};
  const data = inputs(ctx, p.rest);
  let nr = 0, fields: string[] = [], line = '';
  const value = (raw: string): string => {
    const v = raw.trim();
    if (v === '$0') return line;
    if (v === 'NF') return String(fields.length);
    if (v === 'NR') return String(nr);
    if (/^\$\d+$/.test(v)) return fields[Number(v.slice(1)) - 1] ?? '';
    if (v === '$NF') return fields.at(-1) ?? '';
    if (/^".*"$/.test(v)) return v.slice(1, -1);
    return String(vars[v] ?? (Number(v) || 0));
  };
  const execute = (body: string) => {
    for (const statement of body.split(';').map(s => s.trim()).filter(Boolean)) {
      if (/^print(?:\s|$)/.test(statement)) {
        const expr = statement.replace(/^print\s*/, '');
        ctx.io.out.write((expr ? expr.split(',').map(value).join(' ') : line) + '\n');
      } else {
        const m = /^(\w+)\s*\+=\s*(.*)$/.exec(statement);
        if (!m) throw new Error('unsupported awk statement');
        vars[m[1]] = (vars[m[1]] ?? 0) + (Number(value(m[2])) || 0);
      }
    }
  };
  try {
    for (const b of blocks) if (b[1] === 'BEGIN') execute(b[2]);
    for (line of data.items.flatMap(x => splitLines(x.text))) {
      nr++; fields = p.flags.has('F') ? line.split(new RegExp(String(p.flags.get('F')))) : line.trim().split(/\s+/);
      for (const b of blocks) if (!b[1] || b[1].startsWith('/') && new RegExp(b[1].slice(1, -1)).test(line)) execute(b[2]);
    }
    for (const b of blocks) if (b[1] === 'END') execute(b[2]);
  } catch { fail(ctx, 'unsupported awk expression'); return 2; }
  return data.failed ? 1 : 0;
};
