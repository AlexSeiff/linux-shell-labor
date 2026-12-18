import { expect, type Page } from '@playwright/test';
import type { Exercise, Unit } from '../src/content/types';
import { unit as u01 } from '../src/content/units/u01-kommandozeile';
import { unit as u02 } from '../src/content/units/u02-erstes-skript';
import { unit as u03 } from '../src/content/units/u03-variablen';
import { unit as u04 } from '../src/content/units/u04-bedingungen';
import { unit as u05 } from '../src/content/units/u05-schleifen';
import { unit as u06 } from '../src/content/units/u06-funktionen';
import { unit as u07 } from '../src/content/units/u07-ein-ausgabe';
import { unit as u08 } from '../src/content/units/u08-praxis';

export const units: Unit[] = [u01, u02, u03, u04, u05, u06, u07, u08];

/** Übung samt Fundort (Einheit, Lektion 1-basiert). */
export function findExercise<K extends Exercise['kind']>(id: string, kind: K) {
  for (const u of units) {
    for (let i = 0; i < u.lessons.length; i++) {
      for (const b of u.lessons[i]!.blocks) {
        if (b.type === 'exercise' && b.exercise.id === id) {
          if (b.exercise.kind !== kind) throw new Error(`${id} ist ${b.exercise.kind}, nicht ${kind}`);
          return { exercise: b.exercise as Extract<Exercise, { kind: K }>, unitId: u.id, lesson: i + 1 };
        }
      }
    }
  }
  throw new Error(`Übung ${id} nicht gefunden`);
}

/** Erste Übung einer Art in den Inhalten. */
export function firstExercise<K extends Exercise['kind']>(kind: K, filter: (e: Extract<Exercise, { kind: K }>) => boolean = () => true) {
  for (const u of units) {
    for (let i = 0; i < u.lessons.length; i++) {
      for (const b of u.lessons[i]!.blocks) {
        if (b.type === 'exercise' && b.exercise.kind === kind && filter(b.exercise as Extract<Exercise, { kind: K }>)) {
          return { exercise: b.exercise as Extract<Exercise, { kind: K }>, unitId: u.id, lesson: i + 1 };
        }
      }
    }
  }
  throw new Error(`Keine Übung der Art ${kind}`);
}

/** Öffnet die Lektion und liefert die Übungskarte. */
export async function openExercise(page: Page, where: { exercise: { id: string }; unitId: string; lesson: number }) {
  await page.goto(`./#/einheit/${where.unitId}/${where.lesson}`);
  const card = page.locator(`[id="${where.exercise.id}"]`);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  return card;
}

/** Text so, wie ihn die App für Optionen anzeigt (Inline-Markdown ohne Backticks/Sternchen). */
export function plain(md: string): string {
  return md.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*\s][^*]*)\*/g, '$1');
}

/** Startet mit leerem Fortschritt; Fehler im Browser lassen den Test scheitern. */
export async function fresh(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  return errors;
}
