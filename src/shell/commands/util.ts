import { canAccess } from '../fs';
import type { CmdCtx } from './types';

export function fail(ctx: CmdCtx, msg: string): void {
  ctx.io.err.write(`${ctx.name}: ${msg}\n`);
}

export function usage(ctx: CmdCtx, msg: string): void {
  ctx.io.err.write(`${ctx.name}: ${msg}\nTry '${ctx.name} --help' for more information.\n`);
}

export function splitLines(text: string): string[] {
  if (!text) return [];
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

/** Zeilen inkl. Zeilenende. */
export function linesKeep(text: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < text.length) {
    const e = text.indexOf('\n', i);
    if (e < 0) {
      out.push(text.slice(i));
      break;
    }
    out.push(text.slice(i, e + 1));
    i = e + 1;
  }
  return out;
}

export function joinLines(lines: string[]): string {
  return lines.length ? lines.join('\n') + '\n' : '';
}

/** Liest eine Datei für einen Befehl; Fehler werden ausgegeben (null). */
export function readFile(ctx: CmdCtx, path: string): string | null {
  if (path === '-') return ctx.io.in.readAll();
  if (path === '/dev/null') return '';
  if (path === '/dev/stdin') return ctx.io.in.readAll();
  const n = ctx.fs.lookup(ctx.abs(path));
  if (typeof n === 'string') {
    fail(ctx, `${path}: ${n === 'ENOTDIR' ? 'Not a directory' : 'No such file or directory'}`);
    return null;
  }
  if (n.kind === 'dir') {
    fail(ctx, `${path}: Is a directory`);
    return null;
  }
  if (!canAccess(n, 4)) {
    fail(ctx, `${path}: Permission denied`);
    return null;
  }
  return n.content;
}

/** Eingaben eines Filterbefehls: Dateien oder stdin. */
export function inputs(ctx: CmdCtx, files: string[]): { items: { name: string; text: string }[]; failed: boolean } {
  if (!files.length) return { items: [{ name: '-', text: ctx.io.in.readAll() }], failed: false };
  const items: { name: string; text: string }[] = [];
  let failed = false;
  for (const f of files) {
    const t = readFile(ctx, f);
    if (t === null) failed = true;
    else items.push({ name: f, text: t });
  }
  return { items, failed };
}

export interface Parsed {
  flags: Map<string, string | true>;
  /** Mehrfach angegebene Werte (z. B. grep -e) */
  multi: Map<string, string[]>;
  rest: string[];
}

/**
 * GNU-ähnliches Optionsparsing. bool: Buchstaben ohne Wert, value: mit Wert.
 * long: '--name' → Buchstabe (Wert mit '=' wenn der Buchstabe in value steht).
 */
export function parseArgs(
  ctx: CmdCtx,
  spec: { bool: string; value?: string; long?: Record<string, string> },
): Parsed | null {
  const flags = new Map<string, string | true>();
  const multi = new Map<string, string[]>();
  const rest: string[] = [];
  const value = spec.value ?? '';
  const setVal = (c: string, v: string) => {
    flags.set(c, v);
    multi.set(c, [...(multi.get(c) ?? []), v]);
  };
  const args = ctx.args;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--') && a.length > 2) {
      const [name, v] = a.slice(2).split(/=(.*)/s, 2);
      const c = spec.long?.[name];
      if (!c) {
        usage(ctx, `unrecognized option '${a}'`);
        return null;
      }
      if (value.includes(c)) {
        const val = v ?? args[++i];
        if (val === undefined) {
          usage(ctx, `option '--${name}' requires an argument`);
          return null;
        }
        setVal(c, val);
      } else flags.set(c, true);
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (value.includes(c)) {
          const val = j + 1 < a.length ? a.slice(j + 1) : args[++i];
          if (val === undefined) {
            usage(ctx, `option requires an argument -- '${c}'`);
            return null;
          }
          setVal(c, val);
          break;
        }
        if (!spec.bool.includes(c)) {
          usage(ctx, `invalid option -- '${c}'`);
          return null;
        }
        flags.set(c, true);
      }
      continue;
    }
    rest.push(a);
  }
  return { flags, multi, rest };
}

export function quoteName(s: string): string {
  return /[\s'"$`\\*?]/.test(s) ? `'${s.replace(/'/g, "'\\''")}'` : s;
}
