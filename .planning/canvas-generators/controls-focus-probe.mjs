// Sid, 2026-11-29: how the built app's one :focus-visible ring is drawn on rounded controls and on bare words, WebKit and Chrome.
//   node controls-focus-probe.mjs <dist> <out>   -> <out>/focus-<engine>-<key>.png (3x crops) and a table on stdout
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const [DIST, OUT] = process.argv.slice(2); const { appUrl, close } = await startServers({ appRoot: DIST });
const targets = [['home-action', '/', '.home__action'], ['bar-place', '/', '.shell__tools a.shell__place'], ['notebook-action', '/notebook', '.notebook-action'], ['notebook-link', '/notebook', '.notebook-link'], ['text-control', '/notebook', '.text-control'], ['fold-row', '/notebook', '.fold-row'], ['home-link', '/', 'main a:not([class*="action"])']];
const res = [];
for (const [name, b] of [['webkit', await webkit.launch()], ['chromium', await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })]]) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 3 }); const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  for (const [key, route, sel] of targets) { try {
    await page.goto(appUrl + route, { waitUntil: 'load' }); await page.waitForSelector('.shell'); await page.waitForTimeout(900);
    if (route === '/notebook') { const l = page.locator('main a[href*="/recipe"], main a[href*="/notebook/"]').first(); if (await l.count()) { await l.click(); await page.waitForTimeout(900); } }
    const has = await page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return false; e.setAttribute('data-probe', '1'); return true; }, sel);
    if (!has) { res.push({ engine: name, key, note: 'not found on ' + page.url() }); continue; }
    let hit = false; for (let i = 0; i < 120 && !hit; i++) { await page.keyboard.press(name === 'webkit' ? 'Alt+Tab' : 'Tab'); hit = await page.evaluate(() => document.activeElement?.hasAttribute('data-probe')); }
    const m = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { tag: e.tagName, cls: e.className.toString().slice(0, 40), text: e.textContent.trim().slice(0, 24), visible: e.matches(':focus-visible'), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} off ${s.outlineOffset}`, radius: s.borderRadius, display: s.display, x: q.x, y: q.y, w: q.width, h: q.height }; });
    await page.screenshot({ path: `${OUT}/focus-${name}-${key}.png`, clip: { x: Math.max(0, m.x - 10), y: Math.max(0, m.y - 10), width: Math.min(m.w, 260) + 20, height: m.h + 20 } });
    res.push({ engine: name, key, reached: hit, ...m }); } catch (e) { res.push({ engine: name, key, error: String(e).slice(0, 120) }); } }
  await b.close(); }
await close(); console.log(JSON.stringify(res, null, 1));
