import { test } from '@playwright/test';
import { findExercise, openExercise } from './helpers';

// Erzeugt die Bilder für die README. Aufruf: SCREENSHOTS=1 npx playwright test screenshots
test.skip(!process.env.SCREENSHOTS, 'nur auf Wunsch');
test.use({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1 });

const out = (name: string) => `docs/screenshots/${name}.png`;

test('README-Bilder', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.screenshot({ path: out('start') });

  await page.goto('./#/einheit/u05/1');
  const trace = page.locator('.trace').first();
  await trace.scrollIntoViewIfNeeded();
  for (let i = 0; i < 3; i++) await trace.getByRole('button', { name: 'weiter ▶' }).click();
  await page.evaluate(() => {
    const el = document.querySelector('.trace')!;
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90);
  });
  await page.screenshot({ path: out('ablauf') });

  const where = findExercise('u02-shebang-3', 'script');
  const card = await openExercise(page, where);
  await card.getByRole('textbox', { name: /^Skript / }).fill(where.exercise.solution);
  await card.getByRole('button', { name: /Prüfen \(/ }).click();
  await page.waitForTimeout(2600);
  await page.evaluate((id) => {
    const el = document.getElementById(id)!;
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90);
  }, where.exercise.id);
  await page.screenshot({ path: out('skript-uebung') });

  await page.goto('./#/labor');
  const term = page.getByRole('textbox', { name: 'Befehl eingeben' });
  for (const cmd of ['ls', 'grep ERROR projekt/logs/app.log | wc -l', 'bash hallo.sh Welt']) {
    await term.fill(cmd);
    await term.press('Enter');
  }
  await page.screenshot({ path: out('labor') });
});
