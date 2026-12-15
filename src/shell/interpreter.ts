import { HOME, USER } from './api';
import type { Assign, CondExpr, ListNode, Node, Redir, Word, WordPart } from './ast';
import { ArithError, evalArith, type ArithHost } from './arith';
import { BUILTINS, runDecl, type DeclArg } from './builtins';
import { COMMANDS } from './commands';
import type { CmdCtx, Command } from './commands/types';
import {
  expandAssignValue,
  expandPattern,
  expandRegex,
  expandString,
  expandTemplate,
  expandWords,
  ExpansionFailure,
} from './expand';
import { canAccess, FsError, pathDirname, type MemFS } from './fs';
import {
  AbortSignal,
  BreakSignal,
  ContinueSignal,
  ExitSignal,
  FatalError,
  Input,
  LOOP_ABORT,
  MAX_OUTPUT,
  NULL_SINK,
  ReturnSignal,
  StringSink,
  type IO,
  type Sink,
} from './io';
import { ASSIGN_RE, DECL_BUILTINS, Parser, ShellSyntaxError, parseTemplate } from './parser';
import { globMatch, posixToJs } from './pattern';

export const MAX_STEPS = 200_000;

export interface Var {
  value?: string;
  arr?: Map<string, string>;
  assoc?: boolean;
  exported?: boolean;
  readonly?: boolean;
  integer?: boolean;
}

export class VarError extends Error {}

/** Gemeinsamer Zustand aller (Sub-)Shells einer Sitzung. */
export class Runtime {
  steps = 0;
  rng = 12345;
  history: string[] = [];
  clearRequested = false;
  pidCounter = 4242;
  constructor(
    readonly fs: MemFS,
    readonly now: () => Date,
  ) {}
}

/** Befehle, die es zusätzlich als Datei in /usr/bin gibt (für which/type). */
const ALSO_IN_BIN = new Set(['echo', 'printf', 'true', 'false', 'test', '[', 'pwd', 'bash', 'sh', 'kill']);
export const KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'case', 'esac', 'for', 'while', 'until', 'do', 'done', 'in', 'function', '{', '}', '!', '[[', ']]', 'time', 'select',
]);

function traceQuote(s: string): string {
  if (s === '') return "''";
  if (/^[\w@%+=:,./-]+$/.test(s)) return s;
  if (/[\x00-\x1f\x7f]/.test(s)) {
    const esc: Record<string, string> = { '\t': '\\t', '\n': '\\n', '\r': '\\r', '\x1b': '\\E', '\x07': '\\a', '\b': '\\b', '\f': '\\f', '\v': '\\v', "'": "\\'", '\\': '\\\\' };
    return "$'" + s.replace(/[\x00-\x1f\x7f'\\]/g, (c) => esc[c] ?? '\\' + c.charCodeAt(0).toString(8).padStart(3, '0')) + "'";
  }
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

/** Wert einer Zuweisung in der set -x-Ausgabe (leer bleibt leer). */
function traceValue(s: string): string {
  return s === '' ? '' : traceQuote(s);
}

function cloneVar(v: Var): Var {
  return { ...v, arr: v.arr ? new Map(v.arr) : undefined };
}

function cloneScope(m: Map<string, Var>): Map<string, Var> {
  const out = new Map<string, Var>();
  for (const [k, v] of m) out.set(k, cloneVar(v));
  return out;
}

const heredocCache = new WeakMap<Redir, WordPart[]>();
/** Quelltext von Funktionskörpern (für declare -f / type). */
export const FUNC_SRC = new WeakMap<Node, string>();

/** Funktionsdefinition ungefähr so, wie Bash sie mit declare -f ausgibt. */
export function formatFunction(name: string, body: Node | undefined): string {
  const src = body ? FUNC_SRC.get(body)?.trim() : undefined;
  if (src === undefined) return `${name} () \n{ \n    :\n}\n`;
  if (!(src.startsWith('{') && src.endsWith('}'))) return `${name} () \n${src}\n`;
  const lines = src
    .slice(1, -1)
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => l.trim());
  const ind = Math.min(...lines.map((l) => /^\s*/.exec(l)![0].length));
  return `${name} () \n{ \n${lines.map((l) => '    ' + l.slice(ind).replace(/\s*;$/, '')).join('\n')}\n}\n`;
}

export class Interp implements ArithHost {
  globals = new Map<string, Var>();
  scopes: Map<string, Var>[] = [];
  funcs = new Map<string, Node>();
  cwd = HOME;
  opts = { e: false, u: false, x: false, f: false, pipefail: false };
  params: string[] = [];
  arg0 = 'bash';
  status = 0;
  /** Name für Fehlermeldungen (skript.sh: line 3: …) */
  scriptName = 'bash';
  interactive = false;
  funcScopeIdx: number[] = [];
  getoptsLast = 1;
  line = 0;
  traps = new Map<string, string>();
  suppress = 0;
  lastExempt = false;
  loopDepth = 0;
  sourceDepth = 0;
  funcNames: string[] = [];
  pid: number;
  pipestatus: number[] = [0];
  getoptsSub = 0;
  lastSubStatus: number | null = null;
  procSubs: { path: string; dir: '<' | '>'; node: ListNode; io: IO }[] = [];
  aliases = new Map<string, string>();
  private aliasActive = new Set<string>();
  /** Mit shopt -s gesetzte Optionen. */
  shopt = new Set<string>();
  private inErrTrap = false;
  traceDepth = 0;
  io: IO;

  constructor(
    readonly rt: Runtime,
    readonly fs: MemFS,
  ) {
    this.pid = rt.pidCounter;
    this.io = { in: new Input(''), out: NULL_SINK, err: NULL_SINK };
  }

  get nounset(): boolean {
    return this.opts.u;
  }

  // ---------- Hilfen ----------

  abs(p: string): string {
    if (p === '~' || p.startsWith('~/')) p = (this.getScalar('HOME') ?? HOME) + p.slice(1);
    return this.fs.resolve(p, this.cwd);
  }

  /** Präfix der set -x-Ausgabe: + je Verschachtelungsebene (Befehlsersetzung). */
  ps4(): string {
    return '+'.repeat(this.traceDepth + 1) + ' ';
  }

  errPrefix(): string {
    return this.interactive && this.sourceDepth === 0 ? 'bash: ' : `${this.scriptName}: line ${this.line}: `;
  }

  error(io: IO, msg: string): void {
    io.err.write(this.errPrefix() + msg + '\n');
  }

  tick(): void {
    if (++this.rt.steps > MAX_STEPS) throw new AbortSignal(LOOP_ABORT);
  }

  now(): Date {
    return this.rt.now();
  }

  // ---------- Variablen ----------

  findVar(name: string): Var | undefined {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const v = this.scopes[i].get(name);
      if (v) return v;
    }
    return this.globals.get(name);
  }

  private nextRandom(): number {
    this.rt.rng = (this.rt.rng * 1103515245 + 12345) & 0x7fffffff;
    return (this.rt.rng >> 16) & 0x7fff;
  }

  getScalar(name: string): string | undefined {
    if (/^\d+$/.test(name)) {
      const n = Number(name);
      return n === 0 ? this.arg0 : this.params[n - 1];
    }
    switch (name) {
      case '?':
        return String(this.status);
      case '#':
        return String(this.params.length);
      case '$':
        return String(this.pid);
      case '!':
        return undefined;
      case '-':
        return (this.opts.e ? 'e' : '') + 'hB' + (this.opts.u ? 'u' : '') + (this.opts.x ? 'x' : '') + (this.interactive ? 'i' : '');
      case '@':
      case '*':
        return this.params.join(' ');
      case 'RANDOM':
        return String(this.nextRandom());
      case 'LINENO':
        return String(this.line);
      case 'SECONDS':
        return '0';
      case 'BASHPID':
        return String(this.pid);
      case 'EPOCHSECONDS':
        return String(Math.floor(this.now().getTime() / 1000));
      case 'FUNCNAME':
        return this.funcNames.length ? this.funcNames[this.funcNames.length - 1] : undefined;
      case 'PIPESTATUS':
        return String(this.pipestatus[0]);
      case 'BASH_SOURCE':
        return this.arrayValues(name)[0];
    }
    const v = this.findVar(name);
    if (!v) return undefined;
    if (v.arr) return v.arr.get('0');
    return v.value;
  }

  isSet(name: string): boolean {
    const m = /^([A-Za-z_]\w*)\[(.*)\]$/.exec(name);
    if (m) return this.getElemT(m[1], [{ t: 'lit', v: m[2] }]) !== undefined;
    return this.getScalar(name) !== undefined;
  }

  private sortedKeys(v: Var): string[] {
    const keys = [...v.arr!.keys()];
    if (!v.assoc) keys.sort((a, b) => Number(a) - Number(b));
    return keys;
  }

  arrayValues(name: string): string[] {
    if (name === 'FUNCNAME') return [...this.funcNames].reverse();
    if (name === 'PIPESTATUS') return this.pipestatus.map(String);
    if (name === 'BASH_SOURCE') return this.interactive && this.sourceDepth === 0 ? [] : [this.scriptName];
    const v = this.findVar(name);
    if (!v) return [];
    if (v.arr) return this.sortedKeys(v).map((k) => v.arr!.get(k)!);
    return v.value === undefined ? [] : [v.value];
  }

  arrayKeys(name: string): string[] {
    const v = this.findVar(name);
    if (!v) return [];
    if (v.arr) return this.sortedKeys(v);
    return v.value === undefined ? [] : ['0'];
  }

  /** Index-Schlüssel aus einem Subskript-Template (arithmetisch bei indizierten Arrays). */
  indexKey(name: string, tpl: WordPart[]): string {
    const v = this.findVar(name);
    const raw = expandTemplate(this, tpl);
    if (v?.assoc) return raw;
    let n = this.arithExpand(raw);
    if (n < 0) {
      const keys = v?.arr ? this.sortedKeys(v) : v?.value !== undefined ? ['0'] : [];
      const len = keys.length ? Number(keys[keys.length - 1]) + 1 : 0;
      n += len;
      if (n < 0) throw new ExpansionFailure(`${name}[${raw}]: bad array subscript`);
    }
    return String(n);
  }

  getElemT(name: string, tpl: WordPart[]): string | undefined {
    if (name === 'FUNCNAME' || name === 'PIPESTATUS' || name === 'BASH_SOURCE' || name === 'BASH_REMATCH' || this.findVar(name)) {
      const key = this.indexKey(name, tpl);
      return this.getElem(name, key);
    }
    this.indexKey(name, tpl);
    return undefined;
  }

  getElem(name: string, key: string): string | undefined {
    if (name === 'FUNCNAME' || name === 'PIPESTATUS' || name === 'BASH_SOURCE') return this.arrayValues(name)[Number(key)];
    const v = this.findVar(name);
    if (!v) return undefined;
    if (v.arr) return v.arr.get(key);
    return key === '0' ? v.value : undefined;
  }

  /** Ziel-Variable für eine Zuweisung (sucht vorhandene, sonst global). */
  private targetVar(name: string, create = true): Var | undefined {
    let v = this.findVar(name);
    if (v?.readonly) throw new VarError(`${name}: readonly variable`);
    if (!v && create) {
      v = {};
      this.globals.set(name, v);
    }
    return v;
  }

  private intValue(v: Var, value: string, old: string | undefined, append: boolean): string {
    if (!v.integer) return append ? (old ?? '') + value : value;
    const n = this.arithExpand(value);
    return String(append ? this.arithExpand(old ?? '0') + n : n);
  }

  setVar(name: string, value: string, append = false): void {
    if (name === 'RANDOM') {
      this.rt.rng = Number(value) || 0;
      return;
    }
    const v = this.targetVar(name)!;
    if (v.arr) {
      v.arr.set('0', this.intValue(v, value, v.arr.get('0'), append));
      return;
    }
    v.value = this.intValue(v, value, v.value, append);
  }

  setElem(name: string, key: string, value: string, append = false): void {
    const v = this.targetVar(name)!;
    if (!v.arr) {
      v.arr = new Map();
      if (v.value !== undefined) v.arr.set('0', v.value);
      v.value = undefined;
    }
    v.arr.set(key, this.intValue(v, value, v.arr.get(key), append));
  }

  setArray(name: string, values: string[], append = false, target?: Var): void {
    const v = target ?? this.targetVar(name)!;
    if (!append || !v.arr) {
      v.arr = new Map();
      if (append && v.value !== undefined) v.arr.set('0', v.value);
      v.value = undefined;
    }
    if (v.assoc) {
      for (const item of values) {
        const m = /^\[(.*?)\]=(.*)$/s.exec(item);
        if (m) v.arr.set(m[1], m[2]);
      }
      return;
    }
    let next = 0;
    for (const k of v.arr.keys()) next = Math.max(next, Number(k) + 1);
    for (const item of values) {
      const m = /^\[(.+?)\]=(.*)$/s.exec(item);
      if (m) {
        next = this.arithExpand(m[1]);
        v.arr.set(String(next), m[2]);
      } else v.arr.set(String(next), item);
      next++;
    }
  }

  /** Für ${x:=wert} */
  assignParam(name: string, index: WordPart[] | undefined, val: string): void {
    try {
      if (index) this.setElem(name, this.indexKey(name, index), val);
      else this.setVar(name, val);
    } catch (e) {
      if (e instanceof VarError) throw new ExpansionFailure(e.message);
      throw e;
    }
  }

  unsetVar(name: string): void {
    const m = /^([A-Za-z_]\w*)\[(.*)\]$/.exec(name);
    if (m) {
      const v = this.findVar(m[1]);
      if (v?.readonly) throw new VarError(`${m[1]}: cannot unset: readonly variable`);
      if (v?.arr) v.arr.delete(this.indexKey(m[1], [{ t: 'lit', v: m[2] }]));
      else if (v && this.indexKey(m[1], [{ t: 'lit', v: m[2] }]) === '0') v.value = undefined;
      return;
    }
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const v = this.scopes[i].get(name);
      if (v) {
        if (v.readonly) throw new VarError(`${name}: cannot unset: readonly variable`);
        this.scopes[i].delete(name);
        return;
      }
    }
    const g = this.globals.get(name);
    if (g?.readonly) throw new VarError(`${name}: cannot unset: readonly variable`);
    this.globals.delete(name);
  }

  /** ArithHost */
  get(name: string, index?: number): string | undefined {
    return index === undefined ? this.getScalar(name) : this.getElem(name, String(index));
  }
  set(name: string, value: string, index?: number): void {
    if (index === undefined) this.setVar(name, value);
    else this.setElem(name, String(index), value);
  }

  /** $(( )) – Fehler sind fatal für die Expansion. */
  arithExpand(expr: string): number {
    try {
      return evalArith(expr, this);
    } catch (e) {
      if (e instanceof ArithError) throw new ExpansionFailure(`${expr.trim()}: ${e.message}`);
      if (e instanceof VarError) throw new ExpansionFailure(e.message);
      throw e;
    }
  }

  /** (( )) und let – Fehler liefern Status 1 statt Abbruch. */
  arithCommand(expr: string, io: IO, label = '(('): number | null {
    try {
      return evalArith(expr, this);
    } catch (e) {
      if (e instanceof ArithError) {
        this.error(io, `${label}: ${expr.trim()}: ${e.message}`);
        return null;
      }
      if (e instanceof VarError) {
        this.error(io, e.message);
        return null;
      }
      throw e;
    }
  }

  exportedEnv(): Map<string, string> {
    const out = new Map<string, string>();
    const add = (m: Map<string, Var>) => {
      for (const [k, v] of m) {
        if (!v.exported) continue;
        const val = v.arr ? undefined : v.value;
        if (val === undefined) out.delete(k);
        else out.set(k, val);
      }
    };
    add(this.globals);
    for (const s of this.scopes) add(s);
    return out;
  }

  // ---------- Shells erzeugen ----------

  fork(): Interp {
    const c = new Interp(this.rt, this.fs);
    c.globals = cloneScope(this.globals);
    c.scopes = this.scopes.map(cloneScope);
    c.funcs = new Map(this.funcs);
    c.aliases = new Map(this.aliases);
    c.shopt = new Set(this.shopt);
    c.traceDepth = this.traceDepth;
    c.cwd = this.cwd;
    c.opts = { ...this.opts };
    c.params = [...this.params];
    c.arg0 = this.arg0;
    c.status = this.status;
    c.scriptName = this.scriptName;
    c.interactive = this.interactive;
    c.funcScopeIdx = [...this.funcScopeIdx];
    c.line = this.line;
    c.suppress = this.suppress;
    c.loopDepth = this.loopDepth;
    c.sourceDepth = this.sourceDepth;
    c.funcNames = [...this.funcNames];
    c.pid = this.pid;
    c.io = this.io;
    return c;
  }

  /** Neuer Kindprozess (Skript): nur exportierte Variablen werden übernommen. */
  childShell(): Interp {
    const c = new Interp(this.rt, this.fs);
    for (const [k, v] of this.exportedEnv()) c.globals.set(k, { value: v, exported: true });
    c.initShellVars();
    c.cwd = this.cwd;
    c.globals.set('PWD', { value: this.cwd, exported: true });
    c.pid = ++this.rt.pidCounter;
    c.scriptName = 'bash';
    return c;
  }

  initShellVars(): void {
    const defs: Record<string, string> = {
      BASH: '/bin/bash',
      BASH_VERSION: '5.2.21(1)-release',
      UID: '1000',
      EUID: '1000',
      PPID: '1',
      OSTYPE: 'linux-gnu',
      HOSTTYPE: 'x86_64',
      OPTIND: '1',
    };
    for (const [k, v] of Object.entries(defs)) if (!this.globals.has(k)) this.globals.set(k, { value: v });
    for (const k of ['UID', 'EUID', 'PPID']) this.globals.get(k)!.readonly = true;
  }

  // ---------- Quelltext ausführen ----------

  runSource(src: string, io: IO, lineBase = 0): number {
    const p = new Parser(src, 0, lineBase);
    for (;;) {
      let items: Node[] | null;
      try {
        items = p.parseLine();
      } catch (e) {
        if (e instanceof ShellSyntaxError) {
          this.line = e.line;
          this.error(io, e.message);
          this.status = 2;
          if (!this.interactive) throw new ExitSignal(2);
          return 2;
        }
        throw e;
      }
      for (const w of p.warnings) {
        this.line = w.line;
        this.error(io, w.msg);
      }
      p.warnings = [];
      if (!items) break;
      try {
        this.runItems(items, io);
      } catch (e) {
        if (!(e instanceof FatalError)) throw e;
        this.status = e.code;
        if (!this.interactive) throw new ExitSignal(e.code);
      }
    }
    return this.status;
  }

  /** Als Skript ausführen (exit beendet, EXIT-Trap läuft). */
  runAsScript(src: string, io: IO): number {
    let st: number;
    try {
      st = this.runSource(src, io);
    } catch (e) {
      if (e instanceof ExitSignal) st = e.code;
      else throw e;
    }
    this.status = st;
    return this.runExitTrap(io, st);
  }

  runExitTrap(io: IO, st: number): number {
    const trap = this.traps.get('EXIT');
    if (trap === undefined) return st;
    this.traps.delete('EXIT');
    try {
      this.status = st;
      this.runSource(trap, io);
    } catch (e) {
      if (e instanceof ExitSignal) return e.code;
      throw e;
    }
    return st;
  }

  /** eval / Traps: Fehler wie Syntaxfehler liefern Status 2, beenden aber nicht. */
  evalString(src: string, io: IO): number {
    let list: ListNode;
    try {
      list = new Parser(src, 0, this.line - 1).parseAll();
    } catch (e) {
      if (e instanceof ShellSyntaxError) {
        const prefix = this.interactive && this.sourceDepth === 0 ? 'bash' : this.scriptName;
        io.err.write(`${prefix}: eval: line ${e.line}: ${e.message}\n`);
        return 2;
      }
      throw e;
    }
    if (!list.items.length) return 0;
    return this.runItems(list.items, io);
  }

  runItems(items: Node[], io: IO): number {
    let st = 0;
    for (const it of items) {
      st = this.runAndOr(it, io);
      this.status = st;
      if (st !== 0 && this.suppress === 0 && !this.lastExempt) {
        const errTrap = this.traps.get('ERR');
        if (errTrap && !this.inErrTrap && !this.funcNames.length) {
          this.inErrTrap = true;
          try {
            this.evalString(errTrap, io);
          } finally {
            this.inErrTrap = false;
            this.status = st;
          }
        }
        if (this.opts.e) throw new ExitSignal(st);
      }
    }
    return st;
  }

  private runAndOr(node: Node, io: IO): number {
    if (node.t !== 'andor') {
      const st = this.run(node, io);
      this.lastExempt = node.t === 'pipeline' && node.neg;
      if (node.t !== 'pipeline') this.pipestatus = [st];
      return st;
    }
    let st: number;
    this.suppress++;
    try {
      st = this.run(node.first, io);
    } finally {
      this.suppress--;
    }
    this.status = st;
    let lastIdx = -1;
    node.rest.forEach((r, i) => {
      if ((r.op === '&&') !== (st === 0)) return;
      const isLast = i === node.rest.length - 1;
      if (!isLast) this.suppress++;
      try {
        st = this.run(r.node, io);
      } finally {
        if (!isLast) this.suppress--;
      }
      this.status = st;
      lastIdx = i;
    });
    const lastNode = node.rest[node.rest.length - 1].node;
    this.lastExempt = lastIdx !== node.rest.length - 1 || (lastNode.t === 'pipeline' && lastNode.neg);
    return st;
  }

  run(node: Node, io: IO): number {
    const prevIO = this.io;
    const procSubs = this.procSubs.length;
    this.io = io;
    try {
      return this.runNode(node, io);
    } catch (e) {
      if (e instanceof ExpansionFailure) {
        this.error(io, e.message);
        throw new FatalError(1);
      }
      if (e instanceof FsError) {
        this.error(io, `${e.path}: ${e.message}`);
        return 1;
      }
      throw e;
    } finally {
      this.io = prevIO;
      if (this.procSubs.length > procSubs) this.finishProcSubs(procSubs);
    }
  }

  private withRedirs(redirs: Redir[], io: IO, fn: (io: IO) => number): number {
    if (!redirs.length) return fn(io);
    const io2 = this.redirect(redirs, io);
    if (!io2) return 1;
    return fn(io2);
  }

  private cond(list: ListNode, io: IO): number {
    this.suppress++;
    try {
      return this.runItems(list.items, io);
    } finally {
      this.suppress--;
    }
  }

  /** Führt einen Schleifenkörper aus; liefert 'break' / 'continue' oder Status. */
  private loopBody(body: ListNode, io: IO): number | 'break' {
    try {
      return this.runItems(body.items, io);
    } catch (e) {
      if (e instanceof BreakSignal) {
        if (--e.n > 0) throw e;
        return 'break';
      }
      if (e instanceof ContinueSignal) {
        if (--e.n > 0) throw e;
        return 0;
      }
      throw e;
    }
  }

  private runNode(node: Node, io: IO): number {
    switch (node.t) {
      case 'list':
        return this.runItems(node.items, io);
      case 'andor':
        return this.runAndOr(node, io);
      case 'simple':
        return this.runSimple(node, io);
      case 'pipeline':
        return this.runPipeline(node, io);
      case 'group':
        return this.withRedirs(node.redirs, io, (io2) => this.runItems(node.body.items, io2));
      case 'subshell':
        return this.withRedirs(node.redirs, io, (io2) => {
          const sub = this.fork();
          try {
            return sub.runItems(node.body.items, io2);
          } catch (e) {
            return this.subshellCatch(e, sub);
          }
        });
      case 'if':
        return this.withRedirs(node.redirs, io, (io2) => {
          for (const c of node.clauses) if (this.cond(c.cond, io2) === 0) return this.runItems(c.body.items, io2);
          if (node.else) return this.runItems(node.else.items, io2);
          return 0;
        });
      case 'loop':
        return this.withRedirs(node.redirs, io, (io2) => {
          let st = 0;
          this.loopDepth++;
          try {
            for (;;) {
              this.tick();
              const c = this.cond(node.cond, io2);
              if ((c === 0) === node.until) break;
              const r = this.loopBody(node.body, io2);
              if (r === 'break') {
                st = 0;
                break;
              }
              st = r;
            }
          } finally {
            this.loopDepth--;
          }
          return st;
        });
      case 'for':
        return this.withRedirs(node.redirs, io, (io2) => {
          this.line = node.line;
          const words = node.words ? expandWords(this, node.words) : [...this.params];
          if (node.select) return this.runSelect(node.name, words, node.body, io2);
          let st = 0;
          this.loopDepth++;
          try {
            for (const w of words) {
              this.tick();
              if (this.opts.x) io2.err.write(`${this.ps4()}for ${node.name} in ${words.map(traceQuote).join(' ')}\n`);
              try {
                this.setVar(node.name, w);
              } catch (e) {
                if (!(e instanceof VarError)) throw e;
                this.error(io2, e.message);
                return 1;
              }
              const r = this.loopBody(node.body, io2);
              if (r === 'break') {
                st = 0;
                break;
              }
              st = r;
            }
          } finally {
            this.loopDepth--;
          }
          return st;
        });
      case 'cfor':
        return this.withRedirs(node.redirs, io, (io2) => {
          this.line = node.line;
          const ar = (parts: WordPart[]) => {
            const v = this.arithCommand(expandTemplate(this, parts), io2);
            if (v === null) throw new FatalError(1);
            return v;
          };
          let st = 0;
          this.loopDepth++;
          try {
            for (ar(node.init); ; ar(node.step)) {
              this.tick();
              if (node.cond.length && ar(node.cond) === 0) break;
              const r = this.loopBody(node.body, io2);
              if (r === 'break') {
                st = 0;
                break;
              }
              st = r;
            }
          } finally {
            this.loopDepth--;
          }
          return st;
        });
      case 'case':
        return this.withRedirs(node.redirs, io, (io2) => {
          this.line = node.line;
          const w = expandString(this, node.word);
          let st = 0;
          for (let i = 0; i < node.items.length; i++) {
            const it = node.items[i];
            const nocase = this.shopt.has('nocasematch');
            if (!it.pats.some((p) => globMatch(expandPattern(this, p), w, nocase))) continue;
            let j = i;
            st = this.runItems(node.items[j].body.items, io2);
            while (node.items[j].term === ';&' && j + 1 < node.items.length) {
              j++;
              st = this.runItems(node.items[j].body.items, io2);
            }
            if (node.items[j].term === ';;&') {
              i = j;
              continue;
            }
            return st;
          }
          return st;
        });
      case 'func':
        this.funcs.set(node.name, node.body);
        if (node.src !== undefined) FUNC_SRC.set(node.body, node.src);
        return 0;
      case 'arith':
        return this.withRedirs(node.redirs, io, (io2) => {
          this.line = node.line;
          const expr = expandTemplate(this, node.parts);
          if (this.opts.x) io2.err.write(`${this.ps4()}((${expr}))\n`);
          const v = this.arithCommand(expr, io2);
          if (v === null) return 1;
          return v !== 0 ? 0 : 1;
        });
      case 'cond':
        return this.withRedirs(node.redirs, io, (io2) => {
          this.line = node.line;
          try {
            return this.evalCond(node.expr) ? 0 : 1;
          } catch (e) {
            if (e instanceof CondError) {
              this.error(io2, e.message);
              return 2;
            }
            throw e;
          }
        });
    }
  }

  /** select name in …: Menü auf stderr, Auswahl von stdin. */
  private runSelect(name: string, words: string[], body: ListNode, io: IO): number {
    if (!words.length) return 0;
    let st = 0;
    let menu = true;
    this.loopDepth++;
    try {
      for (;;) {
        this.tick();
        if (menu) io.err.write(words.map((w, i) => `${i + 1}) ${w}\n`).join(''));
        io.err.write(this.getScalar('PS3') ?? '#? ');
        const r = io.in.readUntil('\n');
        if (!r) {
          io.err.write('\n');
          return st;
        }
        const reply = r.text;
        this.setVar('REPLY', reply);
        const t = reply.trim();
        if (t === '') {
          menu = true;
          continue;
        }
        menu = false;
        const n = /^\d+$/.test(t) ? Number(t) : 0;
        this.setVar(name, n >= 1 && n <= words.length ? words[n - 1] : '');
        const res = this.loopBody(body, io);
        if (res === 'break') return 0;
        st = res;
      }
    } catch (e) {
      if (e instanceof VarError) {
        this.error(io, e.message);
        return 1;
      }
      throw e;
    } finally {
      this.loopDepth--;
    }
  }

  private subshellCatch(e: unknown, sub: Interp): number {
    if (e instanceof ExitSignal || e instanceof FatalError) return e.code;
    if (e instanceof ReturnSignal) return e.code;
    if (e instanceof BreakSignal || e instanceof ContinueSignal) return sub.status;
    throw e;
  }

  private runPipeline(node: Extract<Node, { t: 'pipeline' }>, io: IO): number {
    if (node.time) {
      const st = this.runPipeline({ ...node, time: false }, io);
      io.err.write('\nreal\t0m0.001s\nuser\t0m0.000s\nsys\t0m0.000s\n');
      return st;
    }
    if (node.neg) this.suppress++;
    let st: number;
    try {
      if (node.cmds.length === 0) st = 0;
      else if (node.cmds.length === 1) st = this.run(node.cmds[0], io);
      else {
        let input = io.in;
        const statuses: number[] = [];
        node.cmds.forEach((cmd, i) => {
          const last = i === node.cmds.length - 1;
          const sink = last ? io.out : new StringSink(false);
          // shopt -s lastpipe (nur ohne Job-Control, also in Skripten): letztes Glied in der aktuellen Shell
          const sub = last && !this.interactive && this.shopt.has('lastpipe') ? this : this.fork();
          let s: number;
          try {
            s = sub.run(cmd, { in: input, out: sink, err: io.err });
          } catch (e) {
            s = this.subshellCatch(e, sub);
          }
          statuses.push(s);
          if (!last) input = new Input((sink as StringSink).text());
        });
        this.pipestatus = statuses;
        st = statuses[statuses.length - 1];
        if (this.opts.pipefail) st = [...statuses].reverse().find((s) => s !== 0) ?? 0;
      }
    } finally {
      if (node.neg) this.suppress--;
    }
    return node.neg ? (st === 0 ? 1 : 0) : st;
  }

  /** <(…) / >(…): Ausgabe bzw. Eingabe über eine temporäre Datei /dev/fd/N. */
  processSubst(dir: '<' | '>', node: ListNode): string {
    const path = `/dev/fd/${63 - this.procSubs.length}`;
    this.fs.mkdir('/dev/fd', true);
    let content = '';
    if (dir === '<') {
      const sink = new StringSink(false);
      const sub = this.fork();
      try {
        sub.runItems(node.items, { in: new Input(''), out: sink, err: this.io.err });
      } catch (e) {
        this.subshellCatch(e, sub);
      }
      content = sink.text();
    }
    this.fs.write(path, content);
    this.procSubs.push({ path, dir, node, io: this.io });
    return path;
  }

  /** Räumt Prozessersetzungen ab Index `from` auf (führt >(…)-Befehle aus). */
  private finishProcSubs(from: number): void {
    while (this.procSubs.length > from) {
      const ps = this.procSubs.pop()!;
      const data = this.fs.isFile(ps.path) ? this.fs.read(ps.path) : '';
      try {
        this.fs.remove(ps.path);
      } catch {
        // bereits entfernt
      }
      if (ps.dir === '>') {
        const sub = this.fork();
        try {
          sub.runItems(ps.node.items, { in: new Input(data), out: ps.io.out, err: ps.io.err });
        } catch (e) {
          this.subshellCatch(e, sub);
        }
      }
    }
  }

  commandSubst(node: ListNode): string {
    // $(< datei)
    const only = node.items.length === 1 ? node.items[0] : null;
    if (only && only.t === 'simple' && !only.words.length && !only.assigns.length && only.redirs.length === 1 && only.redirs[0].op === '<') {
      const io2 = this.redirect(only.redirs, this.io);
      this.lastSubStatus = this.status = io2 ? 0 : 1;
      return io2 ? io2.in.readAll().replace(/\n+$/, '') : '';
    }
    const sink = new StringSink(false);
    const sub = this.fork();
    sub.traceDepth++;
    let st: number;
    try {
      st = sub.runItems(node.items, { in: this.io.in, out: sink, err: this.io.err });
    } catch (e) {
      st = this.subshellCatch(e, sub);
    }
    this.lastSubStatus = st;
    this.status = st;
    return sink.text().replace(/\n+$/, '');
  }

  // ---------- einfache Befehle ----------

  private assign(a: Assign): void {
    if (a.array) {
      this.setArray(a.name, expandWords(this, a.array), a.append);
      return;
    }
    const value = a.value ? expandAssignValue(this, a.value) : '';
    if (a.index) this.setElem(a.name, this.indexKey(a.name, a.index), value, a.append);
    else this.setVar(a.name, value, a.append);
  }

  private expandDeclArgs(words: Word[]): DeclArg[] {
    const out: DeclArg[] = [];
    for (const w of words) {
      const m = ASSIGN_RE.exec(w.raw);
      if (w.arr && m) {
        out.push({ name: m[1], append: m[3] === '+', arr: expandWords(this, w.arr) });
      } else if (m && w.parts[0]?.t === 'lit' && m[2] === undefined) {
        const valueWord = new Parser(w.raw.slice(m[0].length)).readWordParts(() => false);
        out.push({ name: m[1], append: m[3] === '+', value: expandAssignValue(this, valueWord) });
      } else out.push(...expandWords(this, [w]));
    }
    return out;
  }

  private runSimple(n: Extract<Node, { t: 'simple' }>, io: IO): number {
    this.line = n.line;
    this.tick();
    this.lastSubStatus = null;
    const first = n.words[0];
    const firstLit = first && first.parts.every((p) => p.t === 'lit') ? first.raw : null;
    if (firstLit && (this.interactive || this.shopt.has('expand_aliases')) && this.aliases.has(firstLit) && !this.aliasActive.has(firstLit)) {
      return this.runAlias(firstLit, n, io);
    }
    let argv: string[];
    let decl: DeclArg[] | null = null;
    if (firstLit && DECL_BUILTINS.has(firstLit) && !this.funcs.has(firstLit)) {
      decl = this.expandDeclArgs(n.words.slice(1));
      argv = [firstLit];
    } else argv = expandWords(this, n.words);

    if (argv.length === 0) {
      let st = 0;
      for (const a of n.assigns) {
        try {
          this.assign(a);
          if (this.opts.x) {
            const shown = a.array ? '(' + this.arrayValues(a.name).map(traceQuote).join(' ') + ')' : traceValue(this.getScalar(a.name) ?? '');
            io.err.write(`${this.ps4()}${a.name}${a.append ? '+' : ''}=${shown}\n`);
          }
        } catch (e) {
          if (!(e instanceof VarError)) throw e;
          this.error(io, e.message);
          st = 1;
        }
      }
      if (n.redirs.length && !this.redirect(n.redirs, io)) return 1;
      return st || (this.lastSubStatus ?? 0);
    }
    const prefix: [string, string][] = [];
    for (const a of n.assigns) if (a.value || !a.array) prefix.push([a.name, a.value ? expandAssignValue(this, a.value) : '']);
    if (this.opts.x) {
      const shown = decl
        ? [argv[0], ...decl.map((d) => (typeof d === 'string' ? d : `${d.name}=${d.arr ? '(' + d.arr.join(' ') + ')' : d.value}`))]
        : argv;
      io.err.write(this.ps4() + [...prefix.map(([k, v]) => `${k}=${traceValue(v)}`), ...shown.map(traceQuote)].join(' ') + '\n');
    }
    const io2 = this.redirect(n.redirs, io);
    if (!io2) return 1;
    if (argv.length === 1 && argv[0] === 'exec' && !this.funcs.has('exec')) {
      // exec ohne Befehl: Umleitungen gelten für den Rest der Shell
      io.in = io2.in;
      io.out = io2.out;
      io.err = io2.err;
      return 0;
    }
    if (decl) {
      const d = decl;
      return this.withTemp(prefix, () => runDecl(this, argv[0], d, io2));
    }
    return this.dispatch(argv, io2, prefix);
  }

  /** Alias im ersten Wort (nur interaktiv, wie Bash): Ersatztext + restliche Argumente. */
  private runAlias(name: string, n: Extract<Node, { t: 'simple' }>, io: IO): number {
    const rest = expandWords(this, n.words.slice(1));
    const src = [this.aliases.get(name)!, ...rest.map(traceQuote)].join(' ');
    const io2 = this.redirect(n.redirs, io);
    if (!io2) return 1;
    const prefix: [string, string][] = n.assigns.map((a) => [a.name, a.value ? expandAssignValue(this, a.value) : '']);
    this.aliasActive.add(name);
    try {
      return this.withTemp(prefix, () => this.evalString(src, io2));
    } finally {
      this.aliasActive.delete(name);
    }
  }

  withTemp(prefix: [string, string][], fn: () => number): number {
    if (!prefix.length) return fn();
    const scope = new Map<string, Var>();
    for (const [k, v] of prefix) {
      const old = this.findVar(k);
      if (old?.readonly) {
        this.error(this.io, `${k}: readonly variable`);
        return 1;
      }
      scope.set(k, { value: v, exported: true });
    }
    this.scopes.push(scope);
    try {
      return fn();
    } finally {
      const i = this.scopes.lastIndexOf(scope);
      if (i >= 0) this.scopes.splice(i, 1);
    }
  }

  dispatch(argv: string[], io: IO, prefix: [string, string][] = [], noFunc = false): number {
    const name = argv[0];
    if (!noFunc) {
      const f = this.funcs.get(name);
      if (f) return this.withTemp(prefix, () => this.callFunction(name, f, argv.slice(1), io));
    }
    const b = BUILTINS[name];
    if (b) return this.withTemp(prefix, () => b(this, argv.slice(1), io, name));
    return this.withTemp(prefix, () => this.runExternal(argv, io));
  }

  callFunction(name: string, body: Node, args: string[], io: IO): number {
    this.tick();
    if (this.funcNames.length >= 500) {
      this.error(io, `${name}: maximum function nesting level exceeded (500)`);
      throw new AbortSignal('Abbruch: zu tiefe Rekursion');
    }
    const savedParams = this.params;
    const savedLoop = this.loopDepth;
    const scope = new Map<string, Var>();
    this.params = args;
    this.loopDepth = 0;
    this.funcNames.push(name);
    this.scopes.push(scope);
    this.funcScopeIdx.push(this.scopes.length - 1);
    try {
      return this.run(body, io);
    } catch (e) {
      if (e instanceof ReturnSignal) return e.code;
      throw e;
    } finally {
      const i = this.scopes.lastIndexOf(scope);
      if (i >= 0) this.scopes.splice(i, 1);
      this.funcScopeIdx.pop();
      this.funcNames.pop();
      this.params = savedParams;
      this.loopDepth = savedLoop;
    }
  }

  /** Sucht einen Befehl in PATH. */
  lookupPath(name: string): { path: string; cmd?: Command } | null {
    const path = this.getScalar('PATH') ?? '';
    for (const dir of path.split(':')) {
      const d = dir || '.';
      const display = d.endsWith('/') ? d + name : d + '/' + name;
      const abs = this.abs(display);
      const node = this.fs.node(abs);
      if (node) {
        if (node.kind === 'file' && canAccess(node, 1)) return { path: display };
        continue;
      }
      if ((abs === '/usr/bin/' + name || abs === '/bin/' + name) && (COMMANDS[name] || ALSO_IN_BIN.has(name))) {
        return { path: display, cmd: COMMANDS[name] ?? ((ctx: CmdCtx) => ctx.run([name, ...ctx.args], ctx.io)) };
      }
    }
    return null;
  }

  private runExternal(argv: string[], io: IO): number {
    const name = argv[0];
    if (name.includes('/')) return this.runPath(name, argv, io);
    const found = name ? this.lookupPath(name) : null;
    if (!found) {
      this.error(io, `${name}: command not found`);
      return 127;
    }
    if (found.cmd) return this.runCmd(found.cmd, argv, io);
    return this.runPath(found.path, argv, io);
  }

  runPath(path: string, argv: string[], io: IO): number {
    const abs = this.abs(path);
    const node = this.fs.lookup(abs);
    if (typeof node === 'string') {
      const base = abs.slice(abs.lastIndexOf('/') + 1);
      if (abs === '/usr/bin/' + base || abs === '/bin/' + base) {
        if (COMMANDS[base]) return this.runCmd(COMMANDS[base], argv, io);
        if (ALSO_IN_BIN.has(base)) return this.dispatch([base, ...argv.slice(1)], io, [], true);
      }
      this.error(io, `${path}: ${node === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`);
      return node === 'ENOTDIR' ? 126 : 127;
    }
    if (node.kind === 'dir') {
      this.error(io, `${path}: Is a directory`);
      return 126;
    }
    if (!canAccess(node, 1) || !canAccess(node, 4)) {
      this.error(io, `${path}: Permission denied`);
      return 126;
    }
    return this.runScriptFile(node.content, argv[0], argv.slice(1), io);
  }

  runScriptFile(src: string, name: string, args: string[], io: IO, setup?: (c: Interp) => void): number {
    const c = this.childShell();
    c.scriptName = name;
    c.arg0 = name;
    c.params = args;
    setup?.(c);
    return c.runAsScript(src, io);
  }

  runCmd(fn: Command, argv: string[], io: IO): number {
    const env: Record<string, string> = {};
    for (const [k, v] of this.exportedEnv()) env[k] = v;
    const ctx: CmdCtx = {
      name: argv[0],
      args: argv.slice(1),
      io,
      fs: this.fs,
      cwd: this.cwd,
      env,
      now: this.now(),
      abs: (p: string) => this.fs.resolve(p, this.cwd),
      run: (a, io2, extra) => this.dispatch(a, io2, extra ? Object.entries(extra) : [], true),
      which: (n) => this.lookupPath(n)?.path ?? null,
      clear: () => {
        this.rt.clearRequested = true;
      },
      tick: () => this.tick(),
    };
    return fn(ctx);
  }

  // ---------- Umleitungen ----------

  redirect(redirs: Redir[], io: IO): IO | null {
    if (!redirs.length) return io;
    const r2: IO = { ...io };
    for (const r of redirs) {
      const msg = this.applyRedir(r, r2);
      if (msg) {
        this.error(io, msg);
        return null;
      }
    }
    return r2;
  }

  private setFd(io: IO, fd: number, s: Sink | Input): string | null {
    if (fd === 0 && s instanceof Input) io.in = s;
    else if (fd === 1 && !(s instanceof Input)) io.out = s;
    else if (fd === 2 && !(s instanceof Input)) io.err = s;
    else if (fd > 2) return null; // weitere Deskriptoren werden ignoriert
    return null;
  }

  private redirTarget(r: Redir): string | { error: string } {
    const words = expandWords(this, [r.target]);
    if (words.length !== 1) return { error: `${r.target.raw}: ambiguous redirect` };
    return words[0];
  }

  private applyRedir(r: Redir, io: IO): string | null {
    const isIn = r.op.startsWith('<') && r.op !== '<>';
    const fd = r.fd ?? (isIn || r.op === '<>' ? 0 : 1);
    if (r.op === '<<' || r.op === '<<-') {
      const h = r.heredoc!;
      let body = h.body;
      if (!h.quoted) {
        let parts = heredocCache.get(r);
        if (!parts) {
          parts = parseTemplate(h.body, true);
          heredocCache.set(r, parts);
        }
        body = expandTemplate(this, parts);
      }
      return this.setFd(io, fd, new Input(body));
    }
    if (r.op === '<<<') return this.setFd(io, fd, new Input(expandString(this, r.target) + '\n'));
    const t = this.redirTarget(r);
    if (typeof t !== 'string') return t.error;
    if (r.op === '>&' || r.op === '<&') {
      if (/^\d+$/.test(t)) {
        const src = Number(t);
        if (r.op === '<&') return src === 0 ? null : `${t}: Bad file descriptor`;
        const sink = src === 1 ? io.out : src === 2 ? io.err : null;
        if (!sink) return `${t}: Bad file descriptor`;
        return this.setFd(io, fd, sink);
      }
      if (t === '-') return this.setFd(io, fd, NULL_SINK);
      if (r.op === '<&') return `${t}: ambiguous redirect`;
      if (r.fd === null) {
        const s = this.openWrite(t, false, io);
        if (typeof s === 'string') return s;
        io.out = io.err = s;
        return null;
      }
      return `${t}: ambiguous redirect`;
    }
    if (r.op === '<' || r.op === '<>') {
      const inp = this.openRead(t, io);
      if (typeof inp === 'string') return inp;
      return this.setFd(io, fd, inp);
    }
    const append = r.op === '>>' || r.op === '&>>';
    const s = this.openWrite(t, append, io);
    if (typeof s === 'string') return s;
    if (r.op === '&>' || r.op === '&>>') {
      io.out = io.err = s;
      return null;
    }
    return this.setFd(io, fd, s);
  }

  openRead(path: string, io: IO): Input | string {
    if (path === '/dev/null') return new Input('');
    if (path === '/dev/stdin') return io.in;
    const node = this.fs.lookup(this.abs(path));
    if (typeof node === 'string') return `${path}: ${node === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`;
    if (node.kind === 'dir') return `${path}: Is a directory`;
    if (!canAccess(node, 4)) return `${path}: Permission denied`;
    return new Input(node.content);
  }

  openWrite(path: string, append: boolean, io: IO): Sink | string {
    if (path === '/dev/null') return NULL_SINK;
    if (path === '/dev/stdout' || path === '/dev/tty') return io.out;
    if (path === '/dev/stderr') return io.err;
    const abs = this.abs(path);
    const node = this.fs.lookup(abs);
    if (typeof node !== 'string') {
      if (node.kind === 'dir') return `${path}: Is a directory`;
      if (!canAccess(node, 2)) return `${path}: Permission denied`;
      if (!append) node.content = '';
      node.mtime = this.now().getTime();
    } else {
      if (node === 'ENOTDIR') return `${path}: Not a directory`;
      const parent = this.fs.node(pathDirname(abs));
      if (!parent || parent.kind !== 'dir') return `${path}: No such file or directory`;
      if (!canAccess(parent, 2)) return `${path}: Permission denied`;
      this.fs.write(abs, '');
    }
    const fs = this.fs;
    const clock = () => this.now().getTime();
    return {
      tty: false,
      write(s: string) {
        const n = fs.node(abs);
        if (n && n.kind === 'file') {
          if (n.content.length + s.length > MAX_OUTPUT) throw new AbortSignal('Abbruch: Datei zu groß (über 1 MB)');
          n.content += s;
          n.mtime = clock();
        } else if (!n) fs.write(abs, s);
      },
    };
  }

  // ---------- [[ ]] ----------

  fileTest(op: string, path: string): boolean {
    if (path === '/dev/null' || path === '/dev/stdin' || path === '/dev/stdout' || path === '/dev/stderr') {
      return op === '-e' || op === '-a' || op === '-c' || op === '-r' || op === '-w';
    }
    if (path === '') return false;
    const node = this.fs.node(this.abs(path));
    if (!node) return false;
    switch (op) {
      case '-e':
      case '-a':
        return true;
      case '-f':
        return node.kind === 'file';
      case '-d':
        return node.kind === 'dir';
      case '-r':
        return canAccess(node, 4);
      case '-w':
        return canAccess(node, 2);
      case '-x':
        return canAccess(node, 1);
      case '-s':
        return node.kind === 'dir' || node.content.length > 0;
      case '-O':
      case '-G':
        return node.owner === USER;
      default:
        return false;
    }
  }

  private condInt(s: string): number {
    try {
      return evalArith(s, this);
    } catch (e) {
      if (e instanceof ArithError) throw new CondError(`${s}: ${e.message}`);
      throw e;
    }
  }

  private traceCond(text: string): void {
    if (this.opts.x) this.io.err.write(`${this.ps4()}[[ ${text} ]]\n`);
  }

  private evalCond(e: CondExpr): boolean {
    switch (e.k) {
      case 'and':
        return this.evalCond(e.a) && this.evalCond(e.b);
      case 'or':
        return this.evalCond(e.a) || this.evalCond(e.b);
      case 'not':
        return !this.evalCond(e.e);
      case 'word': {
        const s = expandString(this, e.w);
        this.traceCond(`-n ${traceQuote(s)}`);
        return s !== '';
      }
      case 'un': {
        const s = expandString(this, e.w);
        this.traceCond(`${e.op} ${traceQuote(s)}`);
        if (e.op === '-z') return s === '';
        if (e.op === '-n') return s !== '';
        if (e.op === '-v') return this.isSet(s);
        if (e.op === '-t') return false;
        return this.fileTest(e.op, s);
      }
      case 'bin': {
        const l = expandString(this, e.l);
        switch (e.op) {
          case '==':
          case '=':
          case '!=': {
            const pat = expandPattern(this, e.r);
            this.traceCond(`${traceQuote(l)} ${e.op} ${pat}`);
            return globMatch(pat, l, this.shopt.has('nocasematch')) === (e.op !== '!=');
          }
          case '=~': {
            const rx = expandRegex(this, e.r);
            this.traceCond(`${traceQuote(l)} =~ ${rx}`);
            const src = posixToJs(rx, true);
            let re: RegExp;
            try {
              re = new RegExp(src, this.shopt.has('nocasematch') ? 'i' : '');
            } catch {
              throw new CondError(`${src}: invalid regular expression`);
            }
            const m = re.exec(l);
            const v: Var = this.globals.get('BASH_REMATCH') ?? {};
            v.arr = new Map();
            v.value = undefined;
            if (m) m.forEach((g, i) => v.arr!.set(String(i), g ?? ''));
            this.globals.set('BASH_REMATCH', v);
            return !!m;
          }
        }
        const r = expandString(this, e.r);
        this.traceCond(`${traceQuote(l)} ${e.op} ${traceQuote(r)}`);
        switch (e.op) {
          case '<':
            return l < r;
          case '>':
            return l > r;
          case '-nt':
          case '-ot': {
            const a = this.fs.node(this.abs(l));
            const b = this.fs.node(this.abs(r));
            if (e.op === '-nt') return !!a && (!b || a.mtime > b.mtime);
            return !!b && (!a || a.mtime < b.mtime);
          }
          case '-ef':
            return this.abs(l) === this.abs(r);
        }
        const a = this.condInt(l);
        const b = this.condInt(r);
        switch (e.op) {
          case '-eq':
            return a === b;
          case '-ne':
            return a !== b;
          case '-lt':
            return a < b;
          case '-le':
            return a <= b;
          case '-gt':
            return a > b;
          case '-ge':
            return a >= b;
        }
        return false;
      }
    }
  }
}

export class CondError extends Error {}
