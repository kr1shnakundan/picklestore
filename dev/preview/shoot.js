/*
 * Screenshots of the preview pages (dev only).
 * Usage: node dev/preview/shoot.js out/home.html [width=1440] [name]
 * Needs playwright (or playwright-core with a Chromium path in PB_CHROME).
 * Writes a full-page PNG and one PNG per section into dev/preview/out/shots/.
 */
const path = require('path');
const fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }

(async () => {
  const file = path.resolve(__dirname, process.argv[2] || 'out/home.html');
  const width = Number(process.argv[3] || 1440);
  const name = process.argv[4] || path.basename(file, '.html') + '-' + width;
  const opts = {};
  if (process.env.PB_CHROME) opts.executablePath = process.env.PB_CHROME;
  if (process.env.PB_CHROME_ARGS) opts.args = JSON.parse(process.env.PB_CHROME_ARGS);
  const browser = await chromium.launch(opts);
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(90000);
  await page.goto('file://' + file);
  await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => i.setAttribute('loading', 'eager')));
  // PB_HIDE_FIXED=1 hides the fixed sticky bar so full-page shots are not covered by it
  if (process.env.PB_HIDE_FIXED) await page.addStyleTag({ content: '.pdp-sticky{display:none!important}#SiteHeaderFixed{position:absolute!important}' });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.fonts.ready);
  const dir = path.join(__dirname, 'out/shots');
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, name + '.png'), fullPage: true });
  const secs = await page.$$('[data-pv]');
  let i = 0;
  for (const s of secs) {
    const type = await s.getAttribute('data-pv');
    const box = await s.boundingBox();
    if (!box || box.height < 2) continue;
    // shoot the viewport around the section rather than an element shot:
    // sections with moving parts (reviews, reels) never count as "stable"
    const h = Math.ceil(box.height);
    await page.setViewportSize({ width, height: Math.max(600, Math.min(h, 4000)) });
    await s.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(300);
    const b = await s.boundingBox();
    await page.screenshot({ path: path.join(dir, `${name}-${String(++i).padStart(2, '0')}-${type}.png`), clip: { x: 0, y: Math.max(0, b.y), width, height: Math.min(b.height, 4000) } });
  }
  console.log('shots in', dir);
  await browser.close();
})();
