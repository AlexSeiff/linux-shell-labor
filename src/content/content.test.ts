import { describe, expect, it } from 'vitest';
import { units, unitExercises } from './index';
import type { Exercise } from './types';
import {
  checkRequires,
  createShell,
  evaluateChecks,
  fillSolution,
  normalizeOutput,
  parseFill,
  predictOutput,
  runScriptTest,
} from '../lib/grading';

const all: Exercise[] = units.flatMap(unitExercises);

describe('Struktur', () => {
  it('hat Einheiten', () => {
    expect(units.length).toBeGreaterThan(0);
  });

  it('IDs sind eindeutig', () => {
    const ids = [...units.map((u) => u.id), ...units.flatMap((u) => u.lessons.map((l) => l.id)), ...all.map((e) => e.id)];
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dup).toEqual([]);
  });

  it('Einheitennummern sind eindeutig', () => {
    const nums = units.map((u) => u.number);
    expect(new Set(nums).size).toBe(nums.length);
  });

  for (const u of units) {
    it(`${u.id}: jede Lektion hat Inhalt`, () => {
      for (const l of u.lessons) expect(l.blocks.length, l.id).toBeGreaterThan(0);
    });
    it(`${u.id}: mehrzeilige anatomy-Blöcke haben Zeilenumbrüche`, () => {
      for (const l of u.lessons)
        for (const b of l.blocks)
          if (b.type === 'anatomy' && !b.lines) {
            b.parts.forEach((p, i) => {
              const next = b.parts[i + 1];
              if (!next || p.code.endsWith('\n')) return;
              const endsLine = /(\bdo|\bthen|\belse|\bin|\{|;;|\))\s*$/.test(p.code);
              const startsLine = /^\s{2,}\S|^(done|fi|esac|\})\b/.test(next.code);
              expect(endsLine && startsLine, `${l.id} „${b.title}“: zwischen „${p.code}“ und „${next.code}“ fehlt \\n (oder lines: true)`).toBe(false);
            });
          }
    });
    it(`${u.id}: trace-Zeilen liegen im Code`, () => {
      for (const l of u.lessons)
        for (const b of l.blocks)
          if (b.type === 'trace') {
            const n = b.code.replace(/\n$/, '').split('\n').length;
            for (const s of b.steps) expect(s.line >= 1 && s.line <= n, `${l.id}: Zeile ${s.line} > ${n}`).toBe(true);
          }
    });
  }
});

/** Ist `want` eine mögliche Verzahnung der stdout- und stderr-Zeilen? (Terminals mischen beide Ströme.) */
function matchesTerminal(want: string, stdout: string, stderr: string): boolean {
  const lines = (s: string) => (normalizeOutput(s) === '' ? [] : normalizeOutput(s).split('\n'));
  const w = lines(want);
  const o = lines(stdout);
  const e = lines(stderr);
  if (w.length !== o.length + e.length) return false;
  const seen = new Set<string>();
  const go = (i: number, j: number): boolean => {
    if (i + j === w.length) return true;
    const key = `${i},${j}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return (i < o.length && o[i] === w[i + j] && go(i + 1, j)) || (j < e.length && e[j] === w[i + j] && go(i, j + 1));
  };
  return go(0, 0);
}

describe('Ausgaben in Visualisierungen', () => {
  for (const u of units) {
    u.lessons.forEach((l) =>
      l.blocks.forEach((b, bi) => {
        const where = `${l.id} Block ${bi + 1} (${b.type})`;
        if (b.type === 'terminalDemo' && !b.illustrative) {
          it(where, () => {
            const shell = createShell(b.setup);
            for (const s of b.steps) {
              const r = shell.exec(s.cmd);
              if (s.out === undefined) continue;
              expect(matchesTerminal(s.out, r.stdout, r.stderr), `$ ${s.cmd}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}`).toBe(true);
            }
          });
        } else if (b.type === 'pipeline' && !b.illustrative) {
          it(where, () => {
            const shell = createShell(b.setup);
            const withNl = (t: string) => (t === '' || t.endsWith('\n') ? t : t + '\n');
            if (b.input && /^[\w./~-]+$/.test(b.input.label)) shell.fs.write(shell.fs.resolve(b.input.label, '/home/lernende'), withNl(b.input.text));
            let prev = b.input?.text ?? '';
            for (const s of b.stages) {
              const r = shell.exec(s.cmd, { stdin: withNl(prev) });
              expect(normalizeOutput(r.stdout), `| ${s.cmd}\nstderr: ${r.stderr}`).toBe(normalizeOutput(s.out));
              prev = s.out;
            }
          });
        } else if (b.type === 'trace' && !b.illustrative) {
          const last = [...b.steps].reverse().find((s) => s.out !== undefined);
          if (!last) return;
          it(where, () => {
            const r = createShell(b.setup).runScript(b.code, { args: b.args, stdin: b.stdin, name: b.name });
            expect(matchesTerminal(last.out!, r.stdout, r.stderr), `stdout:\n${r.stdout}\nstderr:\n${r.stderr}`).toBe(true);
          });
        }
      }),
    );
  }
});

describe('Übungen', () => {
  for (const ex of all) {
    describe(`${ex.id} (${ex.kind})`, () => {
      switch (ex.kind) {
        case 'quiz':
          it('Antwort gültig', () => expect(ex.answer).toBeLessThan(ex.options.length));
          break;
        case 'multi':
          it('Antworten gültig', () => {
            expect(ex.answers.length).toBeGreaterThan(0);
            for (const a of ex.answers) expect(a).toBeLessThan(ex.options.length);
          });
          break;
        case 'fill':
          it('hat Lücken', () => {
            expect(parseFill(ex.code).some((s) => 'answers' in s)).toBe(true);
            expect(fillSolution(ex.code)).not.toContain('{{');
          });
          break;
        case 'order':
          it('mindestens 3 Zeilen', () => expect(ex.lines.length).toBeGreaterThanOrEqual(3));
          break;
        case 'match':
          it('rechte Seiten eindeutig', () => {
            const r = ex.pairs.map((p) => p.right);
            expect(new Set(r).size).toBe(r.length);
          });
          break;
        case 'bug':
          it('Fehlerzeilen im Code', () => {
            const n = ex.code.replace(/\n$/, '').split('\n').length;
            for (const b of ex.bugLines) expect(b >= 1 && b <= n).toBe(true);
          });
          break;
        case 'predict':
          it('Shell liefert die erwartete Ausgabe', () => {
            expect(predictOutput(ex)).toBe(normalizeOutput(ex.expected));
          });
          if (ex.options) {
            it('erwartete Ausgabe ist eine der Optionen', () => {
              expect(ex.options!.filter((o) => normalizeOutput(o) === normalizeOutput(ex.expected)).length).toBe(1);
            });
          }
          break;
        case 'terminal':
          it('Musterlösung erfüllt alle Checks, Ausgangszustand nicht', () => {
            const shell = createShell(ex.setup);
            const before = evaluateChecks(shell, ex.checks, { commands: [], outputs: [] });
            expect(before.every(Boolean), 'schon vor der Aufgabe erfüllt').toBe(false);
            const ctx = { commands: [] as string[], outputs: [] as string[] };
            const log: string[] = [];
            for (const cmd of ex.solution) {
              const r = shell.exec(cmd);
              ctx.commands.push(cmd);
              ctx.outputs.push(r.stdout);
              log.push(`$ ${cmd}\n${r.stdout}${r.stderr}`);
            }
            const after = evaluateChecks(shell, ex.checks, ctx);
            const failed = ex.checks.filter((_, i) => !after[i]).map((c) => c.label);
            expect(failed, log.join('')).toEqual([]);
          });
          break;
        case 'script':
          it('Musterlösung besteht alle Tests', () => {
            expect(checkRequires(ex, ex.solution)).toEqual([]);
            for (const t of ex.tests) {
              const o = runScriptTest(ex, ex.solution, t);
              expect(o.problems, `${t.name}\nstdout:\n${o.result.stdout}\nstderr:\n${o.result.stderr}\nexit: ${o.result.exitCode}`).toEqual([]);
            }
          });
          it('Vorlage besteht nicht schon alles', () => {
            const ok = checkRequires(ex, ex.starter).length === 0 && ex.tests.every((t) => runScriptTest(ex, ex.starter, t).passed);
            expect(ok).toBe(false);
          });
          break;
      }
    });
  }
});
