// Sid, 2026-12-21 (decide-bsize-batch-from-scaled-print, Mark's answer record-knows-factor): captures the built Record batch pen that the board BS_Record (bsize.py) is drawn over.
//   node bsize-record-capture.mjs <dist built from the commit to draw over, never app/dist> [commit] [shots folder]   -> bsize-record-capture.json
// WebKit, 1366 x 1024, coarse pointer; the dist served read-only on a throwaway 127.0.0.1 port; one throwaway context seeded by the app on first load. Coconut, version 2.
//   1. pen: Record another pressed, the churn date filled, nothing under As made: the recording pen as built.
//   2. typed: the same pen with every As made amount typed at twice the plan: what a batch made from a x 2 print looks like today.
//   3. saved: Save batch pressed: the batch as it reads today, its As made beside the plan as written.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2]); const SHOTS = process.argv[4] || null;
const out = { dist: 'scratch build', commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString(), version: 'coconut-v2' };
const dead = setTimeout(() => { console.log('TIMEOUT', Object.keys(out).join(' ')); process.exit(2); }, 180000);
const bake = (sel) => { const root = document.querySelector(sel); if (!root) return null; const c = root.cloneNode(true);
  const lf = root.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = root.getBoundingClientRect(); return { html: c.outerHTML.replace(/ data-discover="true"/g, ''), x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; };
const boxes = (sels) => { const r1 = (n) => Math.round(n * 10) / 10; const o = {}; for (const s of sels) { const e = document.querySelector(s); if (!e) { o[s] = null; continue; } const b = e.getBoundingClientRect(); o[s] = { x: r1(b.x), y: r1(b.y + scrollY), w: r1(b.width), h: r1(b.height) }; } return o; };
const SELS = ['.shell__main', '.recipe-page', '.ingredient-table-region', '.ingredient-table', '.ingredient-table tfoot tr', '.table-small-print', '.notebook-log', '.ingredient-table__as-made-field', '.save-ceremony'];
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  await page.goto(appUrl + '/notebook/coconut/coconut-v2', { waitUntil: 'load' }); await page.waitForSelector('.notebook-version'); await page.waitForTimeout(1200);
  out.head = await page.evaluate(bake, '.shell__head'); out.rest = await page.evaluate(bake, '.shell__main'); out.restBoxes = await page.evaluate(boxes, SELS);
  for (let i = 0; i < 6; i++) { await page.locator('button', { hasText: /^Record (another|batch)$/ }).first().click(); try { await page.waitForSelector('.ingredient-table__as-made-field', { timeout: 1500 }); break; } catch { /* a first click after a navigation can miss */ } }
  await page.locator('.notebook-log input[type=date]').first().fill('2026-12-12'); await page.waitForTimeout(500);
  out.pen = await page.evaluate(bake, '.shell__main'); out.penBoxes = await page.evaluate(boxes, SELS); await shot('rec-pen');
  out.fields = await page.evaluate(() => [...document.querySelectorAll('.ingredient-table__as-made-field')].map((e) => [e.getAttribute('aria-label'), e.closest('tr').querySelector('.ingredient-table__plan-grams')?.textContent]));
  const f = page.locator('.ingredient-table__as-made-field'); for (let i = 0; i < await f.count(); i++) await f.nth(i).fill(String(parseFloat(out.fields[i][1]) * 2));
  await page.waitForTimeout(400); out.typed = await page.evaluate(bake, '.shell__main'); await shot('rec-typed');
  await page.locator('button', { hasText: /^Save batch$/ }).first().click(); await page.waitForSelector('.ingredient-table__as-made-field', { state: 'detached' }); await page.waitForTimeout(800);
  out.saved = await page.evaluate(bake, '.shell__main'); out.savedBoxes = await page.evaluate(boxes, SELS); out.savedUrl = page.url().replace(appUrl, ''); await shot('rec-saved');
  out.savedLog = await page.evaluate(() => document.querySelector('.notebook-log')?.innerText.slice(0, 900));
} catch (e) { console.log('ERR', String(e.message).slice(0, 700)); out.error = String(e.message); } finally { await browser.close(); await close(); }
await writeFile(path.join(HERE, 'bsize-record-capture.json'), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) console.log(k, v && v.html ? `${v.html.length}ch ${Math.round(v.w)}x${Math.round(v.h)}` : JSON.stringify(v).slice(0, 900));
clearTimeout(dead); process.exit(out.error ? 1 : 0);
