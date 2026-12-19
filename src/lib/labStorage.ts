import type { Shell, ShellSetup } from '../shell/api';
import { HOME } from '../shell/api';

const KEY = 'shell-labor-labor-v1';

export interface LabEditor {
  fileName: string;
  code: string;
  args: string;
}

interface Stored {
  v: 1;
  /** Pfad relativ zu HOME → Inhalt und Modus */
  files: Record<string, { c: string; m: number }>;
  dirs: string[];
  cwd: string;
  editor: LabEditor;
}

/** Alles unterhalb von HOME einsammeln. */
function collect(shell: Shell): Pick<Stored, 'files' | 'dirs'> {
  const files: Stored['files'] = {};
  const dirs: string[] = [];
  const walk = (abs: string, rel: string) => {
    for (const name of shell.fs.list(abs)) {
      const a = `${abs}/${name}`;
      const r = rel ? `${rel}/${name}` : name;
      if (shell.fs.isDir(a)) {
        dirs.push(r);
        walk(a, r);
      } else files[r] = { c: shell.fs.read(a), m: shell.fs.getMode(a) };
    }
  };
  walk(HOME, '');
  return { files, dirs };
}

export function saveLab(shell: Shell, editor: LabEditor): boolean {
  try {
    const data: Stored = { v: 1, ...collect(shell), cwd: shell.cwd, editor };
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    // Speicher voll oder gesperrt: das Labor funktioniert weiter, nur ohne Sicherung.
    return false;
  }
}

export function loadLab(): { setup: ShellSetup; modes: Record<string, number>; editor: LabEditor } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Stored;
    if (d.v !== 1 || typeof d.files !== 'object') return null;
    const files: Record<string, string> = {};
    const modes: Record<string, number> = {};
    for (const [p, f] of Object.entries(d.files)) {
      files[p] = f.c;
      modes[p] = f.m;
    }
    const cwd = d.cwd === HOME || d.cwd.startsWith(HOME + '/') ? d.cwd : HOME;
    return { setup: { files, dirs: d.dirs, cwd }, modes, editor: d.editor };
  } catch {
    return null;
  }
}

export function clearLab() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignorieren */
  }
}
