import * as files from './files';
import { awk } from './awk';
import { sed } from './sed';
import { cut, grep, headTail, nl, paste, rev, sort, tr, uniq, wc, xargs } from './text';
import type { CmdCtx, Command } from './types';
import { fail, parseArgs, usage } from './util';
import { pathBasename, pathDirname } from '../fs';
import { HOSTNAME, USER } from '../api';

const tee: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'ai', long: { append: 'a' } });
  if (!p) return 1;
  const text = ctx.io.in.readAll();
  let status = 0;
  for (const f of p.rest) {
    try {
      ctx.fs.write(ctx.abs(f), text, p.flags.has('a'));
    } catch (e) {
      fail(ctx, `${f}: ${(e as Error).message}`);
      status = 1;
    }
  }
  ctx.io.out.write(text);
  return status;
};

const seq: Command = (ctx) => {
  const args = ctx.args.map((a) => (/^-\d/.test(a) ? `\u0000${a}` : a));
  const p = parseArgs({ ...ctx, args }, { bool: 'w', value: 's', long: { separator: 's', 'equal-width': 'w' } });
  if (!p) return 1;
  const raw = p.rest.map((a) => a.replace('\u0000', ''));
  if (!raw.length) {
    usage(ctx, 'missing operand');
    return 1;
  }
  if (raw.length > 3) {
    usage(ctx, `extra operand ‘${raw[3]}’`);
    return 1;
  }
  const bad = raw.find((a) => !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(a));
  if (bad !== undefined) {
    usage(ctx, `invalid floating point argument: ‘${bad}’`);
    return 1;
  }
  const nums = raw.map(Number);
  const first = raw.length === 1 ? 1 : nums[0]!;
  const step = raw.length === 3 ? nums[1]! : 1;
  const last = nums[nums.length - 1]!;
  if (step === 0) {
    usage(ctx, "invalid Zero increment value: ‘0’");
    return 1;
  }
  const decimals = Math.max(0, ...raw.slice(0, raw.length === 3 ? 2 : raw.length - 1).map((a) => (a.split('.')[1] ?? '').length));
  const values: string[] = [];
  for (let i = 0; ; i++) {
    const n = first + i * step;
    if (step > 0 ? n > last + 1e-10 : n < last - 1e-10) break;
    ctx.tick();
    values.push(n.toFixed(decimals));
  }
  if (p.flags.has('w')) {
    const w = Math.max(...values.map((v) => v.replace('-', '').length));
    values.forEach((v, i) => (values[i] = v.startsWith('-') ? '-' + v.slice(1).padStart(w - 1, '0') : v.padStart(w, '0')));
  }
  const sep = String(p.flags.get('s') ?? '\n');
  ctx.io.out.write(values.length ? values.join(sep) + '\n' : '');
  return 0;
};

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const date: Command = (ctx) => {
  let d = ctx.now;
  let fmt: string | undefined;
  for (let i = 0; i < ctx.args.length; i++) {
    const a = ctx.args[i]!;
    if (a.startsWith('+')) fmt = a.slice(1);
    else if (a === '-d' || a === '--date') {
      const v = ctx.args[++i] ?? '';
      const t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T00:00:00Z' : v);
      if (Number.isNaN(t)) {
        fail(ctx, `invalid date ‘${v}’`);
        return 1;
      }
      d = new Date(t);
    } else if (a === '-u' || a === '--utc') continue;
    else {
      fail(ctx, `invalid date ‘${a}’`);
      return 1;
    }
  }
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  const v: Record<string, string> = {
    Y: String(d.getUTCFullYear()),
    y: pad(d.getUTCFullYear() % 100),
    m: pad(d.getUTCMonth() + 1),
    d: pad(d.getUTCDate()),
    e: String(d.getUTCDate()).padStart(2),
    H: pad(d.getUTCHours()),
    I: pad(((d.getUTCHours() + 11) % 12) + 1),
    M: pad(d.getUTCMinutes()),
    S: pad(d.getUTCSeconds()),
    p: d.getUTCHours() < 12 ? 'AM' : 'PM',
    s: String(Math.floor(d.getTime() / 1000)),
    j: pad(Math.floor((d.getTime() - start) / 86400000) + 1, 3),
    u: String(d.getUTCDay() || 7),
    w: String(d.getUTCDay()),
    A: DAYS[d.getUTCDay()]!,
    a: DAYS[d.getUTCDay()]!.slice(0, 3),
    B: MONTHS[d.getUTCMonth()]!,
    b: MONTHS[d.getUTCMonth()]!.slice(0, 3),
    h: MONTHS[d.getUTCMonth()]!.slice(0, 3),
    Z: 'UTC',
    z: '+0000',
    n: '\n',
    t: '\t',
    '%': '%',
  };
  v.F = `${v.Y}-${v.m}-${v.d}`;
  v.T = `${v.H}:${v.M}:${v.S}`;
  v.R = `${v.H}:${v.M}`;
  v.D = `${v.m}/${v.d}/${v.y}`;
  const f = fmt ?? '%a %b %e %T %Z %Y';
  ctx.io.out.write(f.replace(/%(.)/g, (m, k: string) => v[k] ?? m) + '\n');
  return 0;
};

const output = (get: (ctx: CmdCtx) => string): Command => (ctx) => {
  ctx.io.out.write(get(ctx) + '\n');
  return 0;
};

const basename: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'a', value: 's' });
  if (!p) return 1;
  if (!p.rest.length) {
    usage(ctx, 'missing operand');
    return 1;
  }
  const suffix = p.flags.has('s') ? String(p.flags.get('s')) : !p.flags.has('a') && p.rest.length === 2 ? p.rest.pop()! : '';
  for (const a of p.flags.has('a') || p.flags.has('s') ? p.rest : [p.rest[0]!]) {
    const name = pathBasename(a);
    ctx.io.out.write((suffix && name.endsWith(suffix) && name !== suffix ? name.slice(0, -suffix.length) : name) + '\n');
  }
  return 0;
};

export const COMMANDS: Record<string, Command> = {
  ls: files.ls, cat: files.cat, mkdir: files.mkdir, touch: files.touch, rm: files.rm, rmdir: files.rmdir,
  cp: files.cp, mv: files.mv, chmod: files.chmod, find: files.find,
  grep, egrep: (c) => grep({ ...c, args: ['-E', ...c.args] }), fgrep: (c) => grep({ ...c, args: ['-F', ...c.args] }),
  wc, sort, uniq, head: headTail, tail: headTail, cut, tr, sed, awk, tee, seq, date, nl, paste, rev, xargs,
  sleep: (c) => {
    if (!c.args.length) {
      usage(c, 'missing operand');
      return 1;
    }
    return 0;
  },
  basename,
  dirname: (c) => {
    if (!c.args.length) {
      usage(c, 'missing operand');
      return 1;
    }
    for (const a of c.args) c.io.out.write(pathDirname(a) + '\n');
    return 0;
  },
  whoami: output(() => USER),
  hostname: output(() => HOSTNAME),
  uname: output((c) => (c.args.includes('-a') ? `Linux ${HOSTNAME} 6.8.0-labor #1 SMP x86_64 GNU/Linux` : c.args.includes('-r') ? '6.8.0-labor' : c.args.includes('-n') ? HOSTNAME : 'Linux')),
  id: (c) => {
    if (c.args.includes('-u')) c.io.out.write('1000\n');
    else if (c.args.includes('-un')) c.io.out.write(USER + '\n');
    else c.io.out.write(`uid=1000(${USER}) gid=1000(${USER}) groups=1000(${USER})\n`);
    return 0;
  },
  printenv: (c) => {
    const names = c.args.length ? c.args : Object.keys(c.env).sort();
    for (const n of names) if (c.env[n] !== undefined) c.io.out.write((c.args.length ? '' : n + '=') + c.env[n] + '\n');
    return names.some((n) => c.env[n] === undefined) ? 1 : 0;
  },
  env: (c) => {
    const vars: Record<string, string> = {};
    let i = 0;
    while (c.args[i]?.includes('=')) {
      const [k, ...v] = c.args[i++]!.split('=');
      vars[k!] = v.join('=');
    }
    if (c.args[i]) return c.run(c.args.slice(i), c.io, vars);
    for (const [k, v] of Object.entries({ ...c.env, ...vars })) c.io.out.write(`${k}=${v}\n`);
    return 0;
  },
  which: (c) => {
    let status = 0;
    for (const n of c.args) {
      const p = c.which(n);
      if (p) c.io.out.write(p + '\n');
      else status = 1;
    }
    return status;
  },
  clear: (c) => {
    c.clear();
    return 0;
  },
  man: (c) => {
    c.io.err.write(`Im Übungslabor gibt es keine man-Seiten. Probier \`help\` oder \`${c.args[0] ?? 'befehl'} --help\` auf einem echten Linux – oder schau in den Spickzettel.\n`);
    return 16;
  },
};
