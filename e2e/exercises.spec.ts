import { expect, test } from '@playwright/test';
import { findExercise, firstExercise, fresh, openExercise } from './helpers';

const xp = (page: import('@playwright/test').Page) => page.locator('.xp-pill');

let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = await fresh(page);
});
test.afterEach(() => {
  expect(errors, 'Fehler in der Browser-Konsole').toEqual([]);
});

test('Quiz: falsche Antwort, dann richtige – XP werden gutgeschrieben', async ({ page }) => {
  const where = findExercise('u01-prompt-1', 'quiz');
  const card = await openExercise(page, where);
  const wrong = where.exercise.options.findIndex((_, i) => i !== where.exercise.answer);
  await card.locator('.option').nth(wrong).click();
  await expect(card.locator('.feedback.err')).toBeVisible();
  await card.locator('.option').nth(where.exercise.answer).click();
  await expect(card).toHaveClass(/solved/);
  await expect(card.locator('.explain-box')).toBeVisible();
  await expect(xp(page)).toContainText('10 XP');
});

test('Mehrfachauswahl', async ({ page }) => {
  const where = findExercise('u01-befehl-2', 'multi');
  const card = await openExercise(page, where);
  for (const i of where.exercise.answers) await card.locator('.option').nth(i).click();
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Lückentext: erst falsch, dann richtig', async ({ page }) => {
  const where = findExercise('u01-pfad-3', 'fill');
  const card = await openExercise(page, where);
  const answers = [...where.exercise.code.matchAll(/\{\{([^}]*)\}\}/g)].map((m) => m[1]!.split('|')[0]!);
  const gaps = card.locator('.gap');
  await expect(gaps).toHaveCount(answers.length);
  for (let i = 0; i < answers.length; i++) await gaps.nth(i).fill('falsch');
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card.locator('.gap.wrong')).toHaveCount(answers.length);
  for (let i = 0; i < answers.length; i++) await gaps.nth(i).fill(answers[i]!);
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Reihenfolge mit den Pfeiltasten herstellen', async ({ page }) => {
  const where = findExercise('u01-dateien-5', 'order');
  const card = await openExercise(page, where);
  const target = where.exercise.lines;
  for (let i = 0; i < target.length; i++) {
    const current = (await card.locator('.order-item code').allTextContents()).map((t) => t.replace(/ /g, ' ').trimEnd());
    let from = current.findIndex((t, k) => k >= i && t === target[i]!.trimEnd());
    expect(from, `Zeile „${target[i]}“ nicht gefunden`).toBeGreaterThanOrEqual(i);
    while (from > i) {
      await card.locator('.order-item').nth(from).getByRole('button', { name: 'nach oben' }).click();
      from--;
    }
  }
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Zuordnen', async ({ page }) => {
  const where = findExercise('u01-prompt-2', 'match');
  const card = await openExercise(page, where);
  const selects = card.locator('select');
  for (let i = 0; i < where.exercise.pairs.length; i++) {
    await selects.nth(i).selectOption({ label: where.exercise.pairs[i]!.right.replace(/`/g, '') });
  }
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Fehler finden', async ({ page }) => {
  const where = findExercise('u02-shebang-1', 'bug');
  const card = await openExercise(page, where);
  for (const n of where.exercise.bugLines) await card.locator('.bug-line').nth(n - 1).click();
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Ausgabe vorhersagen: Auswahl und Freitext', async ({ page }) => {
  const withOptions = firstExercise('predict', (e) => !!e.options);
  let card = await openExercise(page, withOptions);
  const idx = withOptions.exercise.options!.findIndex((o) => o.trim() === withOptions.exercise.expected.trim());
  await card.locator('.option').nth(idx).click();
  await expect(card).toHaveClass(/solved/);

  const free = firstExercise('predict', (e) => !e.options);
  card = await openExercise(page, free);
  await card.locator('textarea').fill('ganz falsch');
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card.locator('.feedback.err')).toBeVisible();
  await card.locator('textarea').fill(free.exercise.expected + '\n');
  await card.getByRole('button', { name: 'Prüfen' }).click();
  await expect(card).toHaveClass(/solved/);
});

test('Terminal-Aufgabe: Ziele werden live abgehakt', async ({ page }) => {
  const where = findExercise('u01-prompt-3', 'terminal');
  const card = await openExercise(page, where);
  const input = card.getByRole('textbox', { name: 'Befehl eingeben' });
  await expect(card.locator('.checklist li.done')).toHaveCount(0);
  for (const cmd of where.exercise.solution) {
    await input.fill(cmd);
    await input.press('Enter');
  }
  await expect(card.locator('.checklist li.done')).toHaveCount(where.exercise.checks.length);
  await expect(card).toHaveClass(/solved/);
  await expect(card.locator('.shell-screen')).toContainText('lernende');
});

test('Terminal: Here-Doc über mehrere Zeilen, Verlauf und Tab-Vervollständigung', async ({ page }) => {
  const where = findExercise('u02-praxis-2', 'terminal');
  const card = await openExercise(page, where);
  const input = card.getByRole('textbox', { name: 'Befehl eingeben' });
  for (const cmd of where.exercise.solution) {
    await input.fill(cmd);
    await input.press('Enter');
  }
  await expect(card).toHaveClass(/solved/);
  await input.press('ArrowUp');
  await expect(input).toHaveValue(where.exercise.solution.at(-1)!);
  await input.fill('cat zaeh');
  await input.press('Tab');
  await expect(input).toHaveValue('cat zaehler.sh ');
});

test('Skript-Aufgabe: Vorlage fällt durch, eigene Lösung besteht, Entwurf bleibt gespeichert', async ({ page }) => {
  const where = findExercise('u02-shebang-3', 'script');
  const card = await openExercise(page, where);
  const check = card.getByRole('button', { name: /Prüfen \(/ });
  await check.click();
  await expect(card.locator('.test-row.fail').first()).toBeVisible();
  const editor = card.getByRole('textbox', { name: /^Skript / });
  await editor.fill(where.exercise.solution);
  await card.getByRole('button', { name: '▶ Ausführen' }).click();
  await expect(card.locator('.run-output')).toContainText('[Exit-Code 0]');
  await check.click();
  await expect(card.locator('.test-row.fail')).toHaveCount(0);
  await expect(card).toHaveClass(/solved/);
  await expect(xp(page)).toContainText('30 XP');

  await page.reload();
  const again = page.locator(`[id="${where.exercise.id}"]`);
  await expect(again.getByRole('textbox', { name: /^Skript / })).toHaveValue(where.exercise.solution);
  await expect(again.locator('.ex-status')).toHaveText('✓ gelöst');
});

test('Tipps und „Lösung zeigen“ – aufgedeckte Lösungen bringen keine XP', async ({ page }) => {
  const where = findExercise('u01-prompt-1', 'quiz');
  const card = await openExercise(page, where);
  if (where.exercise.hints?.length) {
    await card.getByRole('button', { name: /Tipp 1\// }).click();
    await expect(card.locator('.hint-box')).toHaveCount(1);
  }
  await card.getByRole('button', { name: /Lösung zeigen/ }).click();
  await expect(card.locator('.option.right')).toHaveCount(1);
  await expect(card.locator('.ex-status')).toHaveText('Lösung angesehen');
  await expect(xp(page)).toContainText('0 XP');
});
