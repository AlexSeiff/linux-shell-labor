import { byteLength, canAccess, cloneNode, pathBasename, pathDirname, type DirNode, type FsNode } from '../fs';
import { collate, globMatch } from '../pattern';
import type { CmdCtx, Command } from './types';
import { fail, joinLines, linesKeep, parseArgs, quoteName, readFile, usage } from './util';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function permString(n: FsNode): string {
  const m = n.mode;
  const bits = 'rwxrwxrwx';
  let s = n.kind === 'dir' ? 'd' : '-';
  for (let i = 0; i < 9; i++) s += m & (1 << (8 - i)) ? bits[i] : '-';
  return s;
}

function human(size: number): string {
  if (size < 1024) return String(size);
  const units = ['K', 'M', 'G', 'T'];
  let v = size;
  let u = -1;
  do {
    v /= 1024;
    u++;
  } while (v >= 1024 && u < units.length - 1);
  return v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) + units[u] : Math.ceil(v) + units[u];
}

function sizeOf(n: FsNode): number {
  return n.kind === 'dir' ? 4096 : byteLength(n.content);
}

function lsDate(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function columns(names: string[], width = 80): string {
  if (!names.length) return '';
  const n = names.length;
  for (let cols = n; cols >= 1; cols--) {
    const rows = Math.ceil(n / cols);
    const realCols = Math.ceil(n / rows);
    const widths: number[] = [];
    for (let c = 0; c < realCols; c++) {
      let w = 0;
      for (let r = 0; r < rows; r++) {
        const s = names[c * rows + r];
        if (s !== undefined) w = Math.max(w, [...s].length);
      }
      widths.push(w);
    }
    const total = widths.reduce((a, b) => a + b, 0) + 2 * (realCols - 1);
    if (total <= width || cols === 1) {
      const lines: string[] = [];
      for (let r = 0; r < rows; r++) {
        let line = '';
        for (let c = 0; c < realCols; c++) {
          const s = names[c * rows + r];
          if (s === undefined) continue;
          const last = c === realCols - 1 || names[(c + 1) * rows + r] === undefined;
          line += last ? s : s + ' '.repeat(widths[c] - [...s].length + 2);
        }
        lines.push(line);
      }
      return joinLines(lines);
    }
  }
  return '';
}

export const ls: Command = (ctx) => {
  const p = parseArgs(ctx, {
    bool: 'laA1hRrdtSFiC',
    long: { all: 'a', 'almost-all': 'A', 'human-readable': 'h', recursive: 'R', reverse: 'r', directory: 'd', classify: 'F', color: '~' },
  });
  if (!p) return 2;
  const f = (c: string) => p.flags.has(c);
  const long = f('l');
  const all = f('a');
  const almost = f('A');
  const oneCol = f('1') || (!ctx.io.out.tty && !f('C'));
  let status = 0;
  const out: string[] = [];
  const suffix = (n: FsNode) => (!f('F') ? '' : n.kind === 'dir' ? '/' : canAccess(n, 1) ? '*' : '');

  const sortEntries = (list: { name: string; node: FsNode }[]) => {
    list.sort((a, b) => collate(a.name, b.name));
    if (f('t')) list.sort((a, b) => b.node.mtime - a.node.mtime);
    if (f('S')) list.sort((a, b) => sizeOf(b.node) - sizeOf(a.node));
    if (f('r')) list.reverse();
    return list;
  };

  // Wie GNU ls im Terminal: Namen mit Sonderzeichen in Anführungszeichen, die übrigen um ein Leerzeichen eingerückt.
  const display = (list: { name: string }[]) => {
    if (!ctx.io.out.tty) return list.map((e) => e.name);
    const q = list.map((e) => quoteName(e.name));
    const any = q.some((s, i) => s !== list[i]!.name);
    return q.map((s, i) => (any && s === list[i]!.name ? ' ' + s : s));
  };

  const render = (list: { name: string; node: FsNode }[], withTotal: boolean): string => {
    const shown = display(list);
    if (!long) {
      const names = list.map((e, i) => shown[i] + suffix(e.node));
      return oneCol ? joinLines(names) : columns(names);
    }
    const rows = list.map((e, i) => {
      const n = e.node;
      const links = n.kind === 'dir' ? 2 + [...n.children.values()].filter((c) => c.kind === 'dir').length : 1;
      const size = f('h') ? human(sizeOf(n)) : String(sizeOf(n));
      return [permString(n), String(links), n.owner, n.owner, size, lsDate(n.mtime), shown[i] + suffix(n)];
    });
    const w = [0, 1, 2, 3, 4].map((i) => Math.max(0, ...rows.map((r) => r[i].length)));
    let s = '';
    if (withTotal) {
      const blocks = list.reduce((acc, e) => acc + (e.node.kind === 'dir' ? 4 : Math.ceil(sizeOf(e.node) / 4096) * 4), 0);
      s += `total ${f('h') && blocks ? human(blocks * 1024) : blocks}\n`;
    }
    for (const r of rows) {
      s += `${r[0]} ${r[1].padStart(w[1])} ${r[2].padEnd(w[2])} ${r[3].padEnd(w[3])} ${r[4].padStart(w[4])} ${r[5]} ${r[6]}\n`;
    }
    return s;
  };

  const dirEntries = (path: string, dir: DirNode) => {
    const list: { name: string; node: FsNode }[] = [];
    if (all) {
      list.push({ name: '.', node: dir });
      list.push({ name: '..', node: ctx.fs.node(pathDirname(ctx.abs(path))) ?? dir });
    }
    for (const [name, node] of dir.children) {
      if (name.startsWith('.') && !all && !almost) continue;
      list.push({ name, node });
    }
    return sortEntries(list);
  };

  const args = p.rest.length ? p.rest : ['.'];
  const fileArgs: { name: string; node: FsNode }[] = [];
  const dirArgs: { name: string; node: DirNode }[] = [];
  for (const a of args) {
    const n = ctx.fs.lookup(ctx.abs(a));
    if (typeof n === 'string') {
      fail(ctx, `cannot access '${a}': ${n === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`);
      status = 2;
      continue;
    }
    if (n.kind === 'dir' && !f('d')) dirArgs.push({ name: a, node: n });
    else fileArgs.push({ name: a, node: n });
  }
  if (fileArgs.length) out.push(render(sortEntries(fileArgs), false));
  const showHeaders = args.length > 1 || f('R');
  const sortedDirs = dirArgs.sort((a, b) => collate(a.name, b.name));
  if (f('r')) sortedDirs.reverse();
  const visit = (name: string, node: DirNode) => {
    if (!canAccess(node, 4)) {
      fail(ctx, `cannot open directory '${name}': Permission denied`);
      status = 2;
      return;
    }
    const entries = dirEntries(name, node);
    out.push((showHeaders ? `${name}:\n` : '') + render(entries, true));
    if (f('R')) {
      for (const e of entries) {
        if (e.node.kind === 'dir' && e.name !== '.' && e.name !== '..') {
          visit(name.endsWith('/') ? name + e.name : `${name}/${e.name}`, e.node);
        }
      }
    }
  };
  for (const d of sortedDirs) visit(d.name, d.node);
  ctx.io.out.write(out.join('\n'));
  return status;
};

export const cat: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'nbEAsTv', long: { number: 'n', 'number-nonblank': 'b', 'show-ends': 'E' } });
  if (!p) return 1;
  const files = p.rest.length ? p.rest : ['-'];
  let status = 0;
  let lineNo = 0;
  for (const file of files) {
    const t = readFile(ctx, file);
    if (t === null) {
      status = 1;
      continue;
    }
    if (!p.flags.has('n') && !p.flags.has('b') && !p.flags.has('E') && !p.flags.has('A')) {
      ctx.io.out.write(t);
      continue;
    }
    let s = '';
    for (const line of linesKeep(t)) {
      const nl = line.endsWith('\n');
      let body = nl ? line.slice(0, -1) : line;
      if (p.flags.has('E') || p.flags.has('A')) body += nl ? '$' : '';
      const blank = body === '' || body === '$';
      if (p.flags.has('b') ? !blank : p.flags.has('n')) s += `${String(++lineNo).padStart(6)}\t`;
      s += body + (nl ? '\n' : '');
    }
    ctx.io.out.write(s);
  }
  return status;
};

function parentWritable(ctx: CmdCtx, abs: string): boolean {
  const parent = ctx.fs.node(pathDirname(abs));
  return !!parent && canAccess(parent, 2);
}

export const mkdir: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'pv', value: 'm', long: { parents: 'p', verbose: 'v', mode: 'm' } });
  if (!p) return 1;
  if (!p.rest.length) {
    usage(ctx, 'missing operand');
    return 1;
  }
  let status = 0;
  for (const d of p.rest) {
    const abs = ctx.abs(d);
    const existing = ctx.fs.lookup(abs);
    if (typeof existing !== 'string') {
      if (p.flags.has('p') && existing.kind === 'dir') continue;
      fail(ctx, `cannot create directory '${d}': File exists`);
      status = 1;
      continue;
    }
    if (p.flags.has('p')) {
      const segs = abs.split('/').filter(Boolean);
      let cur = '';
      let ok = true;
      for (const seg of segs) {
        cur += '/' + seg;
        const n = ctx.fs.lookup(cur);
        if (typeof n !== 'string') {
          if (n.kind !== 'dir') {
            fail(ctx, `cannot create directory '${d}': Not a directory`);
            ok = false;
            break;
          }
          continue;
        }
        if (!parentWritable(ctx, cur)) {
          fail(ctx, `cannot create directory '${d}': Permission denied`);
          ok = false;
          break;
        }
        ctx.fs.mkdir(cur);
        if (p.flags.has('v')) ctx.io.out.write(`mkdir: created directory '${cur}'\n`);
      }
      if (!ok) status = 1;
      continue;
    }
    const parent = ctx.fs.node(pathDirname(abs));
    if (!parent || parent.kind !== 'dir') {
      fail(ctx, `cannot create directory '${d}': ${parent ? 'Not a directory' : 'No such file or directory'}`);
      status = 1;
      continue;
    }
    if (!canAccess(parent, 2)) {
      fail(ctx, `cannot create directory '${d}': Permission denied`);
      status = 1;
      continue;
    }
    ctx.fs.mkdir(abs);
    if (p.flags.has('m')) ctx.fs.setMode(abs, parseInt(String(p.flags.get('m')), 8) || 0o755);
    if (p.flags.has('v')) ctx.io.out.write(`mkdir: created directory '${d}'\n`);
  }
  return status;
};

export const touch: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'cam', value: 'dtr', long: { 'no-create': 'c' } });
  if (!p) return 1;
  if (!p.rest.length) {
    usage(ctx, 'missing file operand');
    return 1;
  }
  let status = 0;
  for (const f of p.rest) {
    const abs = ctx.abs(f);
    const n = ctx.fs.lookup(abs);
    if (typeof n !== 'string') {
      n.mtime = ctx.now.getTime();
      continue;
    }
    if (p.flags.has('c')) continue;
    const parent = ctx.fs.node(pathDirname(abs));
    if (!parent || parent.kind !== 'dir' || n === 'ENOTDIR') {
      fail(ctx, `cannot touch '${f}': ${n === 'ENOTDIR' || (parent && parent.kind !== 'dir') ? 'Not a directory' : 'No such file or directory'}`);
      status = 1;
      continue;
    }
    if (!canAccess(parent, 2)) {
      fail(ctx, `cannot touch '${f}': Permission denied`);
      status = 1;
      continue;
    }
    ctx.fs.write(abs, '');
  }
  return status;
};

export const rm: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'rRfivd', long: { recursive: 'r', force: 'f', verbose: 'v', dir: 'd' } });
  if (!p) return 1;
  const rec = p.flags.has('r') || p.flags.has('R');
  const force = p.flags.has('f');
  if (!p.rest.length) {
    if (force) return 0;
    usage(ctx, 'missing operand');
    return 1;
  }
  let status = 0;
  for (const f of p.rest) {
    const abs = ctx.abs(f);
    if (abs === '/' && rec) {
      fail(ctx, "it is dangerous to operate recursively on '/'");
      fail(ctx, 'use --no-preserve-root to override this failsafe');
      status = 1;
      continue;
    }
    if (/(^|\/)\.\.?\/?$/.test(f)) {
      fail(ctx, `refusing to remove '.' or '..' directory: skipping '${f}'`);
      status = 1;
      continue;
    }
    const n = ctx.fs.lookup(abs);
    if (typeof n === 'string') {
      if (!force) {
        fail(ctx, `cannot remove '${f}': ${n === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`);
        status = 1;
      }
      continue;
    }
    if (n.kind === 'dir' && !rec && !(p.flags.has('d') && n.children.size === 0)) {
      fail(ctx, `cannot remove '${f}': Is a directory`);
      status = 1;
      continue;
    }
    if (n.kind === 'dir' && !rec && p.flags.has('d') && n.children.size) {
      fail(ctx, `cannot remove '${f}': Directory not empty`);
      status = 1;
      continue;
    }
    if (!parentWritable(ctx, abs)) {
      fail(ctx, `cannot remove '${f}': Permission denied`);
      status = 1;
      continue;
    }
    ctx.fs.remove(abs, true);
    if (p.flags.has('v')) ctx.io.out.write(`removed ${n.kind === 'dir' ? 'directory ' : ''}'${f}'\n`);
  }
  return status;
};

export const rmdir: Command = (ctx) => {
  const p = parseArgs(ctx, { bool: 'pv', long: { parents: 'p' } });
  if (!p) return 1;
  if (!p.rest.length) {
    usage(ctx, 'missing operand');
    return 1;
  }
  let status = 0;
  for (const d of p.rest) {
    const targets = [d];
    if (p.flags.has('p')) {
      let cur = d.replace(/\/+$/, '');
      while (cur.includes('/')) {
        cur = pathDirname(cur);
        if (cur === '.' || cur === '/') break;
        targets.push(cur);
      }
    }
    for (const t of targets) {
      const n = ctx.fs.lookup(ctx.abs(t));
      let msg: string | null = null;
      if (typeof n === 'string') msg = n === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory';
      else if (n.kind !== 'dir') msg = 'Not a directory';
      else if (n.children.size) msg = 'Directory not empty';
      else if (!parentWritable(ctx, ctx.abs(t))) msg = 'Permission denied';
      if (msg) {
        fail(ctx, `failed to remove '${t}': ${msg}`);
        status = 1;
        break;
      }
      ctx.fs.remove(ctx.abs(t));
    }
  }
  return status;
};

function copyOrMove(ctx: CmdCtx, move: boolean): number {
  const p = parseArgs(ctx, { bool: 'rRapvifnT', long: { recursive: 'r', archive: 'a', verbose: 'v', force: 'f', 'no-clobber': 'n' } });
  if (!p) return 1;
  const rec = move || p.flags.has('r') || p.flags.has('R') || p.flags.has('a');
  if (p.rest.length < 2) {
    usage(ctx, p.rest.length ? `missing destination file operand after '${p.rest[0]}'` : 'missing file operand');
    return 1;
  }
  const dest = p.rest[p.rest.length - 1];
  const srcs = p.rest.slice(0, -1);
  const destAbs = ctx.abs(dest);
  const destNode = ctx.fs.node(destAbs);
  const intoDir = destNode?.kind === 'dir';
  if (srcs.length > 1 && !intoDir) {
    fail(ctx, `target '${dest}' is not a directory`);
    return 1;
  }
  let status = 0;
  for (const s of srcs) {
    const sAbs = ctx.abs(s);
    const sn = ctx.fs.lookup(sAbs);
    if (typeof sn === 'string') {
      fail(ctx, `cannot stat '${s}': No such file or directory`);
      status = 1;
      continue;
    }
    if (sn.kind === 'dir' && !rec) {
      fail(ctx, `-r not specified; omitting directory '${s}'`);
      status = 1;
      continue;
    }
    const target = intoDir ? (destAbs === '/' ? '' : destAbs) + '/' + pathBasename(sAbs) : destAbs;
    const shownTarget = intoDir ? dest.replace(/\/+$/, '') + '/' + pathBasename(sAbs) : dest;
    if (target === sAbs) {
      fail(ctx, `'${s}' and '${shownTarget}' are the same file`);
      status = 1;
      continue;
    }
    if (sn.kind === 'dir' && (target + '/').startsWith(sAbs + '/')) {
      fail(ctx, move ? `cannot move '${s}' to a subdirectory of itself, '${shownTarget}'` : `cannot copy a directory, '${s}', into itself, '${shownTarget}'`);
      status = 1;
      continue;
    }
    const tn = ctx.fs.lookup(target);
    const parent = ctx.fs.node(pathDirname(target));
    if (!parent || parent.kind !== 'dir') {
      fail(ctx, `cannot ${move ? 'move' : 'create regular file'} '${shownTarget}': No such file or directory`);
      status = 1;
      continue;
    }
    if (!canAccess(parent, 2) || (move && !parentWritable(ctx, sAbs))) {
      fail(ctx, `cannot ${move ? 'move' : 'create regular file'} '${move ? s : shownTarget}': Permission denied`);
      status = 1;
      continue;
    }
    if (typeof tn !== 'string') {
      if (p.flags.has('n')) continue;
      if (tn.kind === 'dir' && sn.kind !== 'dir') {
        fail(ctx, `cannot overwrite directory '${shownTarget}' with non-directory`);
        status = 1;
        continue;
      }
      if (tn.kind !== 'dir' && sn.kind === 'dir') {
        fail(ctx, `cannot overwrite non-directory '${shownTarget}' with directory '${s}'`);
        status = 1;
        continue;
      }
      if (!move && sn.kind === 'file' && tn.kind === 'file') {
        if (!canAccess(tn, 2)) {
          fail(ctx, `cannot create regular file '${shownTarget}': Permission denied`);
          status = 1;
          continue;
        }
        tn.content = sn.content;
        tn.mtime = ctx.now.getTime();
        if (p.flags.has('v')) ctx.io.out.write(`'${s}' -> '${shownTarget}'\n`);
        continue;
      }
      if (tn.kind === 'dir' && sn.kind === 'dir' && !move) {
        // in vorhandenes Verzeichnis zusammenführen
        for (const [k, v] of sn.children) tn.children.set(k, cloneNode(v, ctx.now.getTime()));
        continue;
      }
    }
    if (move) {
      const node = ctx.fs.detach(sAbs);
      ctx.fs.attach(target, node);
    } else if (sn.kind === 'file' && s === '-') {
      // unreachable
    } else {
      ctx.fs.attach(target, cloneNode(sn, ctx.now.getTime()));
    }
    if (p.flags.has('v')) ctx.io.out.write(move ? `renamed '${s}' -> '${shownTarget}'\n` : `'${s}' -> '${shownTarget}'\n`);
  }
  return status;
}

export const cp: Command = (ctx) => copyOrMove(ctx, false);
export const mv: Command = (ctx) => copyOrMove(ctx, true);

/** Wendet einen chmod-Modus an; null bei ungültigem Modus. */
export function applyMode(mode: number, spec: string, isDir: boolean): number | null {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
  let m = mode;
  for (const clause of spec.split(',')) {
    const cm = /^([ugoa]*)([-+=][rwxXst]*)+$/.exec(clause);
    if (!cm) return null;
    const who = cm[1] || 'a';
    const umaskApplies = !cm[1];
    const ops = clause.slice(cm[1].length).match(/[-+=][rwxXst]*/g)!;
    for (const op of ops) {
      const perms = op.slice(1);
      let bits = 0;
      if (perms.includes('r')) bits |= 4;
      if (perms.includes('w')) bits |= 2;
      if (perms.includes('x') || (perms.includes('X') && (isDir || mode & 0o111))) bits |= 1;
      let mask = 0;
      for (const w of who === 'a' ? 'ugo' : who) {
        const shift = w === 'u' ? 6 : w === 'g' ? 3 : 0;
        mask |= bits << shift;
      }
      if (umaskApplies) mask &= ~0o022;
      let whoMask = 0;
      for (const w of who === 'a' ? 'ugo' : who) whoMask |= 7 << (w === 'u' ? 6 : w === 'g' ? 3 : 0);
      if (op[0] === '+') m |= mask;
      else if (op[0] === '-') m &= ~mask;
      else m = (m & ~whoMask) | mask;
    }
  }
  return m;
}

export const chmod: Command = (ctx) => {
  // Modi wie -x dürfen nicht als Option gelesen werden
  const args = ctx.args;
  let rec = false;
  let verbose = false;
  const rest: string[] = [];
  for (const a of args) {
    if (a === '-R' || a === '--recursive') rec = true;
    else if (a === '-v' || a === '-c') verbose = true;
    else rest.push(a);
  }
  if (rest.length < 2) {
    usage(ctx, rest.length ? `missing operand after '${rest[0]}'` : 'missing operand');
    return 1;
  }
  const [spec, ...files] = rest;
  let status = 0;
  const apply = (shown: string, n: FsNode) => {
    if (n.owner !== 'lernende') {
      fail(ctx, `changing permissions of '${shown}': Operation not permitted`);
      status = 1;
      return;
    }
    const m = applyMode(n.mode, spec, n.kind === 'dir');
    if (m === null) return;
    if (verbose && m !== n.mode) ctx.io.out.write(`mode of '${shown}' changed from 0${n.mode.toString(8)} to 0${m.toString(8)}\n`);
    n.mode = m;
    if (rec && n.kind === 'dir') for (const [k, c] of n.children) apply(`${shown}/${k}`, c);
  };
  if (applyMode(0o644, spec, false) === null) {
    usage(ctx, `invalid mode: '${spec}'`);
    return 1;
  }
  for (const f of files) {
    const n = ctx.fs.node(ctx.abs(f));
    if (!n) {
      fail(ctx, `cannot access '${f}': No such file or directory`);
      status = 1;
      continue;
    }
    apply(f, n);
  }
  return status;
};

// ---------- find ----------

type FindExpr =
  | { k: 'and' | 'or'; a: FindExpr; b: FindExpr }
  | { k: 'not'; e: FindExpr }
  | { k: 'test'; fn: (path: string, node: FsNode, depth: number) => boolean }
  | { k: 'exec'; argv: string[]; plus: boolean }
  | { k: 'print'; sep: string }
  | { k: 'delete' };

export const find: Command = (ctx) => {
  const args = ctx.args;
  let i = 0;
  const paths: string[] = [];
  while (i < args.length && !args[i].startsWith('-') && args[i] !== '!' && args[i] !== '(') paths.push(args[i++]);
  if (!paths.length) paths.push('.');
  let maxDepth = Infinity;
  let minDepth = 0;
  let hasAction = false;
  let error: string | null = null;
  const plusBatches: { argv: string[]; files: string[] }[] = [];

  const primary = (): FindExpr | null => {
    const a = args[i++];
    const need = () => {
      const v = args[i++];
      if (v === undefined) error = `missing argument to \`${a}'`;
      return v ?? '';
    };
    switch (a) {
      case '(': {
        const e = orExpr();
        if (args[i++] !== ')') error = "invalid expression; I was expecting to find a ')' somewhere but did not see one.";
        return e;
      }
      case '!':
      case '-not': {
        const e = primary();
        return e ? { k: 'not', e } : null;
      }
      case '-name':
      case '-iname': {
        const pat = need();
        const nocase = a === '-iname';
        return { k: 'test', fn: (p) => globMatch(pat, pathBasename(p) || p, nocase) };
      }
      case '-path':
      case '-wholename': {
        const pat = need();
        return { k: 'test', fn: (p) => globMatch(pat, p) };
      }
      case '-type': {
        const t = need();
        if (!/^[fdl]$/.test(t)) error = `Unknown argument to -type: ${t}`;
        return { k: 'test', fn: (_p, n) => (t === 'f' ? n.kind === 'file' : t === 'd' ? n.kind === 'dir' : false) };
      }
      case '-maxdepth':
        maxDepth = Number(need());
        return { k: 'test', fn: () => true };
      case '-mindepth':
        minDepth = Number(need());
        return { k: 'test', fn: () => true };
      case '-empty':
        return { k: 'test', fn: (_p, n) => (n.kind === 'dir' ? n.children.size === 0 : n.content.length === 0) };
      case '-size': {
        const s = need();
        const m = /^([+-]?)(\d+)([ckMG]?)$/.exec(s);
        if (!m) {
          error = `invalid argument \`${s}' to \`-size'`;
          return null;
        }
        const unit = m[3] === 'c' ? 1 : m[3] === 'k' ? 1024 : m[3] === 'M' ? 1048576 : m[3] === 'G' ? 1073741824 : 512;
        const want = Number(m[2]);
        return {
          k: 'test',
          fn: (_p, n) => {
            const size = Math.ceil((n.kind === 'dir' ? 4096 : byteLength(n.content)) / unit);
            return m[1] === '+' ? size > want : m[1] === '-' ? size < want : size === want;
          },
        };
      }
      case '-perm': {
        const s = need();
        const mode = parseInt(s.replace(/^[-/]/, ''), 8);
        return {
          k: 'test',
          fn: (_p, n) => (s.startsWith('-') ? (n.mode & mode) === mode : s.startsWith('/') ? (n.mode & mode) !== 0 : (n.mode & 0o7777) === mode),
        };
      }
      case '-user':
      case '-group': {
        const u = need();
        return { k: 'test', fn: (_p, n) => n.owner === u };
      }
      case '-mtime':
      case '-mmin':
      case '-atime':
      case '-ctime':
      case '-newer':
        need();
        return { k: 'test', fn: () => true };
      case '-print':
        hasAction = true;
        return { k: 'print', sep: '\n' };
      case '-print0':
        hasAction = true;
        return { k: 'print', sep: '\0' };
      case '-delete':
        hasAction = true;
        return { k: 'delete' };
      case '-exec':
      case '-ok': {
        hasAction = true;
        const argv: string[] = [];
        while (i < args.length && args[i] !== ';' && !(args[i] === '+' && argv[argv.length - 1] === '{}')) argv.push(args[i++]);
        if (i >= args.length) {
          error = `missing argument to \`${a}'`;
          return null;
        }
        const plus = args[i++] === '+';
        return { k: 'exec', argv, plus };
      }
      case '-true':
        return { k: 'test', fn: () => true };
      case '-false':
        return { k: 'test', fn: () => false };
      default:
        error = a.startsWith('-') ? `unknown predicate \`${a}'` : `paths must precede expression: \`${a}'`;
        return null;
    }
  };
  const andExpr = (): FindExpr | null => {
    let a = primary();
    while (a && i < args.length && args[i] !== '-o' && args[i] !== '-or' && args[i] !== ')' && args[i] !== ',') {
      if (args[i] === '-a' || args[i] === '-and') i++;
      const b = primary();
      if (!b) return null;
      a = { k: 'and', a, b };
    }
    return a;
  };
  const orExpr = (): FindExpr | null => {
    let a = andExpr();
    while (a && (args[i] === '-o' || args[i] === '-or')) {
      i++;
      const b = andExpr();
      if (!b) return null;
      a = { k: 'or', a, b };
    }
    return a;
  };
  let expr: FindExpr | null = { k: 'test', fn: () => true };
  if (i < args.length) expr = orExpr();
  if (error || !expr || i < args.length) {
    fail(ctx, error ?? `paths must precede expression: \`${args[i]}'`);
    return 1;
  }
  if (!hasAction) expr = { k: 'and', a: expr, b: { k: 'print', sep: '\n' } };

  let status = 0;
  const toDelete: string[] = [];
  const evalE = (e: FindExpr, path: string, node: FsNode, depth: number): boolean => {
    switch (e.k) {
      case 'and':
        return evalE(e.a, path, node, depth) && evalE(e.b, path, node, depth);
      case 'or':
        return evalE(e.a, path, node, depth) || evalE(e.b, path, node, depth);
      case 'not':
        return !evalE(e.e, path, node, depth);
      case 'test':
        return e.fn(path, node, depth);
      case 'print':
        ctx.io.out.write(path + e.sep);
        return true;
      case 'delete':
        toDelete.push(path);
        return true;
      case 'exec': {
        if (e.plus) {
          let batch = plusBatches.find((b) => b.argv === e.argv);
          if (!batch) plusBatches.push((batch = { argv: e.argv, files: [] }));
          batch.files.push(path);
          return true;
        }
        const argv = e.argv.map((x) => x.split('{}').join(path));
        return ctx.run(argv, { in: ctx.io.in, out: ctx.io.out, err: ctx.io.err }) === 0;
      }
    }
  };
  const walk = (path: string, node: FsNode, depth: number) => {
    ctx.tick();
    if (depth >= minDepth) evalE(expr!, path, node, depth);
    if (node.kind === 'dir' && depth < maxDepth) {
      if (!canAccess(node, 4)) {
        fail(ctx, `'${path}': Permission denied`);
        status = 1;
        return;
      }
      const names = [...node.children.keys()].sort(collate);
      for (const name of names) walk(path.endsWith('/') ? path + name : `${path}/${name}`, node.children.get(name)!, depth + 1);
    }
  };
  for (const p of paths) {
    const n = ctx.fs.node(ctx.abs(p));
    if (!n) {
      fail(ctx, `'${p}': No such file or directory`);
      status = 1;
      continue;
    }
    walk(p, n, 0);
  }
  for (const b of plusBatches) {
    const idx = b.argv.indexOf('{}');
    const argv = [...b.argv.slice(0, idx), ...b.files, ...b.argv.slice(idx + 1)];
    if (ctx.run(argv, ctx.io) !== 0) status = 1;
  }
  for (const d of toDelete.reverse()) {
    try {
      ctx.fs.remove(ctx.abs(d), false);
    } catch {
      fail(ctx, `cannot delete '${d}': Directory not empty`);
      status = 1;
    }
  }
  return status;
};
