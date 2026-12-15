import { MiniShell } from '../shell';
import type { RunResult, Shell, ShellSetup } from '../shell/api';
import type { Exercise, ScriptTest, TerminalCheck } from '../content/types';

type ScriptExercise = Extract<Exercise, { kind: 'script' }>;
type PredictExercise = Extract<Exercise, { kind: 'predict' }>;

export function mergeSetup(a?: ShellSetup, b?: ShellSetup): ShellSetup {
  return {
    files: { ...a?.files, ...b?.files },
    dirs: [...(a?.dirs ?? []), ...(b?.dirs ?? [])],
    executable: [...(a?.executable ?? []), ...(b?.executable ?? [])],
    cwd: b?.cwd ?? a?.cwd,
    env: { ...a?.env, ...b?.env },
  };
}

/** Feste Uhrzeit, damit Ausgaben in Übungen reproduzierbar sind. */
export const LAB_NOW = new Date('2026-12-15T10:00:00Z');

export function createShell(setup?: ShellSetup, extra?: ShellSetup): MiniShell {
  return new MiniShell({ setup: mergeSetup(setup, extra), now: LAB_NOW });
}

/** Vergleichbare Form einer Ausgabe: CRLF→LF, Leerzeichen am Zeilenende und Leerzeilen am Schluss entfernt. */
export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

// ---------- Lückentext ----------

export type FillSegment = { text: string } | { answers: string[]; index: number };

export function parseFill(code: string): FillSegment[] {
  const segs: FillSegment[] = [];
  const re = /\{\{([^}]*)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let index = 0;
  while ((m = re.exec(code))) {
    if (m.index > last) segs.push({ text: code.slice(last, m.index) });
    segs.push({ answers: m[1]!.split('|').map((a) => a.trim()), index: index++ });
    last = m.index + m[0].length;
  }
  if (last < code.length) segs.push({ text: code.slice(last) });
  return segs;
}

export function fillSolution(code: string): string {
  return parseFill(code)
    .map((s) => ('text' in s ? s.text : s.answers[0]))
    .join('');
}

export function checkGap(answers: string[], given: string): boolean {
  const g = given.trim().replace(/\s+/g, ' ');
  return answers.some((a) => a.replace(/\s+/g, ' ') === g);
}

// ---------- Vorhersage ----------

export function runPredict(ex: PredictExercise): RunResult {
  const shell = createShell(ex.setup);
  return shell.runScript(ex.code, { args: ex.args, stdin: ex.stdin });
}

export function predictOutput(ex: PredictExercise): string {
  const r = runPredict(ex);
  return normalizeOutput(r.stdout);
}

// ---------- Terminal ----------

export interface TerminalContext {
  commands: string[];
  outputs: string[];
}

export function evaluateCheck(shell: Shell, check: TerminalCheck, ctx: TerminalContext): boolean {
  const fs = shell.fs;
  const p = (path: string) => fs.resolve(path, '/home/lernende');
  try {
    switch (check.type) {
      case 'exists':
        if (check.kind === 'file') return fs.isFile(p(check.path));
        if (check.kind === 'dir') return fs.isDir(p(check.path));
        return fs.exists(p(check.path));
      case 'notExists':
        return !fs.exists(p(check.path));
      case 'fileContains':
        return fs.isFile(p(check.path)) && fs.read(p(check.path)).includes(check.text);
      case 'fileEquals':
        return fs.isFile(p(check.path)) && normalizeOutput(fs.read(p(check.path))) === normalizeOutput(check.text);
      case 'executable':
        return fs.isFile(p(check.path)) && fs.isExecutable(p(check.path));
      case 'cwd':
        return shell.cwd === p(check.path);
      case 'outputContains':
        return ctx.outputs.some((o) => o.includes(check.text));
      case 'commandUsed': {
        const re = new RegExp(check.pattern);
        return ctx.commands.some((c) => re.test(c));
      }
      case 'var':
        return shell.getVar(check.name) === check.value;
    }
  } catch {
    return false;
  }
}

export function evaluateChecks(shell: Shell, checks: TerminalCheck[], ctx: TerminalContext): boolean[] {
  return checks.map((c) => evaluateCheck(shell, c, ctx));
}

// ---------- Skript ----------

export interface TestOutcome {
  name: string;
  passed: boolean;
  problems: string[];
  args: string[];
  stdin?: string;
  result: RunResult;
}

export function runScriptTest(ex: ScriptExercise, code: string, test: ScriptTest): TestOutcome {
  const shell = createShell(ex.setup, test.setup);
  const fileName = ex.fileName ?? 'skript.sh';
  shell.fs.write(shell.fs.resolve(fileName, '/home/lernende'), code);
  const result = shell.runScript(code, { args: test.args, stdin: test.stdin, name: fileName });
  const problems: string[] = [];
  const out = normalizeOutput(result.stdout);
  if (test.expectStdout !== undefined && out !== normalizeOutput(test.expectStdout)) {
    problems.push('Die Ausgabe (stdout) weicht von der erwarteten ab.');
  }
  for (const t of test.expectStdoutContains ?? []) {
    if (!result.stdout.includes(t)) problems.push(`Die Ausgabe enthält nicht „${t}“.`);
  }
  for (const t of test.expectStderrContains ?? []) {
    if (!result.stderr.includes(t)) problems.push(`Die Fehlerausgabe (stderr) enthält nicht „${t}“.`);
  }
  if (test.expectExit !== undefined && result.exitCode !== test.expectExit) {
    problems.push(`Exit-Code ist ${result.exitCode}, erwartet ${test.expectExit}.`);
  }
  for (const f of test.expectFiles ?? []) {
    const path = shell.fs.resolve(f.path, '/home/lernende');
    const exists = shell.fs.exists(path);
    const wantExists = f.exists ?? true;
    if (exists !== wantExists) {
      problems.push(wantExists ? `Datei ${f.path} fehlt.` : `Datei ${f.path} sollte nicht (mehr) existieren.`);
      continue;
    }
    if (!exists) continue;
    if (!shell.fs.isFile(path)) {
      if (f.contains !== undefined || f.equals !== undefined) problems.push(`${f.path} ist keine Datei.`);
      continue;
    }
    const content = shell.fs.read(path);
    if (f.contains !== undefined && !content.includes(f.contains)) {
      problems.push(`${f.path} enthält nicht „${f.contains}“.`);
    }
    if (f.equals !== undefined && normalizeOutput(content) !== normalizeOutput(f.equals)) {
      problems.push(`Inhalt von ${f.path} stimmt nicht.`);
    }
  }
  return { name: test.name, passed: problems.length === 0, problems, args: test.args ?? [], stdin: test.stdin, result };
}

export function checkRequires(ex: ScriptExercise, code: string): string[] {
  return (ex.requires ?? []).filter((r) => !new RegExp(r.pattern, 'm').test(code)).map((r) => r.message);
}

export function expectedForTest(ex: ScriptExercise, test: ScriptTest): RunResult {
  return runScriptTest(ex, ex.solution, test).result;
}

export function shuffle<T>(arr: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
