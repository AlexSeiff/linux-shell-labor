import * as files from './files';
import { grep, wc, sort, uniq, headTail, cut, tr, sed, awk } from './text';
import type { Command } from './types';
import { fail, parseArgs } from './util';
import { pathBasename, pathDirname } from '../fs';
import { HOSTNAME, USER } from '../api';

const tee: Command = ctx => {
  const p = parseArgs(ctx, { bool: 'ai' }); if (!p) return 1;
  const text = ctx.io.in.readAll(); let status = 0;
  for (const f of p.rest) {
    try { ctx.fs.write(ctx.abs(f), text, p.flags.has('a')); }
    catch (e) { fail(ctx, `${f}: ${(e as Error).message}`); status = 1; }
  }
  ctx.io.out.write(text); return status;
};
const seq: Command = ctx => {
  const p = parseArgs(ctx, { bool: '', value: 's' }); if (!p) return 1;
  const nums = p.rest.map(Number);
  const start = nums.length === 1 ? 1 : nums[0], step = nums.length === 3 ? nums[1] : 1, end = nums.at(-1)!;
  if (!nums.length || nums.some(n => !Number.isFinite(n)) || step === 0) { fail(ctx, 'invalid sequence'); return 1; }
  const values = [];
  for (let n = start; step > 0 ? n <= end : n >= end; n += step) { ctx.tick(); values.push(String(n)); }
  ctx.io.out.write(values.length ? values.join(String(p.flags.get('s') ?? '\n')) + '\n' : ''); return 0;
};
const date: Command = ctx => {
  const d = ctx.now, pad = (n: number) => String(n).padStart(2, '0');
  const v: Record<string, string> = { Y: String(d.getUTCFullYear()), m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()), H: pad(d.getUTCHours()), M: pad(d.getUTCMinutes()), S: pad(d.getUTCSeconds()), s: String(Math.floor(d.getTime() / 1000)), '%': '%' };
  v.F = `${v.Y}-${v.m}-${v.d}`; v.T = `${v.H}:${v.M}:${v.S}`;
  ctx.io.out.write((ctx.args[0]?.startsWith('+') ? ctx.args[0].slice(1).replace(/%(.)/g, (m, k: string) => v[k] ?? m) : d.toUTCString()) + '\n'); return 0;
};
const output = (get: (ctx: Parameters<Command>[0]) => string): Command => ctx => { ctx.io.out.write(get(ctx) + '\n'); return 0; };
export const COMMANDS: Record<string, Command> = {
  ls: files.ls, cat: files.cat, mkdir: files.mkdir, touch: files.touch, rm: files.rm, rmdir: files.rmdir,
  cp: files.cp, mv: files.mv, chmod: files.chmod, find: files.find,
  grep, wc, sort, uniq, head: headTail, tail: headTail, cut, tr, sed, awk, tee, seq, date,
  sleep: () => 0,
  basename: output(c => { const name = pathBasename(c.args[0] ?? ''); return c.args[1] && name.endsWith(c.args[1]) ? name.slice(0, -c.args[1].length) : name; }),
  dirname: output(c => pathDirname(c.args[0] ?? '')),
  whoami: output(() => USER), hostname: output(() => HOSTNAME),
  uname: output(c => c.args.includes('-r') ? '6.8.0' : c.args.includes('-a') ? `Linux ${HOSTNAME} 6.8.0 x86_64 GNU/Linux` : 'Linux'),
  id: output(() => `uid=1000(${USER}) gid=1000(${USER}) groups=1000(${USER})`),
  printenv: c => { const names = c.args.length ? c.args : Object.keys(c.env); for (const n of names) if (c.env[n] !== undefined) c.io.out.write((c.args.length ? '' : n + '=') + c.env[n] + '\n'); return names.some(n => c.env[n] === undefined) ? 1 : 0; },
  env: c => {
    const vars: Record<string, string> = {}; let i = 0;
    while (c.args[i]?.includes('=')) { const [k, ...v] = c.args[i++].split('='); vars[k] = v.join('='); }
    if (c.args[i]) return c.run(c.args.slice(i), c.io, vars);
    for (const [k, v] of Object.entries({ ...c.env, ...vars })) c.io.out.write(`${k}=${v}\n`);
    return 0;
  },
  which: c => { let status = 0; for (const n of c.args) { const p = c.which(n); if (p) c.io.out.write(p + '\n'); else status = 1; } return status; },
  rev: c => { c.io.out.write(c.io.in.readAll().split('\n').map(l => [...l].reverse().join('')).join('\n')); return 0; },
  clear: c => { c.clear(); return 0; },
  man: output(() => 'Im Übungslabor gibt es keine man-Seiten. Benutze help oder den Spickzettel.'),
};
