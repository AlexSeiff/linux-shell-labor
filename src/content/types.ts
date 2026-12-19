/**
 * Inhaltsschema der Lernapp. Jede Lerneinheit ist ein `Unit`-Objekt in src/content/units/.
 *
 * Textfelder mit dem Suffix `md` (und prompt/explanation/hints/options) unterstützen Mini-Markdown:
 *   Absätze (Leerzeile), "- " Aufzählung, "1. " Nummerierung, **fett**, *kursiv*, `code`.
 * Code-Felder (`code`, `starter`, `solution`) sind reiner Bash-Text.
 */
import type { ShellSetup } from '../shell/api';

export type { ShellSetup };

export type Color = 'purple' | 'gray' | 'orange' | 'blue' | 'green' | 'teal' | 'red' | 'pink';
export type Tone = 'ok' | 'err' | 'warn' | 'info' | 'neutral';

/** Vordefinierte Diagramme (gezeichnet in src/components/diagrams). */
export type DiagramName =
  | 'streams' // stdin/stdout/stderr eines Prozesses
  | 'subshell-vs-source' // ./skript.sh (Kind-Prozess) vs. source (gleiche Shell)
  | 'permissions' // -rwxr-xr-- aufgeschlüsselt, Oktalwerte
  | 'exit-codes' // 0 = Erfolg, 1–255 = Fehler, && und ||
  | 'if-flow' // Entscheidungsdiagramm if/elif/else
  | 'loop-flow' // Kreislauf einer Schleife: prüfen → Körper → nächster Durchlauf
  | 'redirects' // > >> 2> 2>&1 < als Pfeile in Dateien
  | 'quoting' // "$var" vs '$var' vs $var
  | 'path-lookup' // Wie die Shell einen Befehl über $PATH findet
  | 'fs-hierarchy' // Standardverzeichnisse / /bin /etc /home /tmp /var
  | 'function-call' // Aufruf → Argumente $1.. → return/Ausgabe
  | 'pipe'; // Ausgabe eines Prozesses wird Eingabe des nächsten

export interface FsNode {
  name: string;
  /** Vorhanden (auch leer) ⇒ Verzeichnis. */
  children?: FsNode[];
  note?: string;
}

export type Block =
  | { type: 'text'; md: string }
  | { type: 'heading'; text: string }
  | { type: 'callout'; tone: 'tip' | 'warn' | 'info' | 'danger'; title?: string; md: string }
  | { type: 'code'; title?: string; code: string }
  /**
   * Abgespieltes Terminal: Befehle werden getippt, Ausgaben erscheinen.
   * Ein Test führt die Befehle mit `setup` in der Übungs-Shell aus und vergleicht `out`
   * (stdout und stderr; Reihenfolge zwischen den beiden Strömen ist frei).
   * `illustrative: true` nur, wenn die Ausgabe systemabhängig ist (Datum, Größen, --help-Texte).
   */
  | { type: 'terminalDemo'; title?: string; setup?: ShellSetup; illustrative?: boolean; steps: { cmd: string; out?: string }[] }
  /** Horizontaler Ablauf in Schritten. */
  | { type: 'flow'; steps: { icon: string; title: string; text?: string }[] }
  | { type: 'cards'; columns?: 2 | 3 | 4; items: { icon?: string; title: string; md: string; tone?: Tone }[] }
  /** Gegenüberstellung von Varianten, z. B. gut/schlecht. */
  | { type: 'compare'; items: { label: string; code?: string; tone: Tone; md: string }[] }
  /**
   * Farbig markierte Bauteile eines Befehls oder Skripts; die Teile ergeben aneinandergehängt den Code.
   * `lines: true`: jedes Teil beginnt auf einer neuen Zeile (für mehrzeilige Skripte).
   */
  | { type: 'anatomy'; title?: string; lines?: boolean; parts: { label: string; color: Color; code: string; note: string }[] }
  /** Zellen sind Inline-Markdown. */
  | { type: 'table'; head: string[]; rows: string[][] }
  /**
   * Schritt-für-Schritt-Ausführung: Zeile hervorheben, Variablen und Ausgabe zeigen.
   * `line` ist 1-basiert. `vars` ist der Zustand NACH dem Schritt; `out` die bis dahin gesamte Ausgabe.
   */
  /**
   * Ein Test führt `code` wie `bash name args` aus; die `out` des letzten Schritts mit Ausgabe
   * muss der Gesamtausgabe entsprechen (stdout und stderr, z. B. für set -x).
   */
  | {
      type: 'trace';
      title?: string;
      code: string;
      setup?: ShellSetup;
      args?: string[];
      stdin?: string;
      /** $0, Standard: skript.sh */
      name?: string;
      illustrative?: boolean;
      steps: { line: number; note: string; vars?: Record<string, string>; out?: string }[];
    }
  /**
   * Datenfluss durch eine Pipe; jede Stufe zeigt ihre Ausgabe.
   * Test: Ist `input.label` ein Dateiname, liegt `input.text` als Datei bereit; jede Stufe bekommt
   * die Ausgabe der vorigen (bzw. `input.text`) als stdin.
   */
  | {
      type: 'pipeline';
      input?: { label: string; text: string };
      setup?: ShellSetup;
      illustrative?: boolean;
      stages: { cmd: string; note: string; out: string }[];
    }
  | { type: 'fsTree'; title?: string; root: FsNode; highlight?: string[] }
  | { type: 'diagram'; name: DiagramName; caption?: string }
  /** Freies Terminal zum Ausprobieren (nicht bewertet). */
  | { type: 'playground'; title?: string; md?: string; setup?: ShellSetup; suggestions?: string[] }
  | { type: 'exercise'; exercise: Exercise };

/** Prüfung nach einer Terminal-Aufgabe. `label` erscheint als Checkliste. */
export type TerminalCheck = { label: string } & (
  | { type: 'exists'; path: string; kind?: 'file' | 'dir' }
  | { type: 'notExists'; path: string }
  | { type: 'fileContains'; path: string; text: string }
  | { type: 'fileEquals'; path: string; text: string }
  | { type: 'executable'; path: string }
  | { type: 'cwd'; path: string }
  /** Irgendeine Ausgabe (stdout) während der Aufgabe enthält text. */
  | { type: 'outputContains'; text: string }
  /** Mindestens ein eingegebener Befehl passt auf diesen regulären Ausdruck. */
  | { type: 'commandUsed'; pattern: string }
  | { type: 'var'; name: string; value: string }
);

export interface ScriptTest {
  name: string;
  args?: string[];
  stdin?: string;
  /** Wird zusätzlich zum Setup der Übung angewendet. */
  setup?: ShellSetup;
  /** Exakter Vergleich (Zeilenenden am Schluss werden ignoriert). */
  expectStdout?: string;
  expectStdoutContains?: string[];
  expectStderrContains?: string[];
  expectExit?: number;
  expectFiles?: { path: string; exists?: boolean; contains?: string; equals?: string }[];
}

interface ExerciseBase {
  /** Global eindeutig, z. B. "u3-quoting-1". Fortschritt wird darüber gespeichert. */
  id: string;
  title: string;
  prompt: string;
  hints?: string[];
  /** Wird nach dem Lösen (oder Aufdecken) gezeigt. */
  explanation?: string;
}

export type Exercise = ExerciseBase &
  (
    | { kind: 'quiz'; options: string[]; answer: number }
    | { kind: 'multi'; options: string[]; answers: number[] }
    /**
     * Lückentext in Code. Lücken: {{antwort}} oder mit Alternativen {{antwort|alternative}}.
     * Vergleich ohne Leerzeichen am Rand, Groß-/Kleinschreibung wird beachtet.
     */
    | { kind: 'fill'; code: string }
    /** Zeilen in korrekter Reihenfolge; die App mischt sie. */
    | { kind: 'order'; lines: string[] }
    /**
     * Was gibt der Code aus? Ohne `options`: Freitext. Die erwartete Ausgabe berechnet
     * die Übungs-Shell; `expected` dient nur als Kontrolle in den Tests.
     */
    | { kind: 'predict'; code: string; args?: string[]; stdin?: string; setup?: ShellSetup; expected: string; options?: string[] }
    | { kind: 'match'; pairs: { left: string; right: string }[] }
    /** Fehlerhafte Zeile(n) anklicken. Zeilen 1-basiert. */
    | { kind: 'bug'; code: string; bugLines: number[] }
    /** Befehle im Übungsterminal eingeben, bis alle Checks erfüllt sind. */
    | { kind: 'terminal'; setup?: ShellSetup; checks: TerminalCheck[]; solution: string[] }
    /** Skript im Editor schreiben; es läuft gegen alle Tests. */
    | {
        kind: 'script';
        fileName?: string;
        setup?: ShellSetup;
        starter: string;
        solution: string;
        tests: ScriptTest[];
        /** Muster, die im Code vorkommen müssen, z. B. Pflicht zur Schleife. */
        requires?: { pattern: string; message: string }[];
      }
  );

export interface Lesson {
  id: string;
  title: string;
  blocks: Block[];
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  icon: string;
  color: Color;
  minutes: number;
  lessons: Lesson[];
}
