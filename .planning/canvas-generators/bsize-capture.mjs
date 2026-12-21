// Sid, 2026-12-21 (Balance and batch size milestone; Mark's answers of that day on decide-balance-and-batch-size-home and decide-scaled-batch-saves-as, "both"):
// captures the built pages the batch size boards (bsize.py) are drawn over, so each starts from the built page.
//   node bsize-capture.mjs <dist built from the commit to draw over, never app/dist> [commit] [shots folder]   -> bsize-capture.json
// WebKit, 1366 x 1024, coarse pointer (hasTouch); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process); one throwaway
// context with its own IndexedDB, seeded by the app on first load. The recipe is the seed's Coconut, version 2 (800.5 g, Coconut Milk 200 g): Mark's "full can" case.
//   1. The version page at rest: the bar and the main column.
//   2. Next version opened on it: the pen as built (the main column, baked), with the regions' boxes.
//   3. The print route for the same version: its head and the Sheet's first page, as the screen shows them.
//   4. The build's one stylesheet.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2]); const SHOTS = process.argv[4] || null;
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString(), recipe: 'coconut', version: 'coconut-v2' };
const dead = setTimeout(() => { console.log('TIMEOUT', Object.keys(out).join(' ')); process.exit(2); }, 180000);
const bake = (sel) => { const root = document.querySelector(sel); if (!root) return null; const c = root.cloneNode(true);
  const lf = root.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = root.getBoundingClientRect(); return { html: c.outerHTML.replace(/ data-discover="true"/g, ''), x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; };
const boxes = (sels) => { const r1 = (n) => Math.round(n * 10) / 10; const o = {}; for (const s of sels) { const e = document.querySelector(s); if (!e) { o[s] = null; continue; } const b = e.getBoundingClientRect(); o[s] = { x: r1(b.x), y: r1(b.y + scrollY), w: r1(b.width), h: r1(b.height) }; } return o; };
const { appUrl, close } = await startServers({ appRoot: DIST });
const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const V = '/notebook/coconut/coconut-v2';
  await page.goto(appUrl + V, { waitUntil: 'load' }); await page.waitForSelector('.notebook-version'); await page.waitForTimeout(1200);
  out.coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  out.head = await page.evaluate(bake, '.shell__head'); out.rest = await page.evaluate(bake, '.shell__main'); await shot('rest');
  out.restButtons = await page.evaluate(() => [...document.querySelectorAll('.shell__main button, .shell__main a')].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 40));
  // ---- the pen ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  for (let i = 0; i < 6; i++) { await page.locator('button', { hasText: /^Next version$/ }).first().click(); try { await page.waitForSelector('.notebook-ceremony', { timeout: 1500 }); break; } catch { /* a first click after a navigation can miss */ } }
  await page.waitForTimeout(600);
  out.pen = await page.evaluate(bake, '.shell__main'); await shot('pen');
  out.penBoxes = await page.evaluate(boxes, ['.shell__main', '.notebook-ceremony', '.ingredient-table-region', '.ingredient-table', '.formulation-note', '.method-region', '.notebook-ceremony__actions', '.notebook-body__sheet', '.recipe-page', '.pen-foot']);
  out.penButtons = await page.evaluate(() => [...document.querySelectorAll('.shell__main button')].map((e) => e.textContent.trim()).filter(Boolean));
  out.penOrder = await page.evaluate(() => { const m = document.querySelector('.shell__main'); return [...m.querySelectorAll('section, h2, h3, .notebook-caption')].map((e) => e.tagName + '.' + (e.className || '') + ' ' + e.textContent.trim().slice(0, 50)).slice(0, 60); });
  out.penGrams = await page.evaluate(() => [...document.querySelectorAll('.ingredient-table input')].map((e) => [e.getAttribute('aria-label'), e.value, e.getAttribute('inputmode'), e.type]));
  // ---- the print route ------------------------------------------------------------------------------------------------------------------------------------------------------------
  await page.goto(appUrl + V + '/print', { waitUntil: 'load' }); await page.waitForSelector('[data-print-ready="true"]', { timeout: 20000 }); await page.waitForTimeout(800);
  out.printMain = await page.evaluate(bake, '.shell__main'); out.printHead = await page.evaluate(bake, '.print-route__head');
  out.printPictures = await page.evaluate(() => [...document.querySelectorAll('.print-route__picture')].map((e) => { const b = e.getBoundingClientRect(); return { label: e.getAttribute('aria-label'), x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; }));
  out.printSheet1 = await page.evaluate(() => { const e = document.querySelector('.print-route__picture[aria-label="Sheet, page 1"]'); const b = e.getBoundingClientRect(); return { html: e.outerHTML.replace(/ data-discover="true"/g, ''), w: b.width, h: b.height }; });
  out.printScale = await page.evaluate(() => getComputedStyle(document.querySelector('.print-route__pages')).getPropertyValue('--sheet-print-picture-scale'));
  out.printWords = await page.evaluate(() => document.querySelector('.print-route__picture[aria-label="Sheet, page 1"]').innerText.slice(0, 1500));
  await shot('print');
  await ctx.close();
  const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} catch (e) { console.log('ERR', String(e.message).slice(0, 700)); out.error = String(e.message); } finally { await browser.close(); await close(); }
await writeFile(path.join(HERE, 'bsize-capture.json'), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) if (k !== 'css') console.log(k, v && v.html ? `${v.html.length}ch ${Math.round(v.w)}x${Math.round(v.h)}` : JSON.stringify(v).slice(0, 600));
clearTimeout(dead); process.exit(out.error ? 1 : 0);
