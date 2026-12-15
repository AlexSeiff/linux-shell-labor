import type { MemFS } from '../fs';
import type { IO } from '../io';

/** Kontext eines „externen“ Programms (ls, grep, …). */
export interface CmdCtx {
  name: string;
  args: string[];
  io: IO;
  fs: MemFS;
  cwd: string;
  env: Record<string, string>;
  now: Date;
  /** Pfad relativ zu cwd auflösen. */
  abs(p: string): string;
  /** Anderen Befehl starten (xargs, env, find -exec). */
  run(argv: string[], io: IO, extraEnv?: Record<string, string>): number;
  which(name: string): string | null;
  clear(): void;
  /** Zählt einen Schritt (Schutz vor Endlosschleifen). */
  tick(): void;
}

export type Command = (ctx: CmdCtx) => number;
