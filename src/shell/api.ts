/**
 * Vertrag der Übungs-Shell. UI, Inhalte und Tests verlassen sich auf diese Typen.
 * Implementierung: src/shell/index.ts (class MiniShell implements Shell).
 */

/** Ausgangszustand des virtuellen Dateisystems für eine Übung. */
export interface ShellSetup {
  /** Dateien: Pfad → Inhalt. Relative Pfade gelten ab HOME (/home/lernende). Elternordner entstehen automatisch. */
  files?: Record<string, string>;
  /** Zusätzliche (leere) Verzeichnisse. */
  dirs?: string[];
  /** Dateien, die das x-Recht bekommen (Pfade wie bei files). */
  executable?: string[];
  /** Startverzeichnis, Standard: HOME. */
  cwd?: string;
  /** Zusätzliche Umgebungsvariablen. */
  env?: Record<string, string>;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface RunOptions {
  /** Inhalt von stdin (z. B. für read oder Pipes). Standard: leer. */
  stdin?: string;
}

export interface ScriptOptions extends RunOptions {
  /** Positionsparameter $1, $2 … */
  args?: string[];
  /** Wert von $0, Standard: "skript.sh". */
  name?: string;
}

export interface VirtualFS {
  /** Wandelt einen Pfad (relativ zu cwd, ~ erlaubt) in einen normalisierten absoluten Pfad um. */
  resolve(path: string, cwd?: string): string;
  exists(path: string): boolean;
  isFile(path: string): boolean;
  isDir(path: string): boolean;
  isExecutable(path: string): boolean;
  /** Wirft, wenn die Datei fehlt. */
  read(path: string): string;
  write(path: string, content: string, append?: boolean): void;
  mkdir(path: string, parents?: boolean): void;
  remove(path: string, recursive?: boolean): void;
  /** Namen der Einträge eines Verzeichnisses, sortiert. */
  list(path: string): string[];
  /** Modus als Oktalzahl, z. B. 0o755. */
  getMode(path: string): number;
  setMode(path: string, mode: number): void;
}

export interface Shell {
  readonly fs: VirtualFS;
  /** Aktuelles Arbeitsverzeichnis (absolut). */
  readonly cwd: string;
  /** Alle bisher über exec ausgeführten Zeilen. */
  readonly history: readonly string[];
  /**
   * Führt Code in der laufenden Shell aus (wie Eintippen im Terminal).
   * Variablen, Funktionen und cwd bleiben für spätere Aufrufe erhalten.
   */
  exec(source: string, opts?: RunOptions): RunResult;
  /**
   * Führt Code als eigenes Skript in einem Kind-Prozess aus (wie `bash skript.sh args`).
   * Änderungen an Dateien bleiben, Variablen, Funktionen und cwd nicht.
   */
  runScript(source: string, opts?: ScriptOptions): RunResult;
  /** Wert einer Shell-Variable der laufenden Shell. */
  getVar(name: string): string | undefined;
}

export const HOME = '/home/lernende';
export const USER = 'lernende';
export const HOSTNAME = 'linux-labor';
