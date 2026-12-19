import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { findExercise, fresh, openExercise, units } from './helpers';

test('Startseite zeigt alle Einheiten und führt in die erste Lektion', async ({ page }) => {
  const errors = await fresh(page);
  await page.goto('./');
  await expect(page.locator('.unit-card')).toHaveCount(units.length);
  await page.getByRole('link', { name: /Jetzt starten/ }).click();
  await expect(page.locator('.lesson-head h1')).toHaveText(units[0]!.lessons[0]!.title);
  expect(errors).toEqual([]);
});

test('Jede Lektion lädt ohne Fehler und ohne seitliches Überlaufen', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await fresh(page);
  for (const u of units) {
    for (let i = 0; i < u.lessons.length; i++) {
      await page.goto(`./#/einheit/${u.id}/${i + 1}`);
      await expect(page.locator('.lesson-head h1')).toHaveText(u.lessons[i]!.title);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${u.id} Lektion ${i + 1}`).toBeLessThanOrEqual(0);
    }
  }
  expect(errors).toEqual([]);
});

test('Navigation zwischen Lektionen und zurück zur Übersicht', async ({ page }) => {
  await fresh(page);
  const u = units[1]!;
  await page.goto(`./#/einheit/${u.id}/1`);
  await page.getByRole('link', { name: new RegExp(`nächste Lektion.*${u.lessons[1]!.title}`) }).click();
  await expect(page.locator('.lesson-head h1')).toHaveText(u.lessons[1]!.title);
  await page.getByRole('link', { name: '← Alle Einheiten' }).click();
  await expect(page.locator('.unit-card')).toHaveCount(units.length);
});

test('Fortschritt: bleibt nach Neuladen, lässt sich exportieren, zurücksetzen und importieren', async ({ page }) => {
  await fresh(page);
  const where = findExercise('u01-prompt-1', 'quiz');
  const card = await openExercise(page, where);
  await card.locator('.option').nth(where.exercise.answer).click();
  await expect(page.locator('.xp-pill')).toContainText('10 XP');
  await page.reload();
  await expect(page.locator('.xp-pill')).toContainText('10 XP');

  await page.goto('./');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exportieren/ }).click()]);
  const file = await download.path();
  const data = JSON.parse(readFileSync(file, 'utf8')) as { app: string; progress: { solved: Record<string, number> } };
  expect(data.app).toBe('shell-labor');
  expect(Object.keys(data.progress.solved)).toEqual([where.exercise.id]);

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Zurücksetzen' }).click();
  await expect(page.locator('.xp-pill')).toContainText('0 XP');

  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.locator('.xp-pill')).toContainText('10 XP');
});

test('Labor: Skript speichern, im Editor ausführen und im Terminal starten', async ({ page }) => {
  await fresh(page);
  await page.goto('./#/labor');
  await page.getByRole('textbox', { name: 'Skript bearbeiten' }).fill('#!/bin/bash\necho "Hi, ${1:-du}!"\n');
  await page.getByRole('textbox', { name: 'Argumente' }).fill('Mira');
  await page.getByRole('button', { name: /speichern & ausführen/ }).click();
  await expect(page.locator('.run-output')).toContainText('Hi, Mira!');

  const term = page.getByRole('textbox', { name: 'Befehl eingeben' });
  await term.fill('chmod +x hallo.sh && ./hallo.sh Sam');
  await term.press('Enter');
  await expect(page.locator('.shell-screen')).toContainText('Hi, Sam!');
  await term.fill('ls');
  await term.press('Enter');
  await expect(page.locator('.lab-files')).toContainText('hallo.sh');
});

test('Labor: Dateien, Ordner und Editor bleiben nach dem Neuladen erhalten; Zurücksetzen fragt nach', async ({ page }) => {
  await fresh(page);
  await page.goto('./#/labor');
  const term = page.getByRole('textbox', { name: 'Befehl eingeben' });
  for (const cmd of ['mkdir -p arbeit && cd arbeit', 'echo "#!/bin/bash" > tool.sh && chmod +x tool.sh']) {
    await term.fill(cmd);
    await term.press('Enter');
  }
  await page.getByRole('textbox', { name: 'Skript bearbeiten' }).fill('echo gespeichert\n');
  await page.reload();

  await expect(page.getByRole('textbox', { name: 'Skript bearbeiten' })).toHaveValue('echo gespeichert\n');
  await expect(page.locator('.shell-input-row .shell-prompt')).toContainText('~/arbeit');
  await term.fill('ls -l tool.sh');
  await term.press('Enter');
  await expect(page.locator('.shell-screen')).toContainText('-rwxr-xr-x');

  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: /alles zurücksetzen/ }).click();
  await expect(page.locator('.lab-files')).toContainText('arbeit/');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /alles zurücksetzen/ }).click();
  await expect(page.locator('.lab-files')).not.toContainText('arbeit/');
  await page.reload();
  await expect(page.locator('.lab-files')).not.toContainText('arbeit/');
  await expect(page.getByRole('textbox', { name: 'Skript bearbeiten' })).toHaveValue(/Begrüßt die Person/);
});

test('Offline: nach dem ersten Besuch ohne Netz nutzbar, Manifest vorhanden', async ({ page, context }) => {
  await fresh(page);
  await page.goto('./#/einheit/u01/3');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // Warten, bis jede in index.html verlinkte Datei im Cache liegt
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const cached = new Set((await (await caches.open('shell-labor-v1')).keys()).map((k) => k.url));
          const linked = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[href*="assets/"]')].map(
            (e) => ('src' in e && e.src) || (e as HTMLLinkElement).href,
          );
          return linked.filter((u) => !cached.has(u));
        }),
      { timeout: 10_000 },
    )
    .toEqual([]);
  const manifest = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json() as Promise<{ name: string; icons: unknown[] }>);
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.lesson-head h1')).toBeVisible();
  const term = page.getByRole('textbox', { name: 'Befehl eingeben' }).first();
  await term.fill('echo offline geht');
  await term.press('Enter');
  await expect(page.locator('.shell-screen').first()).toContainText('offline geht');
  await page.goto('./#/spickzettel');
  await expect(page.locator('.cheat').first()).toBeVisible();
  await context.setOffline(false);
});

test('Spickzettel filtert', async ({ page }) => {
  await fresh(page);
  await page.goto('./#/spickzettel');
  const all = await page.locator('.cheat').count();
  await page.getByRole('textbox', { name: 'Spickzettel durchsuchen' }).fill('grep');
  await expect(page.locator('.cheat')).not.toHaveCount(all);
  await expect(page.locator('.cheat-row').first()).toContainText('grep');
});

test.describe('Handy', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('kein seitliches Überlaufen, Lektionsliste klappt auf', async ({ page }) => {
    await fresh(page);
    for (const hash of ['#/', '#/einheit/u07/1', '#/einheit/u02/2', '#/labor', '#/spickzettel']) {
      await page.goto('./' + hash);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, hash).toBeLessThanOrEqual(0);
    }
    await page.goto('./#/einheit/u02/2');
    await expect(page.locator('.lesson-nav')).toBeHidden();
    await page.getByRole('button', { name: /Lektionen anzeigen/ }).click();
    await expect(page.locator('.lesson-nav')).toBeVisible();
  });
});
