// Sid, 2026-12-12 (v2.1 design round 4, Phases 16 to 18): captures the built shell bar, Home, a recipe page with nothing open and the same page with the batch pen
// open and typed in, so the round 4 boards (p16.py) draw every page as built and add only the new parts. Also asks the build what the boards' notes rest on: the bar's
// boxes at 1366 and in the fly-out range down to 724, its Tab order, and where the page notice stands on the pen page (Import pressed with the pen open, so the build
// puts its own notice in its own place; the board swaps only the words).
//   node p16-capture.mjs <dist built from the commit to draw over> [commit]   -> p16-capture.json
// WebKit, coarse pointer, 1366 x 1024 (Mark's iPad, landscape); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
// No service worker update is taken (a plain static server serves one build), so the build never offers Update here: the boards add it with the built Bar button's markup.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString() };
const PEN = '/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1';
const r1 = (n) => Math.round(n * 10) / 10;
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const bar = () => { const box = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; };
  const t = document.querySelector('.shell__tools');
  return { width: innerWidth, head: box(document.querySelector('.shell__head')), tools: box(t), gap: getComputedStyle(t).columnGap, padR: getComputedStyle(document.querySelector('.shell__head')).paddingRight,
    items: [...t.children].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ words: e.textContent.trim(), ...box(e) })),
    lead: box(document.querySelector('.shell__lead')), scrollW: document.documentElement.scrollWidth }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(10000);
  await page.goto(appUrl + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await page.waitForTimeout(900);
  out.head = await page.evaluate(grab, '.shell__head'); out.homeMain = await page.evaluate(grab, '.shell__main'); out.bar = await page.evaluate(bar);
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  out.tabOrder = [];
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); out.tabOrder.push(await page.evaluate(() => { const e = document.activeElement; return e ? (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) : null; })); }
  // The bar as built across the fly-out range (724 to 1589 draws the same bar; only the room changes).
  out.barAt = {};
  for (const w of [1099, 1024, 900, 775, 760, 724]) { await page.setViewportSize({ width: w, height: 1024 }); await page.waitForTimeout(250); out.barAt[w] = await page.evaluate(bar); }
  await page.setViewportSize({ width: 1366, height: 1024 }); await page.waitForTimeout(250);
  // A recipe page with nothing open, at its top.
  await page.goto(appUrl + PEN, { waitUntil: 'load' }); await page.waitForSelector('.notebook-log'); await page.waitForTimeout(700);
  out.recipeHead = await page.evaluate(grab, '.shell__head'); out.recipeMain = await page.evaluate(grab, '.shell__main');
  out.recipeNotice = await page.evaluate(() => { const n = document.querySelector('.page-status'); return n ? { html: n.outerHTML, text: n.textContent } : null; });
  // The same page with Record another open and typed in, scrolled to the pen; then Import pressed, refused, so the notice stands where the build puts it.
  await page.getByRole('button', { name: /record another/i }).first().click(); await page.waitForTimeout(400);
  await page.locator('.notebook-log input[type=date]').nth(0).fill('2026-12-12');
  await page.getByLabel('At the machine').first().fill('Bowl frozen overnight. Base rested 4 h.');
  await page.waitForTimeout(600);
  out.penScroll = await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="At the machine"]'); const pen = ta.closest('form') || ta.closest('section') || ta.parentElement; const b = pen.getBoundingClientRect(); const y = Math.max(0, Math.round(window.scrollY + b.top - 140)); window.scrollTo(0, y); return { y }; });
  await page.waitForTimeout(300); out.penScroll.y = await page.evaluate(() => window.scrollY);
  out.penHead = await page.evaluate(grab, '.shell__head'); out.penMain = await page.evaluate(grab, '.shell__main');
  await page.getByRole('button', { name: 'Import', exact: true }).click(); await page.waitForTimeout(500);
  out.penNoticeMain = await page.evaluate(grab, '.shell__main');
  out.notice = await page.evaluate(() => { const n = document.querySelector('.page-status'); const b = n.getBoundingClientRect(); return { words: n.textContent, html: n.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height, bottomGap: innerHeight - b.bottom }; });
  await ctx.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p16-capture.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).map(([k, v]) => `${k}: ${v && v.html ? v.html.length + 'ch ' + r1(v.w || 0) + 'x' + r1(v.h || 0) : v && v.text ? v.file + ' ' + v.text.length + 'ch' : JSON.stringify(v).slice(0, 600)}`).join('\n')); }
