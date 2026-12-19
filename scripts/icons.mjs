// Erzeugt die PNG-Icons für das Web-App-Manifest aus public/icon.svg.
// Aufruf: node scripts/icons.mjs  (braucht den Playwright-Chromium)
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [size, maskable] of [[192, false], [512, false], [512, true], [180, false]]) {
  // maskable: Motiv kleiner, damit es in der Sicherheitszone (80 %) liegt
  const inner = maskable ? Math.round(size * 0.72) : size;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;background:${maskable ? '#1b1d27' : 'transparent'};display:grid;place-items:center;width:${size}px;height:${size}px">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body>`,
  );
  const name = size === 180 ? 'apple-touch-icon.png' : maskable ? `icon-${size}-maskable.png` : `icon-${size}.png`;
  await page.screenshot({ path: new URL(`../public/${name}`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), omitBackground: !maskable && size !== 180 });
}
await browser.close();
