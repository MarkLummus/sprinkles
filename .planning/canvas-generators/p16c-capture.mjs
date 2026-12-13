// Sid, 2026-12-13 (v2.1 design round 4, option C of decide-p17-bar-724-to-1099): captures Home at the two widths where p16c.py draws the Tools list open over a page,
// 1024 (the iPad held upright) and 724 (the narrowest window that has the bar's tools), and the bar at 1024, so the open list is drawn over the build's own page at the
// width it stands at. The page's CSS changes at 1099, 983 and 759, so each width is drawn with the build's stylesheet resolved for that width (p16c.py), not the 1366 one.
//   node p16c-capture.mjs <dist built from the commit p16-capture.mjs drew over> [commit]   -> p16c-capture.json
// WebKit, coarse pointer; the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', at: new Date().toISOString() };
const grab = (sel) => { const e = document.querySelector(sel); const b = e.getBoundingClientRect(); return { html: e.outerHTML, w: b.width, h: b.height }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  for (const [w, h] of [[1024, 1366], [724, 1024]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(10000);
    await page.goto(appUrl + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await page.waitForTimeout(900);
    out['home' + w] = { head: await page.evaluate(grab, '.shell__head'), main: await page.evaluate(grab, '.shell__main'), width: await page.evaluate(() => innerWidth) };
    await ctx.close();
  }
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p16c-capture.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).map(([k, v]) => `${k}: ${v && v.main ? `head ${v.head.html.length}ch, main ${v.main.html.length}ch ${v.main.w}x${v.main.h}` : JSON.stringify(v)}`).join('\n')); }
