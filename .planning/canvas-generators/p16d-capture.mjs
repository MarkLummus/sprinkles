// Sid, 2026-12-13 (Phase 16, after the plan review; 16-CONTEXT D-11): captures the built policy page, /privacy, so R4_CopyMore (p16d.py) draws it as built and changes only
// what a device with no copy needs changed. Same build as p16-capture.mjs (a scratch build of main at eebcbab1; app/ has not changed since), WebKit, 1366 x 1024, coarse.
//   node p16d-capture.mjs <dist> [commit]   -> p16d-capture.json
// The page is captured as Playwright WebKit shows it; `device` records what the page read about the browser (a Safari tab or not, an iPad or not), and `blocks` the titled
// blocks it drew, so the generator states which storage line and whether the Home Screen advice were in the capture. The back link is captured by itself for its box.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString() };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(10000);
  await page.goto(appUrl + '/privacy', { waitUntil: 'load' }); await page.waitForSelector('.sc-read'); await page.waitForTimeout(900);
  out.privacyHead = await page.evaluate(() => ({ html: document.querySelector('.shell__head').outerHTML }));
  out.privacyMain = await page.evaluate(() => { const m = document.querySelector('.shell__main'); const b = m.getBoundingClientRect(); return { html: m.outerHTML, w: b.width, h: b.height }; });
  out.back = await page.evaluate(() => { const a = document.querySelector('.sc-link--back'); const b = a.getBoundingClientRect(); return { html: a.outerHTML, words: a.textContent, href: a.getAttribute('href'), x: b.x, y: b.y, w: b.width, h: b.height }; });
  out.staysY = await page.evaluate(() => Math.round(document.querySelector('#what-stays').getBoundingClientRect().top - document.querySelector('.shell__main').getBoundingClientRect().top + window.scrollY * 0));
  out.focus = await page.evaluate(() => document.activeElement && document.activeElement.className);
  out.blocks = await page.evaluate(() => [...document.querySelectorAll('.sc-advice')].map((e) => ({ title: e.querySelector('h3').textContent, words: e.querySelector('p').textContent })));
  out.steps = await page.evaluate(() => document.querySelectorAll('.sc-steps').length);
  out.device = await page.evaluate(() => ({ ua: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints, vendor: navigator.vendor }));
  await ctx.close();
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p16d-capture.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ back: out.back, focus: out.focus, blocks: out.blocks, steps: out.steps, device: out.device, h: out.privacyMain && out.privacyMain.h }, null, 1)); }
