import { useSyncExternalStore } from 'react';
import type { Exercise } from '../content/types';

const KEY = 'shell-labor-fortschritt-v1';

export interface ProgressState {
  /** Übungs-ID → Zeitpunkt der Lösung */
  solved: Record<string, number>;
  /** Übungen, deren Lösung aufgedeckt wurde, ohne sie selbst zu lösen */
  revealed: Record<string, true>;
  /** Gelesene Lektionen: "uNN:index" */
  visited: Record<string, true>;
  last?: { unitId: string; lesson: number };
}

const empty: ProgressState = { solved: {}, revealed: {}, visited: {} };

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as ProgressState) } : empty;
  } catch {
    return empty;
  }
}

let state: ProgressState = typeof localStorage === 'undefined' ? empty : load();
const listeners = new Set<() => void>();

function update(fn: (s: ProgressState) => ProgressState) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt: Fortschritt gilt nur für diese Sitzung */
  }
  listeners.forEach((l) => l());
}

export const progress = {
  markSolved(id: string) {
    if (state.solved[id]) return;
    update((s) => ({ ...s, solved: { ...s.solved, [id]: Date.now() } }));
  },
  markRevealed(id: string) {
    if (state.revealed[id] || state.solved[id]) return;
    update((s) => ({ ...s, revealed: { ...s.revealed, [id]: true } }));
  },
  visit(unitId: string, lesson: number) {
    const key = `${unitId}:${lesson}`;
    if (state.visited[key] && state.last?.unitId === unitId && state.last.lesson === lesson) return;
    update((s) => ({ ...s, visited: { ...s.visited, [key]: true }, last: { unitId, lesson } }));
  },
  reset() {
    update(() => empty);
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('shell-labor-entwurf:')) localStorage.removeItem(k);
    } catch {
      /* ignorieren */
    }
  },
  exportJson(): string {
    return JSON.stringify({ app: 'shell-labor', version: 1, progress: state }, null, 2);
  },
  /** Liefert false, wenn die Datei kein gültiger Fortschritt ist. */
  importJson(text: string): boolean {
    try {
      const data = JSON.parse(text) as { app?: string; progress?: ProgressState };
      const p = data.progress;
      if (data.app !== 'shell-labor' || !p || typeof p.solved !== 'object') return false;
      update(() => ({ ...empty, ...p }));
      return true;
    } catch {
      return false;
    }
  },
};

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function isPractical(ex: Exercise): boolean {
  return ex.kind === 'terminal' || ex.kind === 'script';
}

export function xpFor(ex: Exercise): number {
  return isPractical(ex) ? 30 : 10;
}

export function levelFor(xp: number): { level: number; title: string; current: number; next: number } {
  const titles = ['Neuling', 'Tipper', 'Pfadfinder', 'Skript-Lehrling', 'Pipe-Klempner', 'Automatisierer', 'Shell-Profi', 'Bash-Meister'];
  const step = 150;
  const level = Math.min(titles.length, Math.floor(xp / step) + 1);
  return { level, title: titles[level - 1]!, current: xp - (level - 1) * step, next: step };
}
