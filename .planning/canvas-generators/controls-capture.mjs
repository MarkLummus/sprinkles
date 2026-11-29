// Sid, 2026-11-29 (v2.1 design round 1, COMP-02): captures the built app's own markup for the pieces the control library boards show "as built" (controls.py), so the Place, the
// Sheet's fold, the Sheet's link, the App's fold head, the page notice and the kin of the new pieces are the build's and not a redrawing.
//   node controls-capture.mjs <dist built from the commit to draw over> [commit]   -> controls-capture.json
// WebKit, coarse pointer, 1366 x 1024 (the tab row at 393 x 852); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', at: new Date().toISOString() };
const grab = (sel) => { const e = typeof sel === 'string' ? document.querySelector(sel) : null; if (!e) return null; const chain = []; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) chain.push(p.tagName.toLowerCase() + (typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/).join('.') : '')); const b = e.getBoundingClientRect(); return { html: e.outerHTML, chain, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  const go = async (p, wait = '.shell') => { await page.goto(appUrl + p, { waitUntil: 'load' }); await page.waitForSelector(wait); await page.waitForTimeout(900); };
  const g = (sel) => page.evaluate(grab, sel);
  await go('/'); out.head = await g('.shell__head'); out.homeLead = await g('.home__lead'); out.homeRow = await g('.home__row'); out.homeSection = await g('.home__section');
  await page.click('.shell__menu'); await page.waitForSelector('.shell__rail--open'); await page.waitForTimeout(300); out.rail = await g('.shell__rail'); out.headOpen = await g('.shell__head');
  await go('/search'); out.headSearch = await g('.shell__head'); out.searchPage = await g('.shell__main > *');
  await go('/kitchen'); out.placeholder = await g('.shell__main > *');
  await go('/notebook/no-such-recipe/no-such-version'); await page.waitForTimeout(500); out.notFound = await g('.not-found');
  await go('/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1', '.notebook-version');
  out.sheetFold = await page.evaluate(() => { const b = [...document.querySelectorAll('.recipe-page button.fold-row')]; return b.map((e) => { const host = e.closest('h2, h3') || e; const chain = []; for (let p = host.parentElement; p && p !== document.body; p = p.parentElement) chain.push(p.tagName.toLowerCase() + (typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/).join('.') : '')); return { html: host.outerHTML, chain, w: host.getBoundingClientRect().width }; }); });
  out.appFold = await page.evaluate(() => { const b = [...document.querySelectorAll('button.fold-row')].filter((e) => !e.closest('.recipe-page')); return b.map((e) => { const host = e.closest('h2, h3') || e; const chain = []; for (let p = host.parentElement; p && p !== document.body; p = p.parentElement) chain.push(p.tagName.toLowerCase() + (typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/).join('.') : '')); return { html: host.outerHTML, chain, w: host.getBoundingClientRect().width }; }); });
  out.regionName = await g('.recipe-page h2.region-name'); out.sheetTitle = await g('.recipe-page h1');
  // a closed fold, as built
  const bal = page.locator('.recipe-page button.fold-row').first(); await bal.click(); await page.waitForTimeout(300); out.sheetFoldClosed = await page.evaluate(() => { const e = document.querySelector('.recipe-page button.fold-row'); return (e.closest('h2, h3') || e).outerHTML; });
  // the page notice with words in it, as built: a batch saved with nothing but a date is the shortest way to raise one
  try { const rec = page.locator('button', { hasText: /^(Record another|Record a batch|Record batch)$/ }).first(); for (let i = 0; i < 5; i++) { await rec.click(); try { await page.waitForSelector('.save-ceremony', { timeout: 1200 }); break; } catch { /* first click can miss */ } }
    await page.fill('.notebook-log input[type="date"]', '2026-11-29'); await page.locator('.notebook-log .save-ceremony button').last().click(); await page.waitForTimeout(700);
    out.notice = await page.evaluate(() => { const e = document.querySelector('.page-status'); const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return { html: e.outerHTML, words: e.textContent, w: b.width, h: b.height, bottom: innerHeight - b.bottom, font: `${s.fontSize}/${s.fontWeight}`, lh: s.lineHeight, pad: s.padding, radius: s.borderRadius, bg: s.backgroundColor, color: s.color, shadow: s.boxShadow }; }); } catch (e) { out.noticeError = String(e).slice(0, 200); }
  await ctx.close();
  const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await c.newPage(); await p.goto(appUrl + '/notebook', { waitUntil: 'load' }); await p.waitForSelector('.shell__tabs'); await p.waitForTimeout(800);
  out.tabs = await p.evaluate(grab, '.shell__tabs'); await c.close();
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'controls-capture.json'), JSON.stringify(out, null, 1)); console.log(Object.entries(out).map(([k, v]) => `${k}:${v && v.html ? v.html.length : Array.isArray(v) ? v.length : typeof v}`).join(' ')); }
