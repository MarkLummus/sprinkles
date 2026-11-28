// Sid, 2026-11-27: the boards of landscape.py against the build. Every panel of <out>/measure.html is laid out in WebKit (and Chrome with "chromium"); a panel's page height must
// equal the height WebKit measured for the same state in the scratch build (data-want), and no panel may scroll sideways. Each panel is also photographed for the side-by-side look.
//   node landscape-measure.mjs <out>/measure.html <shots dir> [chromium]   -> landscape-measure.json
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SHOTS = path.resolve(process.argv[3]); await mkdir(SHOTS, { recursive: true }); const ch = process.argv[4] === 'chromium';
const browser = ch ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await webkit.launch();
const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1, hasTouch: true })).newPage();
await page.goto(pathToFileURL(path.resolve(process.argv[2])).href); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
const rows = await page.evaluate(() => [...document.querySelectorAll('.fp-win')].map((w) => { const root = w.firstElementChild; const tabs = w.querySelector('.shell__tabs'); const tb = tabs ? tabs.getBoundingClientRect() : null; const wb = w.getBoundingClientRect();
  return { pid: w.dataset.pid, want: +w.dataset.want, panelH: wb.height, pageH: Math.round(Math.max(root.scrollHeight, root.getBoundingClientRect().height)), scrollW: root.scrollWidth, w: wb.width, tabsFromBottom: tb ? Math.round(wb.bottom - tb.bottom) : null, tabsH: tb ? tb.height : null, acts: [...w.querySelectorAll('.home__action')].map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: Math.round((b.left - wb.left) * 10) / 10, y: Math.round((b.top - wb.top) * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; }) }; }));
for (const r of rows) { r.ok = Math.abs(r.pageH - r.want) <= 1 && r.scrollW <= r.w; await page.locator(`[data-pid="${r.pid}"]`).screenshot({ path: path.join(SHOTS, `board-${r.pid}${ch ? '-chromium' : ''}.png`) }); }
await writeFile(path.join(HERE, ch ? 'landscape-measure-chromium.json' : 'landscape-measure.json'), JSON.stringify(rows, null, 1)); await browser.close();
for (const r of rows) console.log(r.ok ? 'ok ' : 'OFF', r.pid.padEnd(22), 'page', r.pageH, 'want', r.want, 'scrollW', r.scrollW, '/', r.w, 'tabs', r.tabsFromBottom, r.tabsH);
