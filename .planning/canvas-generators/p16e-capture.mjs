// Sid, 2026-12-14 (after Phase 16; Mark's three answers of that day on decide-this-device-not-behind, decide-unknown-address-page and decide-sync-state-below-724): captures
// the built pages the three drawings start from, so each is drawn over the build's own markup and measured against it.
//   node p16e-capture.mjs <dist built with SPRINKLES_CENTRAL=on, never app/dist> [commit]   -> p16e-capture.json
// WebKit, coarse pointer; the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process); service workers blocked; /api answered by Phase 16's
// own fake (16-api-fake.mjs routeApi), a device joined with joinDevice, then made behind with a 426 (routeApi tooOld). No new build is taken, so Update is never offered here.
// What is read:
//   at 1366 x 1024     a joined device that is not behind: /this-device, Home, an address that does not exist (/nothing-here), an unknown recipe; the same device behind:
//                      /this-device and its bar; a device with no copy opened at /nothing-here (the panel's title);
//   below 724          at 723, 678 (a Split View half of the 1366 iPad), 600 (a narrow Mac window), 507 (a half of the iPad upright) and 375: the header, the tab row, Home and
//                      /this-device on the behind device: their boxes, what the bar holds, whether the page runs wider than the window; the markup at 678 and 600;
//   the build's one stylesheet.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
import { routeApi, joinDevice } from '../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', at: new Date().toISOString() };
const grab = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { html: e.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const facts = () => { const r1 = (n) => Math.round(n * 10) / 10; const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: r1(b.x), y: r1(b.y), w: r1(b.width), h: r1(b.height) }; };
  const shown = (e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; const q = (s) => document.querySelector(s);
  const head = q('.shell__head'); const tabs = q('.shell__tabs'); const brand = q('.shell__brand'); const rg = document.createRange(); if (brand) rg.selectNodeContents(brand);
  return { innerWidth, innerHeight, scrollW: document.documentElement.scrollWidth, title: document.title, h1: q('h1') ? q('h1').textContent : null, focus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null,
    head: box(head), headPos: head ? getComputedStyle(head).position : null, headPad: head ? getComputedStyle(head).padding : null, lead: box(q('.shell__lead')), brand: brand ? box({ getBoundingClientRect: () => rg.getBoundingClientRect() }) : null,
    places: shown(q('.shell__menu')), tools: [...document.querySelectorAll('.shell__tools > *')].filter((e) => e.tagName !== 'INPUT' && shown(e)).map((e) => e.textContent.trim()),
    status: q('.sc-status') ? { words: q('.sc-status').textContent.trim(), name: q('.sc-status').getAttribute('aria-label'), ...box(q('.sc-status')) } : null, links: document.querySelectorAll('a[href="/this-device"]').length,
    tabs: shown(tabs) ? { ...box(tabs), pos: getComputedStyle(tabs).position, items: [...tabs.children].map((e) => ({ words: (e.querySelector('summary') || e).textContent.trim(), ...box(e) })) } : null,
    main: box(q('.shell__main')), mainPad: q('.shell__main') ? getComputedStyle(q('.shell__main')).padding : null, read: box(q('.sc-read')), readPad: q('.sc-read') ? getComputedStyle(q('.sc-read')).padding : null,
    state: box(q('.sc-state')), stateBtn: box(q('.sc-state .sc-btn')), panel: box(q('.sc-panel')), region: q('p[role="status"].visually-hidden') ? q('p[role="status"].visually-hidden').textContent : null,
    bodyText: document.body.innerText.slice(0, 400) }; };
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
const settle = (page) => page.waitForTimeout(700);
try {
  // ---- a device that joins, at 1366 -------------------------------------------------------------------------------------------------------------------------------------------------
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1, serviceWorkers: 'block' }); const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await routeApi(ctx, {}); await joinDevice(page, appUrl + '/'); await page.waitForSelector('.home__list'); await settle(page);
  out.head = await page.evaluate(grab, '.shell__head'); out.homeMain = await page.evaluate(grab, '.shell__main'); out.homeFacts = await page.evaluate(facts);
  await page.goto(appUrl + '/this-device', { waitUntil: 'load' }); await page.waitForSelector('.sc-read'); await settle(page);
  out.deviceHead = await page.evaluate(grab, '.shell__head'); out.deviceMain = await page.evaluate(grab, '.shell__main'); out.deviceFacts = await page.evaluate(facts);
  out.deviceMainChildren = await page.evaluate(() => [...document.querySelector('.sc-read').children].map((e) => e.tagName + '.' + e.className));
  // An address that does not exist: what the build shows today.
  await page.goto(appUrl + '/nothing-here', { waitUntil: 'load' }); await settle(page);
  out.unknown = await page.evaluate(() => ({ body: document.body.innerHTML.slice(0, 3000), text: document.body.innerText, shell: !!document.querySelector('.shell'), head: !!document.querySelector('.shell__head'), links: document.querySelectorAll('a').length, buttons: document.querySelectorAll('button').length, title: document.title, h: document.documentElement.scrollHeight }));
  out.unknownErrors = errors.slice();
  await page.goto(appUrl + '/notebook/no-such-recipe', { waitUntil: 'load' }); await settle(page);
  out.unknownRecipe = await page.evaluate(() => ({ text: document.querySelector('.shell__main').innerText, html: document.querySelector('.shell__main').innerHTML.slice(0, 1200), head: !!document.querySelector('.shell__head') }));
  // ---- the same device, behind ------------------------------------------------------------------------------------------------------------------------------------------------------
  await ctx.unrouteAll(); await routeApi(ctx, { tooOld: true });
  await page.goto(appUrl + '/this-device', { waitUntil: 'load' }); await page.waitForSelector('.sc-state'); await settle(page);
  out.behindHead = await page.evaluate(grab, '.shell__head'); out.behindMain = await page.evaluate(grab, '.shell__main'); out.behindFacts = await page.evaluate(facts);
  // ---- below 724, behind ------------------------------------------------------------------------------------------------------------------------------------------------------------
  out.narrow = {};
  for (const [w, h] of [[724, 1024], [723, 1024], [678, 1024], [600, 800], [507, 1366], [375, 1024]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(appUrl + '/this-device', { waitUntil: 'load' }); await page.waitForSelector('.sc-state'); await settle(page);
    const n = { device: await page.evaluate(facts) };
    if (w === 678 || w === 600) { n.deviceHead = await page.evaluate(grab, '.shell__head'); n.deviceMain = await page.evaluate(grab, '.shell__main'); n.tabs = await page.evaluate(grab, '.shell__tabs'); }
    await page.goto(appUrl + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await settle(page);
    n.home = await page.evaluate(facts);
    if (w === 678 || w === 600) { n.homeHead = await page.evaluate(grab, '.shell__head'); n.homeMain = await page.evaluate(grab, '.shell__main');
      await page.locator('.shell__more > summary').click(); await page.waitForTimeout(300);
      n.moreOpen = await page.evaluate(() => { const r1 = (x) => Math.round(x * 10) / 10; const u = document.querySelector('.shell__more > ul'); const b = u.getBoundingClientRect(); const t = document.querySelector('.shell__tabs').getBoundingClientRect();
        return { html: document.querySelector('.shell__tabs').outerHTML, x: r1(b.x), y: r1(b.y), w: r1(b.width), h: r1(b.height), aboveTabs: r1(t.top - b.bottom), rows: [...u.children].map((li) => ({ words: li.textContent.trim(), h: r1(li.getBoundingClientRect().height), w: r1(li.getBoundingClientRect().width) })) }; });
      await page.locator('.shell__more > summary').click(); await page.waitForTimeout(200); }
    await page.goto(appUrl + '/nothing-here', { waitUntil: 'load' }); await settle(page);
    n.unknown = await page.evaluate(() => ({ text: document.body.innerText.slice(0, 200), head: !!document.querySelector('.shell__head') }));
    out.narrow[w] = n;
  }
  await ctx.close();
  // ---- a device with no copy, opened at an address that does not exist: the panel stands (the copy's first page is held) ----------------------------------------------------------------
  const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' }); const p2 = await ctx2.newPage(); p2.setDefaultTimeout(15000);
  const release = await routeApi(ctx2, { holdPage: 1 });
  await p2.goto(appUrl + '/nothing-here', { waitUntil: 'load' }); await p2.waitForTimeout(1500);
  const seen = () => ({ path: location.pathname, h1: document.querySelector('h1') ? document.querySelector('h1').textContent : null, panel: !!document.querySelector('.sc-panel'), shell: !!document.querySelector('.shell'), text: document.body.innerText.slice(0, 200) });
  out.noCopyUnknown = { ...(await p2.evaluate(seen)), apiRequests: release.requests.map((r) => r.path) };      // today: the router's error, no panel (the Shell never mounts); whether the copy was asked for all the same
  // The same device then opened at Home, the copy still held on its first page: the panel stands, as at every address the router knows.
  await p2.goto(appUrl + '/', { waitUntil: 'load' }); await p2.waitForSelector('.sc-panel'); await p2.waitForTimeout(500);
  out.noCopyHome = await p2.evaluate(seen);
  release();
  await ctx2.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p16e-capture.json'), JSON.stringify(out, null, 1));
  const brief = (v) => (v && v.html ? `${v.html.length}ch ${Math.round(v.w)}x${Math.round(v.h)}` : JSON.stringify(v));
  console.log(Object.entries(out).filter(([k]) => k !== 'css' && k !== 'narrow').map(([k, v]) => `${k}: ${brief(v).slice(0, 900)}`).join('\n'));
  for (const [w, n] of Object.entries(out.narrow || {})) console.log(w, JSON.stringify({ device: n.device, home: { tools: n.home.tools, status: n.home.status, links: n.home.links, tabs: n.home.tabs, head: n.home.head, headPad: n.home.headPad, brand: n.home.brand, lead: n.home.lead, scrollW: n.home.scrollW, region: n.home.region }, unknown: n.unknown, more: n.moreOpen && { ...n.moreOpen, html: undefined } })); }
