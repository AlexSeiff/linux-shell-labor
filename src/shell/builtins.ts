import { formatOnce, processEscapes, type FormatConv } from './commands/format';
import { canAccess } from './fs';
import type { Interp, Var } from './interpreter';
import { formatFunction, KEYWORDS, VarError } from './interpreter';
import { BreakSignal, ContinueSignal, ExitSignal, ReturnSignal, type IO } from './io';

export type Builtin = (sh: Interp, args: string[], io: IO, name: string) => number;
export type DeclArg = string | { name: string; append: boolean; value?: string; arr?: string[] };

const NAME_RE = /^[A-Za-z_]\w*$/;

function err(sh: Interp, io: IO, name: string, msg: string): void {
  sh.error(io, `${name}: ${msg}`);
}

function dq(s: string): string {
  return '"' + s.replace(/(["\\$`])/g, '\\$1') + '"';
}

function sq(s: string): string {
  if (/^[\w@%+=:,./-]+$/.test(s)) return s;
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

// ---------- echo / printf ----------

const echo: Builtin = (_sh, args, io) => {
  let newline = true;
  let esc = false;
  let i = 0;
  for (; i < args.length && /^-[neE]+$/.test(args[i]); i++) {
    for (const f of args[i].slice(1)) {
      if (f === 'n') newline = false;
      else if (f === 'e') esc = true;
      else esc = false;
    }
  }
  let text = args.slice(i).join(' ');
  if (esc) {
    const r = processEscapes(text, 'echo');
    if (r.stop) {
      io.out.write(r.text);
      return 0;
    }
    text = r.text;
  }
  io.out.write(newline ? text + '\n' : text);
  return 0;
};

function parseIntArg(s: string, bad: (s: string) => void): number {
  const t = s.trim();
  if (t === '') return 0;
  if (/^['"]/.test(t)) return t.length > 1 ? t.codePointAt(1)! : 0;
  let m: RegExpExecArray | null;
  if ((m = /^([+-]?)0[xX]([0-9a-fA-F]+)$/.exec(t))) return (m[1] === '-' ? -1 : 1) * parseInt(m[2], 16);
  if ((m = /^([+-]?)0([0-7]+)$/.exec(t))) return (m[1] === '-' ? -1 : 1) * parseInt(m[2], 8);
  if (/^[+-]?\d+$/.test(t)) return Number(t);
  bad(s);
  m = /^[+-]?\d+/.exec(t);
  return m ? Number(m[0]) : 0;
}

const printf: Builtin = (sh, args, io, name) => {
  let target: string | null = null;
  if (args[0] === '-v') {
    target = args[1];
    args = args.slice(2);
  }
  if (args[0] === '--') args = args.slice(1);
  if (!args.length) {
    err(sh, io, name, 'usage: printf [-v var] format [arguments]');
    return 2;
  }
  let status = 0;
  const bad = (s: string) => {
    err(sh, io, name, `${s}: invalid number`);
    status = 1;
  };
  const conv: FormatConv = {
    int: (v) => (typeof v === 'number' ? Math.trunc(v) : parseIntArg(v, bad)),
    float: (v) => {
      if (typeof v === 'number') return v;
      const t = v.trim();
      if (t === '') return 0;
      if (/^['"]/.test(t)) return t.codePointAt(1) ?? 0;
      const n = Number(t);
      if (Number.isNaN(n)) {
        bad(v);
        return parseFloat(t) || 0;
      }
      return n;
    },
    str: (v) => String(v),
  };
  const fmt = args[0];
  const rest = args.slice(1);
  let out = '';
  let ai = 0;
  for (;;) {
    const r = formatOnce(fmt, rest, ai, conv, true);
    out += r.text;
    ai = r.next;
    if (r.stop || r.convs === 0 || ai >= rest.length) break;
  }
  if (target) {
    try {
      sh.setVar(target, out);
    } catch (e) {
      if (!(e instanceof VarError)) throw e;
      sh.error(io, e.message);
      return 1;
    }
  } else io.out.write(out);
  return status;
};

// ---------- Verzeichnisse ----------

const cd: Builtin = (sh, args, io, name) => {
  if (args[0] === '-L' || args[0] === '-P') args = args.slice(1);
  if (args.length > 1) {
    err(sh, io, name, 'too many arguments');
    return 1;
  }
  let dir: string | undefined = args[0];
  let print = false;
  if (dir === undefined) {
    dir = sh.getScalar('HOME');
    if (dir === undefined) {
      err(sh, io, name, 'HOME not set');
      return 1;
    }
  } else if (dir === '-') {
    dir = sh.getScalar('OLDPWD');
    if (dir === undefined) {
      err(sh, io, name, 'OLDPWD not set');
      return 1;
    }
    print = true;
  }
  if (dir === '') return 0;
  const abs = sh.abs(dir);
  const node = sh.fs.lookup(abs);
  if (typeof node === 'string') {
    err(sh, io, name, `${dir}: ${node === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`);
    return 1;
  }
  if (node.kind !== 'dir') {
    err(sh, io, name, `${dir}: Not a directory`);
    return 1;
  }
  if (!canAccess(node, 1)) {
    err(sh, io, name, `${dir}: Permission denied`);
    return 1;
  }
  const old = sh.cwd;
  sh.cwd = abs;
  try {
    sh.setVar('OLDPWD', old);
    sh.setVar('PWD', abs);
  } catch {
    // readonly PWD: ignorieren
  }
  if (print) io.out.write(abs + '\n');
  return 0;
};

const pwd: Builtin = (sh, _args, io) => {
  io.out.write(sh.cwd + '\n');
  return 0;
};

// ---------- Ablaufsteuerung ----------

function numArg(sh: Interp, io: IO, name: string, a: string | undefined, def: number): number | null {
  if (a === undefined) return def;
  if (!/^-?\d+$/.test(a.trim())) {
    err(sh, io, name, `${a}: numeric argument required`);
    return null;
  }
  return Number(a);
}

const exit: Builtin = (sh, args, io, name) => {
  const n = numArg(sh, io, name, args[0], sh.status);
  throw new ExitSignal(n === null ? 2 : n & 255);
};

const ret: Builtin = (sh, args, io, name) => {
  if (!sh.funcNames.length && !sh.sourceDepth) {
    err(sh, io, name, "can only `return' from a function or sourced script");
    return 1;
  }
  const n = numArg(sh, io, name, args[0], sh.status);
  throw new ReturnSignal(n === null ? 2 : n & 255);
};

function loopCtl(kind: 'break' | 'continue'): Builtin {
  return (sh, args, io, name) => {
    const n = numArg(sh, io, name, args[0], 1);
    if (n === null) return 1;
    if (n < 1) {
      err(sh, io, name, `${n}: loop count out of range`);
      return 1;
    }
    if (sh.loopDepth === 0) {
      err(sh, io, name, "only meaningful in a `for', `while', or `until' loop");
      return 0;
    }
    const k = Math.min(n, sh.loopDepth);
    throw kind === 'break' ? new BreakSignal(k) : new ContinueSignal(k);
  };
}

// ---------- Variablen ----------

function declTarget(sh: Interp, name: string, local: boolean): Var {
  if (local) {
    const scope = sh.scopes[sh.funcScopeIdx[sh.funcScopeIdx.length - 1]];
    let v = scope.get(name);
    if (!v) {
      v = {};
      scope.set(name, v);
    }
    return v;
  }
  let v = sh.findVar(name);
  if (!v) {
    v = {};
    sh.globals.set(name, v);
  }
  return v;
}

function describe(name: string, v: Var): string {
  let flags = '';
  if (v.arr) flags += v.assoc ? 'A' : 'a';
  if (v.integer) flags += 'i';
  if (v.readonly) flags += 'r';
  if (v.exported) flags += 'x';
  const f = flags ? '-' + flags : '--';
  if (v.arr) {
    let keys = [...v.arr.keys()];
    if (!v.assoc) keys = keys.sort((a, b) => Number(a) - Number(b));
    return `declare ${f} ${name}=(${keys.map((k) => `[${k}]=${dq(v.arr!.get(k)!)}`).join(' ')})`;
  }
  return v.value === undefined ? `declare ${f} ${name}` : `declare ${f} ${name}=${dq(v.value)}`;
}

function allVars(sh: Interp): Map<string, Var> {
  const out = new Map<string, Var>();
  for (const [k, v] of sh.globals) out.set(k, v);
  for (const s of sh.scopes) for (const [k, v] of s) out.set(k, v);
  return out;
}

export function runDecl(sh: Interp, name: string, args: DeclArg[], io: IO): number {
  const opts = new Set<string>();
  const unopts = new Set<string>();
  const items: Exclude<DeclArg, string>[] = [];
  const plainNames: string[] = [];
  let optsDone = false;
  let status = 0;
  for (const a of args) {
    if (typeof a === 'string') {
      if (!optsDone && a === '--') {
        optsDone = true;
        continue;
      }
      if (!optsDone && /^[-+][a-zA-Z]+$/.test(a)) {
        for (const c of a.slice(1)) (a[0] === '-' ? opts : unopts).add(c);
        continue;
      }
      optsDone = true;
      const m = /^([^=+]*)(\+?)=(.*)$/s.exec(a);
      if (m) items.push({ name: m[1], append: m[2] === '+', value: m[3] });
      else {
        items.push({ name: a, append: false });
        plainNames.push(a);
      }
    } else {
      optsDone = true;
      items.push(a);
    }
  }
  if (name === 'local' && !sh.funcScopeIdx.length) {
    err(sh, io, name, 'can only be used in a function');
    return 1;
  }
  const isExport = name === 'export';
  const isReadonly = name === 'readonly';
  if (isExport) opts.add('x');
  if (isReadonly) opts.add('r');
  // Ausgabe
  if (opts.has('f') || opts.has('F')) {
    const names = items.length ? items.map((i) => i.name) : [...sh.funcs.keys()].sort();
    for (const n of names) {
      if (!sh.funcs.has(n)) {
        status = 1;
        continue;
      }
      io.out.write(opts.has('F') ? `declare -f ${n}\n` : formatFunction(n, sh.funcs.get(n)));
    }
    return status;
  }
  if (!items.length || (opts.has('p') && !items.length)) {
    if (isExport || isReadonly || opts.has('p') || !items.length) {
      const vars = [...allVars(sh)].sort((a, b) => (a[0] < b[0] ? -1 : 1));
      for (const [k, v] of vars) {
        if (isExport && !v.exported) continue;
        if (isReadonly && !v.readonly) continue;
        if (!isExport && !isReadonly && !opts.has('p') && v.value === undefined && !v.arr) continue;
        if (!isExport && !isReadonly && !opts.has('p')) {
          io.out.write(`${k}=${v.arr ? '(' + [...v.arr.values()].map(dq).join(' ') + ')' : sq(v.value ?? '')}\n`);
        } else io.out.write(describe(k, v) + '\n');
      }
      return 0;
    }
  }
  if (opts.has('p')) {
    for (const it of items) {
      const v = sh.findVar(it.name);
      if (!v) {
        err(sh, io, name, `${it.name}: not found`);
        status = 1;
      } else io.out.write(describe(it.name, v) + '\n');
    }
    return status;
  }
  const local = name === 'local' || ((name === 'declare' || name === 'typeset') && sh.funcScopeIdx.length > 0 && !opts.has('g'));
  for (const it of items) {
    if (!NAME_RE.test(it.name)) {
      err(sh, io, name, `\`${it.name}${it.value !== undefined ? '=' + it.value : ''}': not a valid identifier`);
      status = 1;
      continue;
    }
    if (isExport && opts.has('n')) {
      const v = sh.findVar(it.name);
      if (v) v.exported = false;
      continue;
    }
    const outer = sh.findVar(it.name);
    if (local && outer?.readonly) {
      err(sh, io, name, `${it.name}: readonly variable`);
      status = 1;
      continue;
    }
    const v = declTarget(sh, it.name, local);
    if (v.readonly && (it.value !== undefined || it.arr)) {
      err(sh, io, name, `${it.name}: readonly variable`);
      status = 1;
      continue;
    }
    if (opts.has('A')) {
      v.assoc = true;
      if (!v.arr) v.arr = new Map();
    }
    if (opts.has('a') && !v.arr) {
      v.arr = new Map();
      if (v.value !== undefined) v.arr.set('0', v.value);
      v.value = undefined;
    }
    if (opts.has('i')) v.integer = true;
    if (unopts.has('i')) v.integer = false;
    if (opts.has('x')) v.exported = true;
    if (unopts.has('x')) v.exported = false;
    try {
      if (it.arr) sh.setArray(it.name, it.arr, it.append, v);
      else if (it.value !== undefined) {
        if (v.arr) sh.setArray(it.name, [it.value], false, v);
        else {
          v.value = v.integer ? String(sh.arithExpand(it.append ? `${v.value || 0}+(${it.value})` : it.value)) : it.append ? (v.value ?? '') + it.value : it.value;
        }
      }
    } catch (e) {
      if (!(e instanceof VarError)) throw e;
      sh.error(io, e.message);
      status = 1;
    }
    if (opts.has('r')) v.readonly = true;
  }
  return status;
}

const unset: Builtin = (sh, args, io, name) => {
  let mode: 'v' | 'f' | 'any' = 'any';
  let status = 0;
  for (const a of args) {
    if (a === '-f') mode = 'f';
    else if (a === '-v') mode = 'v';
    else if (mode === 'f') sh.funcs.delete(a);
    else {
      if (!/^[A-Za-z_]\w*(\[.*\])?$/.test(a)) {
        err(sh, io, name, `\`${a}': not a valid identifier`);
        status = 1;
        continue;
      }
      try {
        if (mode === 'any' && !sh.findVar(a) && sh.funcs.has(a)) sh.funcs.delete(a);
        else sh.unsetVar(a);
      } catch (e) {
        if (!(e instanceof VarError)) throw e;
        err(sh, io, name, e.message);
        status = 1;
      }
    }
  }
  return status;
};

const shift: Builtin = (sh, args, io, name) => {
  const n = numArg(sh, io, name, args[0], 1);
  if (n === null) return 1;
  if (n < 0 || n > sh.params.length) return 1;
  sh.params = sh.params.slice(n);
  return 0;
};

const SET_FLAGS: Record<string, 'e' | 'u' | 'x' | 'f'> = { e: 'e', u: 'u', x: 'x', f: 'f' };
const LONG_OPTS: Record<string, 'e' | 'u' | 'x' | 'f' | 'pipefail'> = {
  errexit: 'e', nounset: 'u', xtrace: 'x', noglob: 'f', pipefail: 'pipefail',
};
const IGNORED_SHORT = 'hBvnamCbkPHT';

const set: Builtin = (sh, args, io, name) => {
  if (!args.length) {
    const vars = [...allVars(sh)].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    for (const [k, v] of vars) {
      if (v.arr) io.out.write(`${k}=(${[...v.arr.entries()].map(([i, x]) => `[${i}]=${dq(x)}`).join(' ')})\n`);
      else if (v.value !== undefined) io.out.write(`${k}=${sq(v.value)}\n`);
    }
    return 0;
  }
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      sh.params = args.slice(i + 1);
      return 0;
    }
    if (a === '-') {
      sh.opts.x = false;
      sh.params = args.slice(i + 1);
      return 0;
    }
    if (!/^[-+]/.test(a) || a.length < 2) {
      sh.params = args.slice(i);
      return 0;
    }
    const on = a[0] === '-';
    for (const c of a.slice(1)) {
      if (c === 'o') {
        const opt = args[++i];
        if (opt === undefined) {
          for (const [k, v] of Object.entries(LONG_OPTS)) {
            io.out.write(on ? `${k.padEnd(15)}\t${sh.opts[v] ? 'on' : 'off'}\n` : `set ${sh.opts[v] ? '-o' : '+o'} ${k}\n`);
          }
          continue;
        }
        const key = LONG_OPTS[opt];
        if (!key) {
          if (['posix', 'vi', 'emacs', 'history', 'monitor', 'verbose', 'noclobber', 'allexport', 'errtrace', 'functrace', 'hashall', 'braceexpand', 'interactive-comments'].includes(opt)) continue;
          err(sh, io, name, `${opt}: invalid option name`);
          return 2;
        }
        sh.opts[key] = on;
      } else if (SET_FLAGS[c]) sh.opts[SET_FLAGS[c]] = on;
      else if (IGNORED_SHORT.includes(c)) continue;
      else {
        err(sh, io, name, `${a[0]}${c}: invalid option`);
        return 2;
      }
    }
  }
  return 0;
};

const letB: Builtin = (sh, args, io, name) => {
  if (!args.length) {
    err(sh, io, name, 'expression expected');
    return 1;
  }
  let v = 0;
  for (const a of args) {
    const r = sh.arithCommand(a, io, name);
    if (r === null) return 1;
    v = r;
  }
  return v !== 0 ? 0 : 1;
};

// ---------- Eingabe ----------

function splitRead(line: string, ifs: string, n: number): string[] {
  const isWs = (c: string) => (c === ' ' || c === '\t' || c === '\n') && ifs.includes(c);
  const isIfs = (c: string) => ifs.includes(c);
  const out: string[] = [];
  let i = 0;
  const len = line.length;
  while (i < len && isWs(line[i])) i++;
  while (out.length < n - 1 && i < len) {
    const start = i;
    while (i < len && !isIfs(line[i])) i++;
    out.push(line.slice(start, i));
    while (i < len && isWs(line[i])) i++;
    if (i < len && isIfs(line[i]) && !isWs(line[i])) {
      i++;
      while (i < len && isWs(line[i])) i++;
    }
  }
  if (i < len) {
    let rest = line.slice(i);
    let e = rest.length;
    while (e > 0 && isWs(rest[e - 1])) e--;
    out.push(rest.slice(0, e));
  }
  return out;
}

function splitAllFields(line: string, ifs: string): string[] {
  const out: string[] = [];
  let rest = line;
  for (;;) {
    const parts = splitRead(rest, ifs, 2);
    if (!parts.length) break;
    out.push(parts[0]);
    if (parts.length < 2) break;
    rest = parts[1];
  }
  return out;
}

const read: Builtin = (sh, args, io, name) => {
  let raw = false;
  let prompt: string | null = null;
  let arrName: string | null = null;
  let delim = '\n';
  let nchars: number | null = null;
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      i++;
      break;
    }
    if (!/^-./.test(a)) break;
    for (let j = 1; j < a.length; j++) {
      const c = a[j];
      if ('padnNtu'.includes(c)) {
        const val = j + 1 < a.length ? a.slice(j + 1) : args[++i];
        if (val === undefined) {
          err(sh, io, name, `-${c}: option requires an argument`);
          return 2;
        }
        if (c === 'p') prompt = val;
        else if (c === 'a') arrName = val;
        else if (c === 'd') delim = val.slice(0, 1);
        else if (c === 'n' || c === 'N') nchars = Number(val);
        break;
      }
      if (c === 'r') raw = true;
      else if (c === 's' || c === 'e') continue;
      else {
        err(sh, io, name, `-${c}: invalid option`);
        return 2;
      }
    }
  }
  const names = args.slice(i);
  for (const n of names) {
    if (!NAME_RE.test(n)) {
      err(sh, io, name, `\`${n}': not a valid identifier`);
      return 1;
    }
  }
  if (prompt !== null) io.err.write(prompt);
  let text = '';
  let found = false;
  let any = false;
  if (nchars !== null) {
    let s = '';
    while (s.length < nchars && !io.in.eof) {
      const c = io.in.readChars(1);
      if (c === delim) {
        found = true;
        break;
      }
      s += c;
    }
    any = s.length > 0 || found;
    found = found || s.length === nchars;
    text = s;
  } else {
    for (;;) {
      const r = io.in.readUntil(delim);
      if (!r) break;
      any = true;
      let t = r.text;
      found = r.found;
      if (!raw && found && /(^|[^\\])(\\\\)*\\$/.test(t) && delim === '\n') {
        text += t.slice(0, -1);
        continue;
      }
      text += t;
      break;
    }
  }
  if (!raw) text = text.replace(/\\(.)/gs, '$1').replace(/\\$/, '');
  const ifs = sh.getScalar('IFS') ?? ' \t\n';
  try {
    if (arrName) {
      sh.setArray(arrName, any ? splitAllFields(text, ifs) : []);
    } else if (!names.length) {
      sh.setVar('REPLY', text);
    } else {
      const fields = splitRead(text, ifs, names.length);
      names.forEach((n, k) => sh.setVar(n, fields[k] ?? ''));
    }
  } catch (e) {
    if (!(e instanceof VarError)) throw e;
    sh.error(io, e.message);
    return 1;
  }
  return any && found ? 0 : 1;
};

const mapfile: Builtin = (sh, args, io, name) => {
  let strip = false;
  let delim = '\n';
  let count = 0;
  let skip = 0;
  let target = 'MAPFILE';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-t') strip = true;
    else if (a === '-d') delim = (args[++i] ?? '\n').slice(0, 1) || '\0';
    else if (a === '-n') count = Number(args[++i]);
    else if (a === '-s') skip = Number(args[++i]);
    else if (a.startsWith('-')) {
      err(sh, io, name, `${a}: invalid option`);
      return 2;
    } else target = a;
  }
  const lines: string[] = [];
  for (;;) {
    if (count && lines.length >= count + skip) break;
    const r = io.in.readUntil(delim);
    if (!r) break;
    lines.push(strip || !r.found ? r.text : r.text + delim);
  }
  try {
    sh.setArray(target, lines.slice(skip));
  } catch (e) {
    if (!(e instanceof VarError)) throw e;
    sh.error(io, e.message);
    return 1;
  }
  return 0;
};

const getopts: Builtin = (sh, args, io, name) => {
  if (args.length < 2) {
    err(sh, io, name, 'usage: getopts optstring name [arg ...]');
    return 2;
  }
  const [optstring, varName] = args;
  const list = args.length > 2 ? args.slice(2) : sh.params;
  const silent = optstring.startsWith(':');
  let optind = Number(sh.getScalar('OPTIND') ?? '1') || 1;
  if (sh.getoptsLast !== optind) sh.getoptsSub = 0;
  const finish = (ch: string, ret: number) => {
    sh.setVar(varName, ch);
    sh.setVar('OPTIND', String(optind));
    sh.getoptsLast = optind;
    return ret;
  };
  if (sh.getoptsSub === 0) {
    const arg = list[optind - 1];
    if (arg === undefined || !arg.startsWith('-') || arg === '-') return finish('?', 1);
    if (arg === '--') {
      optind++;
      return finish('?', 1);
    }
    sh.getoptsSub = 1;
  }
  const arg = list[optind - 1];
  const ch = arg[sh.getoptsSub++];
  const advance = () => {
    if (sh.getoptsSub >= arg.length) {
      optind++;
      sh.getoptsSub = 0;
    }
  };
  const idx = ch === ':' ? -1 : optstring.indexOf(ch);
  if (idx < 0) {
    if (silent) sh.setVar('OPTARG', ch);
    else {
      io.err.write(`${sh.arg0}: illegal option -- ${ch}\n`);
      sh.unsetVar('OPTARG');
    }
    advance();
    return finish('?', 0);
  }
  if (optstring[idx + 1] === ':') {
    if (sh.getoptsSub < arg.length) {
      sh.setVar('OPTARG', arg.slice(sh.getoptsSub));
      optind++;
    } else if (optind < list.length) {
      sh.setVar('OPTARG', list[optind]);
      optind += 2;
    } else {
      optind++;
      sh.getoptsSub = 0;
      if (silent) {
        sh.setVar('OPTARG', ch);
        return finish(':', 0);
      }
      io.err.write(`${sh.arg0}: option requires an argument -- ${ch}\n`);
      sh.unsetVar('OPTARG');
      return finish('?', 0);
    }
    sh.getoptsSub = 0;
    return finish(ch, 0);
  }
  advance();
  return finish(ch, 0);
};

// ---------- test / [ ----------

class TestError extends Error {}

const TEST_UNARY = new Set(['-e', '-f', '-d', '-r', '-w', '-x', '-s', '-z', '-n', '-L', '-h', '-a', '-b', '-c', '-p', '-S', '-t', '-g', '-u', '-k', '-O', '-G', '-N', '-v']);
const TEST_BINARY = new Set(['=', '==', '!=', '<', '>', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-nt', '-ot', '-ef']);

function testInt(s: string): number {
  const t = s.trim();
  if (!/^[+-]?\d+$/.test(t)) throw new TestError(`${s}: integer expression expected`);
  return Number(t);
}

function testUnary(sh: Interp, op: string, a: string): boolean {
  if (op === '-z') return a === '';
  if (op === '-n') return a !== '';
  if (op === '-v') return sh.isSet(a);
  if (op === '-t') return false;
  return sh.fileTest(op, a);
}

function testBinary(sh: Interp, l: string, op: string, r: string): boolean {
  switch (op) {
    case '=':
    case '==':
      return l === r;
    case '!=':
      return l !== r;
    case '<':
      return l < r;
    case '>':
      return l > r;
    case '-nt':
    case '-ot': {
      const a = sh.fs.node(sh.abs(l));
      const b = sh.fs.node(sh.abs(r));
      return op === '-nt' ? !!a && (!b || a.mtime > b.mtime) : !!b && (!a || a.mtime < b.mtime);
    }
    case '-ef':
      return sh.abs(l) === sh.abs(r);
  }
  const a = testInt(l);
  const b = testInt(r);
  switch (op) {
    case '-eq': return a === b;
    case '-ne': return a !== b;
    case '-lt': return a < b;
    case '-le': return a <= b;
    case '-gt': return a > b;
    default: return a >= b;
  }
}

function testEval(sh: Interp, a: string[]): boolean {
  switch (a.length) {
    case 0:
      return false;
    case 1:
      return a[0] !== '';
    case 2:
      if (a[0] === '!') return a[1] === '';
      if (TEST_UNARY.has(a[0])) return testUnary(sh, a[0], a[1]);
      throw new TestError(`${a[0]}: unary operator expected`);
    case 3:
      if (TEST_BINARY.has(a[1])) return testBinary(sh, a[0], a[1], a[2]);
      if (a[1] === '-a') return a[0] !== '' && a[2] !== '';
      if (a[1] === '-o') return a[0] !== '' || a[2] !== '';
      if (a[0] === '!') return !testEval(sh, a.slice(1));
      if (a[0] === '(' && a[2] === ')') return a[1] !== '';
      throw new TestError(`${a[1]}: binary operator expected`);
    case 4:
      if (a[0] === '!') return !testEval(sh, a.slice(1));
      if (a[0] === '(' && a[3] === ')') return testEval(sh, a.slice(1, 3));
  }
  // allgemeiner Fall: -o / -a / ! / ( )
  let i = 0;
  const or = (): boolean => {
    let v = and();
    while (a[i] === '-o') {
      i++;
      const r = and();
      v = v || r;
    }
    return v;
  };
  const and = (): boolean => {
    let v = not();
    while (a[i] === '-a') {
      i++;
      const r = not();
      v = v && r;
    }
    return v;
  };
  const not = (): boolean => {
    if (a[i] === '!') {
      i++;
      return !not();
    }
    return prim();
  };
  const prim = (): boolean => {
    if (i >= a.length) throw new TestError('argument expected');
    if (a[i] === '(') {
      i++;
      const v = or();
      if (a[i] !== ')') throw new TestError("`)' expected");
      i++;
      return v;
    }
    if (TEST_UNARY.has(a[i]) && i + 1 < a.length) {
      const op = a[i];
      i += 2;
      return testUnary(sh, op, a[i - 1]);
    }
    if (i + 2 < a.length + 0 && TEST_BINARY.has(a[i + 1])) {
      i += 3;
      return testBinary(sh, a[i - 3], a[i - 2], a[i - 1]);
    }
    return a[i++] !== '';
  };
  const v = or();
  if (i < a.length) throw new TestError('too many arguments');
  return v;
}

const test: Builtin = (sh, args, io, name) => {
  if (name === '[') {
    if (args[args.length - 1] !== ']') {
      err(sh, io, name, "missing `]'");
      return 2;
    }
    args = args.slice(0, -1);
  }
  try {
    return testEval(sh, args) ? 0 : 1;
  } catch (e) {
    if (e instanceof TestError) {
      err(sh, io, name, e.message);
      return 2;
    }
    throw e;
  }
};

// ---------- Skripte ----------

function findSourceFile(sh: Interp, file: string): string | null {
  if (file.includes('/')) return sh.abs(file);
  for (const dir of (sh.getScalar('PATH') ?? '').split(':')) {
    const p = sh.abs((dir || '.') + '/' + file);
    if (sh.fs.isFile(p)) return p;
  }
  const p = sh.abs(file);
  return sh.fs.exists(p) ? p : null;
}

const source: Builtin = (sh, args, io, name) => {
  if (!args.length) {
    err(sh, io, name, 'filename argument required');
    return 2;
  }
  if (args[0] === '/dev/null') return 0;
  const path = findSourceFile(sh, args[0]);
  const node = path ? sh.fs.node(path) : undefined;
  if (!node) {
    sh.error(io, `${args[0]}: No such file or directory`);
    return 1;
  }
  if (node.kind === 'dir') {
    sh.error(io, `${args[0]}: is a directory`);
    return 1;
  }
  if (!canAccess(node, 4)) {
    sh.error(io, `${args[0]}: Permission denied`);
    return 1;
  }
  const savedParams = sh.params;
  const savedName = sh.scriptName;
  const savedLine = sh.line;
  if (args.length > 1) sh.params = args.slice(1);
  sh.sourceDepth++;
  sh.scriptName = args[0];
  try {
    return sh.runSource(node.content, io);
  } catch (e) {
    if (e instanceof ReturnSignal) return e.code;
    throw e;
  } finally {
    sh.sourceDepth--;
    sh.scriptName = savedName;
    sh.line = savedLine;
    if (args.length > 1) sh.params = savedParams;
  }
};

const evalB: Builtin = (sh, args, io) => sh.evalString(args.join(' '), io);

const bash: Builtin = (sh, args, io, name) => {
  const flags = { x: false, e: false, u: false, pipefail: false };
  let cmd: string | null = null;
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-c') {
      cmd = args[++i] ?? '';
      i++;
      break;
    }
    if (a === '-o' && args[i + 1] === 'pipefail') {
      flags.pipefail = true;
      i++;
      continue;
    }
    if (a === '--') {
      i++;
      break;
    }
    if (/^-[xeuvn]+$/.test(a)) {
      for (const c of a.slice(1)) if (c === 'x' || c === 'e' || c === 'u') flags[c] = true;
      continue;
    }
    if (/^--/.test(a)) continue;
    break;
  }
  const rest = args.slice(i);
  let src: string;
  let script: string;
  let params: string[];
  if (cmd !== null) {
    src = cmd;
    script = rest[0] ?? name;
    params = rest.slice(1);
  } else if (rest.length) {
    const file = rest[0];
    const node = sh.fs.lookup(sh.abs(file));
    if (typeof node === 'string') {
      io.err.write(`${name}: ${file}: No such file or directory\n`);
      return 127;
    }
    if (node.kind === 'dir') {
      io.err.write(`${name}: ${file}: Is a directory\n`);
      return 126;
    }
    if (!canAccess(node, 4)) {
      io.err.write(`${name}: ${file}: Permission denied\n`);
      return 126;
    }
    src = node.content;
    script = file;
    params = rest.slice(1);
  } else {
    src = io.in.readAll();
    script = name;
    params = [];
  }
  const c = sh.childShell();
  c.scriptName = cmd !== null ? (rest[0] ?? name) : script;
  c.arg0 = script;
  c.params = params;
  c.opts.x = flags.x;
  c.opts.e = flags.e;
  c.opts.u = flags.u;
  c.opts.pipefail = flags.pipefail;
  return c.runAsScript(src, io);
};

// ---------- Info ----------

function typeOf(sh: Interp, n: string): { kind: 'alias' | 'keyword' | 'function' | 'builtin' | 'file'; path?: string } | null {
  if ((sh.interactive || sh.shopt.has('expand_aliases')) && sh.aliases.has(n)) return { kind: 'alias', path: sh.aliases.get(n) };
  if (KEYWORDS.has(n)) return { kind: 'keyword' };
  if (sh.funcs.has(n)) return { kind: 'function' };
  if (BUILTINS[n]) return { kind: 'builtin' };
  if (n.includes('/')) return sh.fs.isExecutable(sh.abs(n)) ? { kind: 'file', path: n } : null;
  const p = sh.lookupPath(n);
  return p ? { kind: 'file', path: p.path } : null;
}

const type: Builtin = (sh, args, io, name) => {
  let tOnly = false;
  let pOnly = false;
  let status = 0;
  for (const a of args) {
    if (a === '-t') {
      tOnly = true;
      continue;
    }
    if (a === '-p' || a === '-P') {
      pOnly = true;
      continue;
    }
    if (a === '-a') continue;
    const t = typeOf(sh, a);
    if (!t) {
      if (!tOnly && !pOnly) err(sh, io, name, `${a}: not found`);
      status = 1;
      continue;
    }
    if (tOnly) io.out.write(t.kind + '\n');
    else if (pOnly) {
      if (t.kind === 'file') io.out.write(t.path + '\n');
    } else if (t.kind === 'alias') io.out.write(`${a} is aliased to \`${t.path}'\n`);
    else if (t.kind === 'keyword') io.out.write(`${a} is a shell keyword\n`);
    else if (t.kind === 'function') io.out.write(`${a} is a function\n` + formatFunction(a, sh.funcs.get(a)));
    else if (t.kind === 'builtin') io.out.write(`${a} is a shell builtin\n`);
    else io.out.write(`${a} is ${t.path}\n`);
  }
  return status;
};

const command: Builtin = (sh, args, io) => {
  let i = 0;
  let mode: 'v' | 'V' | null = null;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    if (args[i] === '-v') mode = 'v';
    else if (args[i] === '-V') mode = 'V';
    else if (args[i] === '--') {
      i++;
      break;
    }
  }
  const rest = args.slice(i);
  if (!rest.length) return 0;
  if (mode) {
    let status = 0;
    for (const n of rest) {
      const t = typeOf(sh, n);
      if (!t) {
        if (mode === 'V') sh.error(io, `command: ${n}: not found`);
        status = 1;
        continue;
      }
      if (t.kind === 'alias') io.out.write(mode === 'v' ? `alias ${n}='${t.path}'\n` : `${n} is aliased to \`${t.path}'\n`);
      else if (mode === 'v') io.out.write((t.kind === 'file' ? t.path : n) + '\n');
      else io.out.write(t.kind === 'file' ? `${n} is ${t.path}\n` : t.kind === 'function' ? `${n} is a function\n` + formatFunction(n, sh.funcs.get(n)) : `${n} is a shell ${t.kind}\n`);
    }
    return status;
  }
  return sh.dispatch(rest, io, [], true);
};

const history: Builtin = (sh, args, io) => {
  if (args[0] === '-c') {
    sh.rt.history.length = 0;
    return 0;
  }
  const h = sh.rt.history;
  const n = args[0] && /^\d+$/.test(args[0]) ? Number(args[0]) : h.length;
  h.slice(Math.max(0, h.length - n)).forEach((line, k, arr) => {
    io.out.write(`${String(h.length - arr.length + k + 1).padStart(5)}  ${line}\n`);
  });
  return 0;
};

const HELP = `Übungs-Shell (Bash-Teilmenge) – verfügbare Befehle:

Shell-Befehle:  cd pwd echo printf read export unset local declare readonly
                set shift source . eval exit return break continue test [ [[ ]]
                let getopts mapfile readarray trap type command history help
                alias unalias exec kill umask shopt time select
Programme:      ls cat mkdir rmdir touch rm cp mv chmod find grep sed awk cut
                sort uniq wc head tail tr tee rev seq date sleep basename dirname
                nl paste whoami hostname id uname env printenv which xargs clear bash sh
Syntax:         Variablen, Arrays, if/elif/else, for, while, until, case, Funktionen,
                Pipes |, Umleitungen > >> < 2> &> <<EOF <<<, $(…), $((…)), Globs * ? [ ]
`;

const help: Builtin = (_sh, _args, io) => {
  io.out.write(HELP);
  return 0;
};

const trap: Builtin = (sh, args, io, name) => {
  if (!args.length || args[0] === '-p') {
    for (const [sig, cmd] of sh.traps) io.out.write(`trap -- ${sq(cmd)} ${sig}\n`);
    return 0;
  }
  if (args[0] === '-l') {
    io.out.write(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\n');
    return 0;
  }
  if (args.length === 1) {
    err(sh, io, name, 'usage: trap [-lp] [[arg] signal_spec ...]');
    return 2;
  }
  const [action, ...sigs] = args;
  for (let s of sigs) {
    s = s.toUpperCase().replace(/^SIG/, '');
    if (s === '0') s = 'EXIT';
    if (action === '-') sh.traps.delete(s);
    else sh.traps.set(s, action);
  }
  return 0;
};

const noop: Builtin = () => 0;

const kill: Builtin = (sh, args, io, name) => {
  if (args[0] === '-l' || args[0] === '-L') {
    io.out.write(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\n');
    return 0;
  }
  const targets = args.filter((a, i) => !(a.startsWith('-') && i === 0) && !(i === 1 && args[0] === '-s'));
  if (!targets.length) {
    err(sh, io, name, 'usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]');
    return 2;
  }
  let status = 0;
  for (const t of targets) {
    if (/^-?\d+$/.test(t)) err(sh, io, name, `(${t}) - No such process`);
    else if (t.startsWith('%')) err(sh, io, name, `${t}: no such job`);
    else err(sh, io, name, `${t}: arguments must be process or job IDs`);
    status = 1;
  }
  return status;
};

const umask: Builtin = (sh, args, io, name) => {
  if (!args.length) {
    io.out.write('0022\n');
    return 0;
  }
  if (args[0] === '-S') {
    io.out.write('u=rwx,g=rx,o=rx\n');
    return 0;
  }
  if (!/^[0-7]{1,4}$/.test(args[0])) {
    err(sh, io, name, `${args[0]}: octal number out of range`);
    return 1;
  }
  return 0;
};

/** exec mit Befehl: Befehl ausführen, danach endet die Shell. (Ohne Befehl: siehe Interp.runSimple.) */
const exec: Builtin = (sh, args, io) => {
  if (!args.length) return 0;
  throw new ExitSignal(sh.dispatch(args, io, [], true));
};

const SHOPT_NAMES = ['dotglob', 'expand_aliases', 'extglob', 'failglob', 'globstar', 'lastpipe', 'nocaseglob', 'nocasematch', 'nullglob'];

const shopt: Builtin = (sh, args, io, name) => {
  let mode: 's' | 'u' | 'q' | null = null;
  const names: string[] = [];
  for (const a of args) {
    if (/^-[suqp]+$/.test(a)) {
      for (const c of a.slice(1)) if (c !== 'p') mode = mode === 'q' ? 'q' : (c as 's' | 'u' | 'q');
    } else names.push(a);
  }
  // extglob ist hier immer aktiv
  const isOn = (n: string) => n === 'extglob' || sh.shopt.has(n) || (n === 'expand_aliases' && sh.interactive);
  let status = 0;
  for (const n of names) {
    if (!SHOPT_NAMES.includes(n)) {
      err(sh, io, name, `${n}: invalid shell option name`);
      status = 1;
    }
  }
  if (status) return status;
  if (mode === 's' || mode === 'u') {
    if (!names.length) {
      for (const n of SHOPT_NAMES) if (isOn(n) === (mode === 's')) io.out.write(`${n.padEnd(15)}\t${mode === 's' ? 'on' : 'off'}\n`);
      return 0;
    }
    for (const n of names) {
      if (mode === 's') sh.shopt.add(n);
      else sh.shopt.delete(n);
    }
    return 0;
  }
  const list = names.length ? names : SHOPT_NAMES;
  if (mode === 'q') return list.every(isOn) ? 0 : 1;
  for (const n of list) io.out.write(`${n.padEnd(15)}\t${isOn(n) ? 'on' : 'off'}\n`);
  return list.every(isOn) ? 0 : 1;
};

const alias: Builtin = (sh, args, io, name) => {
  let status = 0;
  const show = (n: string) => io.out.write(`alias ${n}='${sh.aliases.get(n)!.replace(/'/g, "'\\''")}'\n`);
  if (!args.length || (args.length === 1 && args[0] === '-p')) {
    for (const n of [...sh.aliases.keys()].sort()) show(n);
    return 0;
  }
  for (const a of args) {
    const i = a.indexOf('=');
    if (i > 0) sh.aliases.set(a.slice(0, i), a.slice(i + 1));
    else if (sh.aliases.has(a)) show(a);
    else {
      err(sh, io, name, `${a}: not found`);
      status = 1;
    }
  }
  return status;
};

const unalias: Builtin = (sh, args, io, name) => {
  let status = 0;
  for (const a of args) {
    if (a === '-a') sh.aliases.clear();
    else if (!sh.aliases.delete(a)) {
      err(sh, io, name, `${a}: not found`);
      status = 1;
    }
  }
  return status;
};

export const BUILTINS: Record<string, Builtin> = {
  echo,
  printf,
  cd,
  pwd,
  true: noop,
  false: () => 1,
  ':': noop,
  exit,
  return: ret,
  break: loopCtl('break'),
  continue: loopCtl('continue'),
  unset,
  shift,
  set,
  let: letB,
  read,
  mapfile,
  readarray: mapfile,
  getopts,
  test,
  '[': test,
  source,
  '.': source,
  eval: evalB,
  bash,
  sh: bash,
  type,
  command,
  history,
  help,
  trap,
  wait: noop,
  jobs: noop,
  kill,
  umask,
  exec,
  alias,
  unalias,
  shopt,
  local: (sh, args, io, name) => runDecl(sh, name, args, io),
  declare: (sh, args, io, name) => runDecl(sh, name, args, io),
  typeset: (sh, args, io, name) => runDecl(sh, name, args, io),
  export: (sh, args, io, name) => runDecl(sh, name, args, io),
  readonly: (sh, args, io, name) => runDecl(sh, name, args, io),
};
