// Sid, 2026-11-30 (v2.1 design round 2, POLICY-01, 14-CONTEXT D-12 to D-15): captures the built Home and the built shell bar, so the round 2 boards (policy.py) draw Home
// as built and the policy page inside the shell as built, never a redrawing.
//   node policy-capture.mjs <dist built from the commit to draw over> [commit]   -> policy-capture.json
// WebKit, coarse pointer, 1366 x 1024 (Mark's iPad, landscape); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString() };
const grab = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { html: e.outerHTML, x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  await page.goto(appUrl + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await page.waitForTimeout(900);
  out.head = await page.evaluate(grab, '.shell__head');
  out.main = await page.evaluate(grab, '.shell__main');
  out.home = await page.evaluate(grab, '.home');
  out.list = await page.evaluate(grab, '.home__list');
  out.lastRow = await page.evaluate(() => { const r = [...document.querySelectorAll('.home__row')].pop(); const b = r.getBoundingClientRect(); return { y: b.y, bottom: b.bottom, h: b.height }; });
  out.page = await page.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, rows: document.querySelectorAll('.home__row').length, mainPad: getComputedStyle(document.querySelector('.shell__main')).padding, listPage: (() => { const e = document.querySelector('.list-page'); const s = getComputedStyle(e); return { pad: s.padding, maxW: s.maxWidth, w: e.getBoundingClientRect().width, x: e.getBoundingClientRect().x }; })(), homeBottomPad: getComputedStyle(document.querySelector('.home')).paddingBottom }));
  await ctx.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };   // the build's one stylesheet, library CSS included, in the order the build puts it
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'policy-capture.json'), JSON.stringify(out, null, 1)); console.log(Object.entries(out).map(([k, v]) => `${k}:${v && v.html ? v.html.length + 'ch ' + v.w + 'x' + v.h : v && v.text ? v.file + ' ' + v.text.length + 'ch' : JSON.stringify(v)}`).join('\n')); }
