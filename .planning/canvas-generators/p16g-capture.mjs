// Sid, 2026-12-18 (Phase 17; Mark's answer of that day on decide-sync-change-held-behind-kept-draft, narrow-and-say): captures the built pages the board R4_Held (p16g.py) is
// drawn over, and reads from the build what the board's first section rests on: what the bar and This device say today while a change from another device is held behind a
// kept draft (17-REVIEW.md WR-02, measured by Bishop with vitest probes; here in a browser).
//   TMPDIR=<a folder of your own> PROBE_DIST=<scratch build made with SPRINKLES_CENTRAL=on, never app/dist> WRANGLER=<app/node_modules/.bin/wrangler, 4.169.0> \
//     node p16g-capture.mjs [commit]   -> p16g-capture.json
// WebKit, 1366 x 1024, coarse pointer (hasTouch). The build is served through Phase 17's dev entry (app/worker-dev: the real Worker, a local D1; nothing is sent to Cloudflare)
// by the walk's own helpers (17-sync-walk.mjs: startEntry, joinPair, openPen, saveOverWithGrams, goThisDevice, settled), never rebuilt here. Two devices of one maker:
//   B, the device the board draws: Home and This device at rest; then Next version opened on Standard Base, version 2, and typed in, and the page left, so a draft is kept;
//   A, the other device: Save over this version on the same version, sent.
//   B then checks (a visibilitychange, the app's own event): its bar, its polite region, This device and what it holds back (the syncMeta rows with an incoming record) are read. That is "today, as built".
//   B opens the version's page: the kept draft comes back with the build's own notice in its own place ("Draft kept. Cancel discards it."), which is where the board's link lands.
//   B's header, tab row and This device at 678, 600 and 375 wide, and Home's bar at 724, for the frames that say whether the narrow pieces carry the new state.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { joinDevice } from '../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { DIST, freePort, goThisDevice, nudge, openDevice, openPen, poll, readBar, readDb, readNotice, readRegion, saveOverWithGrams, settled, sleep, startEntry, stopEntry, waitBar } from '../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const RECIPE = 'standard-base', VERSION = 'standard-base-v2', WORDS = 'Less sucrose, to try a softer scoop.';
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[2] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString(), recipe: RECIPE, version: VERSION };
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
// What this device holds back: the syncMeta rows that carry an incoming record (repository.js, the 'hold' action), by key.
const held = async (page) => ((await readDb(page, ['syncMeta'])).stores.syncMeta ?? []).filter((r) => r.incoming).map((r) => ({ key: r.key, tbl: r.tbl ?? null, id: r.id ?? null, rev: r.incoming.rev }));
const port = await freePort(); let entry = null; let browser = null;
try {
  entry = await startEntry('p16g', DIST, port); browser = await webkit.launch();
  // The walk's joinPair opens its devices with a fine pointer; these two are opened coarse, as the iPad is, and joined the same way.
  const a = await openDevice(browser, 'A', { hasTouch: true, deviceScaleFactor: 1 }); const b = await openDevice(browser, 'B', { hasTouch: true, deviceScaleFactor: 1 });
  for (const d of [a, b]) { await joinDevice(d.page, entry.base + '/'); await d.page.waitForSelector('.shell', { timeout: 30000 }); await settled(d.page); }
  const page = b.page; page.setDefaultTimeout(20000);
  out.coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  // ---- B at rest ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  await page.waitForSelector('.home__list'); await sleep(700);
  out.head = await page.evaluate(grab, '.shell__head'); out.homeMain = await page.evaluate(grab, '.shell__main'); out.restBar = await readBar(page);
  await goThisDevice(page); await sleep(500);
  out.deviceHead = await page.evaluate(grab, '.shell__head'); out.deviceMain = await page.evaluate(grab, '.shell__main');
  out.deviceChildren = await page.evaluate(() => [...document.querySelector('.sc-read').children].map((e) => e.tagName + '.' + e.className));
  // ---- B keeps a draft: Next version on the version, typed in, then the page is left ----------------------------------------------------------------------------------------------
  await openPen(page, entry.base, RECIPE, VERSION);
  await page.locator('textarea[aria-label="Why"]').click(); await page.keyboard.type(WORDS); await sleep(900);
  out.draftAfterTyping = (await readDb(page, ['drafts'])).stores.drafts?.map((d) => ({ versionId: d.versionId, kind: d.kind ?? d.family ?? null })) ?? null;
  await page.goto(entry.base + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await settled(page); await sleep(500);
  out.draftKept = (await readDb(page, ['drafts'])).stores.drafts?.map((d) => ({ versionId: d.versionId, keys: Object.keys(d) })) ?? null;
  out.beforeBar = await readBar(page); out.beforeHeld = await held(page);
  // ---- A changes the very version the draft is on, and sends it -------------------------------------------------------------------------------------------------------------------
  await saveOverWithGrams(a.page, entry.base, 71, { recipeId: RECIPE, versionId: VERSION });
  out.aSent = (await waitBar(a.page, 'Up to date', 20000)).ok;
  // ---- B checks: today, as built --------------------------------------------------------------------------------------------------------------------------------------------------
  const asked = b.control.seen.length; await page.evaluate(() => { window.__regions = []; const r = document.querySelector('.shell > p.visually-hidden[role="status"]'); if (r) new MutationObserver(() => window.__regions.push(r.textContent)).observe(r, { childList: true, characterData: true, subtree: true }); });
  await nudge(page);
  out.pulled = (await poll(async () => b.control.seen.slice(asked).filter((n) => n.method === 'GET' && /changes/.test(n.path)).length, (n) => n > 0, 20000)).ok;
  await sleep(2500);
  out.todayAsked = b.control.seen.slice(asked).map((n) => `${n.method} ${n.path}`);
  out.todayBar = await readBar(page); out.todayRegion = await readRegion(page); out.todaySaid = await page.evaluate(() => window.__regions); out.todayNotice = await readNotice(page);
  out.todayHeld = await held(page);
  out.todayState = (await readDb(page, ['syncState'])).stores.syncState ?? null;
  out.todayHead = await page.evaluate(grab, '.shell__head'); out.todayHomeMain = await page.evaluate(grab, '.shell__main');
  await goThisDevice(page); await sleep(500);
  out.todayDeviceHead = await page.evaluate(grab, '.shell__head'); out.todayDeviceMain = await page.evaluate(grab, '.shell__main');
  out.todayBlock = await page.evaluate(() => ({ lead: document.querySelector('.sc-state .sc-lead')?.textContent ?? null, line: document.querySelector('.sc-state__words > .sc-body')?.textContent ?? null, button: document.querySelector('.sc-state .sc-btn')?.textContent ?? null, entries: document.querySelectorAll('.sc-entry').length, sections: [...document.querySelectorAll('.sc-h2')].map((e) => e.textContent) }));
  // ---- where the link lands: the version's page, the kept draft back in its pen ---------------------------------------------------------------------------------------------------
  await page.goto(`${entry.base}/notebook/${RECIPE}/${VERSION}`, { waitUntil: 'load' }); await page.locator('textarea[aria-label="Why"]').waitFor({ state: 'visible', timeout: 15000 });
  out.landWhy = await page.locator('textarea[aria-label="Why"]').inputValue();
  const kept = await poll(() => readNotice(page), (t) => t.length > 0, 4000, 50); out.landNotice = kept.value;
  out.landScroll = await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="Why"]'); const pen = ta.closest('form') || ta.closest('section') || ta.parentElement; const y = Math.max(0, Math.round(window.scrollY + pen.getBoundingClientRect().top - 140)); window.scrollTo(0, y); return { y: window.scrollY, pen: pen.tagName + '.' + pen.className }; });
  out.landHead = await page.evaluate(grab, '.shell__head'); out.landMain = await page.evaluate(grab, '.shell__main');
  out.notice = await page.evaluate(() => { const n = document.querySelector('.page-status'); if (!n) return null; const r = n.getBoundingClientRect(); return { words: n.textContent, html: n.outerHTML, x: r.x, y: r.y, w: r.width, h: r.height, bottomGap: innerHeight - r.bottom, parent: n.parentElement.className }; });
  out.landButtons = await page.evaluate(() => { const ta = document.querySelector('textarea[aria-label="Why"]'); const pen = ta.closest('form') || ta.closest('section'); return [...pen.querySelectorAll('button')].map((e) => e.textContent.trim()).filter(Boolean); });
  out.landBar = await readBar(page);
  // ---- under 724: the header, the tab row, This device ----------------------------------------------------------------------------------------------------------------------------
  out.narrow = {};
  for (const [w, h] of [[678, 1024], [600, 800], [375, 1024]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(entry.base + '/this-device', { waitUntil: 'load' }); await page.waitForSelector('.sc-state'); await sleep(600);
    out.narrow[w] = { head: await page.evaluate(grab, '.shell__head'), main: await page.evaluate(grab, '.shell__main'), tabs: await page.evaluate(grab, '.shell__tabs'), bar: await readBar(page),
      scrollW: await page.evaluate(() => document.documentElement.scrollWidth) };
  }
  // ---- at 724, the narrowest bar with tools (Tools in place of Search, Import and Export): Home's header ---------------------------------------------------------------------------
  await page.setViewportSize({ width: 724, height: 1024 }); await page.goto(entry.base + '/', { waitUntil: 'load' }); await page.waitForSelector('.home__list'); await sleep(600);
  out.narrow[724] = { head: await page.evaluate(grab, '.shell__head'), bar: await readBar(page), scrollW: await page.evaluate(() => document.documentElement.scrollWidth),
    tools: await page.evaluate(() => [...document.querySelectorAll('.shell__tools > *')].filter((e) => e.tagName !== 'INPUT' && getComputedStyle(e).display !== 'none').map((e) => e.textContent.trim())),
    lead: await page.evaluate(() => { const b = document.querySelector('.shell__lead').getBoundingClientRect(); const s = document.querySelector('.sc-status').getBoundingClientRect(); return { leadRight: Math.round(b.right * 10) / 10, statusX: Math.round(s.x * 10) / 10, statusW: Math.round(s.width * 10) / 10 }; }) };
  await a.context.close(); await b.context.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally {
  await browser?.close().catch(() => {}); if (entry) await stopEntry(entry).catch(() => {});
  await writeFile(path.join(HERE, 'p16g-capture.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).filter(([k]) => k !== 'css' && k !== 'narrow').map(([k, v]) => `${k}: ${v && v.html ? v.html.length + 'ch ' + Math.round(v.w) + 'x' + Math.round(v.h) : JSON.stringify(v)}`.slice(0, 500)).join('\n'));
  for (const [w, n] of Object.entries(out.narrow || {})) console.log(w, JSON.stringify({ bar: n.bar, scrollW: n.scrollW, head: n.head && Math.round(n.head.h), tabs: n.tabs && Math.round(n.tabs.h), tools: n.tools, lead: n.lead }));
}
process.exit(0);
