// Sid, 2026-12-05 (v2.1 design round 3, Phase 15; 15-CONTEXT D-05 to D-14): captures the built shell bar, Home, the policy page and a recipe page with the batch pen open,
// so the round 3 boards (p15.py) draw every page as built and add only the new parts. Also asks the build three things the boards' notes rest on: the bar's Tab order, whether
// the bar prints on the print route, and whether an open batch pen comes back after a reload (the path an update takes, D-05).
//   node p15-capture.mjs <dist built from the commit to draw over> [commit]   -> p15-capture.json
// WebKit, coarse pointer, 1366 x 1024 (Mark's iPad, landscape); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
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
// The element's markup with typed values written into it, so a still drawing shows what was typed.
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const bar = () => { const box = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, y: Math.round(b.y * 10) / 10 }; };
  const t = document.querySelector('.shell__tools'); const s = getComputedStyle(t);
  return { head: box(document.querySelector('.shell__head')), tools: box(t), gap: s.columnGap, justify: getComputedStyle(document.querySelector('.shell__head')).justifyContent,
    items: [...t.children].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ tag: e.tagName, words: e.textContent.trim(), ...box(e) })),
    brand: box(document.querySelector('.shell__lead')) }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(10000);
  // Home
  await page.goto(appUrl + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await page.waitForTimeout(900);
  out.head = await page.evaluate(grab, '.shell__head'); out.homeMain = await page.evaluate(grab, '.shell__main'); out.bar = await page.evaluate(bar);
  out.homePage = await page.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, foot: (() => { const b = document.querySelector('.home__foot').getBoundingClientRect(); return { y: b.y, h: b.height }; })() }));
  // The bar's Tab order from the top of the document (every stop carries tabindex, so WebKit's Tab reaches links too).
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  out.tabOrder = [];
  for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); out.tabOrder.push(await page.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ')[0] : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)}"` : null; })); }
  // The policy page
  await page.goto(appUrl + '/privacy', { waitUntil: 'load' }); await page.waitForSelector('.sc-read'); await page.waitForTimeout(600);
  out.privacyMain = await page.evaluate(grab, '.shell__main');
  out.privacyPage = await page.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, focus: document.activeElement && document.activeElement.className }));
  // A recipe page with the batch pen open, something typed (the pen a maker has open at the machine)
  await page.goto(appUrl + PEN, { waitUntil: 'load' }); await page.waitForSelector('.notebook-log'); await page.waitForTimeout(600);
  await page.getByRole('button', { name: /record another/i }).first().click(); await page.waitForTimeout(400);
  await page.locator('.notebook-log input[type=date]').nth(0).fill('2026-08-02');
  await page.getByLabel('At the machine').first().fill('Bowl frozen overnight. Base rested 4 h.');
  await page.waitForTimeout(600);   // past the kept draft's 250 ms debounce
  out.penScroll = await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="At the machine"]'); const pen = ta.closest('form') || ta.closest('section') || ta.parentElement; const b = pen.getBoundingClientRect(); const y = Math.max(0, Math.round(window.scrollY + b.top - 140)); window.scrollTo(0, y); return { y, penTop: window.scrollY + b.top, penH: b.height, sticky: getComputedStyle(document.querySelector('.shell__head')).position }; });
  await page.waitForTimeout(300); out.penScroll.y = await page.evaluate(() => window.scrollY);
  out.penMain = await page.evaluate(grab, '.shell__main'); out.penHead = await page.evaluate(grab, '.shell__head');
  out.penPage = await page.evaluate(() => ({ scrollH: document.documentElement.scrollHeight }));
  // The update's path: a reload with the pen open. Does the pen come back, with what was typed, and what does the page say?
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.notebook-log'); await page.waitForTimeout(1200);
  out.afterReload = await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="At the machine"]'); const st = document.querySelector('.page-status');
    return { penOpen: !!ta, typed: ta ? ta.value : null, date: (document.querySelector('.notebook-log input[type=date]') || {}).value || null, notice: st ? st.textContent : null, focus: document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.className) }; });
  if (out.afterReload.penOpen) {
    await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="At the machine"]'); const pen = ta.closest('form') || ta.closest('section') || ta.parentElement; const b = pen.getBoundingClientRect(); window.scrollTo(0, Math.max(0, Math.round(window.scrollY + b.top - 140))); });
    await page.waitForTimeout(300); out.afterScroll = await page.evaluate(() => window.scrollY); out.afterMain = await page.evaluate(grab, '.shell__main');
  }
  // The print route: does the bar print?
  await page.goto(appUrl + PEN + '/print', { waitUntil: 'load' }); await page.waitForTimeout(800);
  out.printRoute = { screen: await page.evaluate(() => getComputedStyle(document.querySelector('.shell__head')).display) };
  await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(200);
  out.printRoute.print = await page.evaluate(() => getComputedStyle(document.querySelector('.shell__head')).display);
  await page.emulateMedia({ media: 'screen' });
  await ctx.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p15-capture.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).map(([k, v]) => `${k}: ${v && v.html ? v.html.length + 'ch ' + r1(v.w) + 'x' + r1(v.h) : v && v.text ? v.file + ' ' + v.text.length + 'ch' : JSON.stringify(v)}`).join('\n')); }
