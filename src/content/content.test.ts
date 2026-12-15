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
