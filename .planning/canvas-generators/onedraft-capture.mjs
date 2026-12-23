// Sid, 2026-12-23 (Phase 17; Mark's answer of that day on decide-draft-in-two-windows, one-per-version): captures the built pages the boards of onedraft.py are drawn over, and
// reads from the build what their first section rests on: what a pen opened over words kept from another window does today (bug-pen-opened-over-kept-draft-loses-words).
//   TMPDIR=<a folder of your own> PROBE_DIST=<scratch build made with SPRINKLES_CENTRAL=on, never app/dist> WRANGLER=<app/node_modules/.bin/wrangler> \
//     node onedraft-capture.mjs [commit]   -> onedraft-capture.json
// WebKit, 1366 x 1024 and 393 x 852, coarse pointer (hasTouch). One device of one maker through Phase 17's dev entry (a local D1; nothing is sent to Cloudflare) and the walk's own
// helpers. Two pages of one browser context are the two windows. Every word typed here is made up.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { joinDevice } from '../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { DIST, freePort, openDevice, poll, readBar, readDb, readNotice, renameRecipe, settled, sleep, startEntry, stopEntry } from '../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const COCO = '/notebook/coconut/coconut-v2', COCO_BATCH = COCO + '/batch/coconut-v2-batch-01', BASE2 = '/notebook/standard-base/standard-base-v2';
const WHY = 'Less sucrose, to try a softer scoop.', MACHINE = 'Drew fast, a little soft at the edges.', TASTE = 'Coconut first, then a clean finish.';
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[2] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString(), words: { why: WHY, machine: MACHINE, taste: TASTE } };
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea, select'); const cf = c.querySelectorAll('input, textarea, select');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.tagName === 'SELECT') [...k.options].forEach((o, j) => { if (e.options[j].selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); }); else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const page$ = async (p) => ({ url: await p.evaluate(() => location.pathname), scrollY: await p.evaluate(() => Math.round(scrollY)), notice: await readNotice(p), focus: await p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'body' : `${e.tagName} ${e.getAttribute('aria-label') || e.textContent.trim().slice(0, 40)}`; }),
  head: await p.evaluate(grab, '.shell__head'), main: await p.evaluate(grab, '.shell__main'), tabs: await p.evaluate(grab, '.shell__tabs'), buttons: await p.evaluate(() => [...document.querySelectorAll('.shell__main button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const b = e.getBoundingClientRect(); return `${e.textContent.trim()} @${Math.round(b.x)},${Math.round(b.y + scrollY)} ${Math.round(b.width)}x${Math.round(b.height)}`; }).slice(0, 14)) });
const drafts = async (p) => ((await readDb(p, ['drafts'])).stores.drafts ?? []).map((d) => ({ versionId: d.versionId, kind: d.kind, why: d.payload?.reason ?? null, machine: d.payload?.atTheMachine ?? null, taste: d.payload?.note ?? null }));
const locks = (p) => p.evaluate(async () => (await navigator.locks.query()).held.map((l) => l.name).filter((n) => n.startsWith('sprinkles-pen:')));
const button = (p, name) => p.getByRole('button', { name, exact: true }).first();
const go = async (p, base, to) => { await p.goto(base + to, { waitUntil: 'load' }); await p.waitForSelector('.notebook-recipe__name', { timeout: 20000 }); await sleep(700); };
const cancel = async (p) => { await button(p, 'Cancel').click(); await sleep(600); };
const port = await freePort(); let entry = null; let browser = null;
try {
  entry = await startEntry('onedraft', DIST, port); browser = await webkit.launch(); const base = entry.base;
  const d = await openDevice(browser, 'A', { hasTouch: true, deviceScaleFactor: 1 }); const w1 = d.page; await joinDevice(w1, base + '/'); await w1.waitForSelector('.shell', { timeout: 30000 }); await settled(w1);
  const w2 = await d.context.newPage(); w1.setDefaultTimeout(15000); w2.setDefaultTimeout(15000);
  out.coarse = await w1.evaluate(() => matchMedia('(pointer: coarse)').matches);
  // ---- the pages at rest ----------------------------------------------------------------------------------------------------------------------------------------------------------
  await go(w1, base, COCO); out.cocoRest = await page$(w1); out.bar = await readBar(w1);
  await go(w1, base, BASE2); out.baseRest = await page$(w1);
  // ---- which lock each pen holds, read from the other window -----------------------------------------------------------------------------------------------------------------------
  out.locks = {};
  await go(w2, base, COCO); await button(w2, 'Next version').click(); await sleep(400); out.locks.next = await locks(w1); await cancel(w2);
  await button(w2, 'Record another').click(); await sleep(400); out.locks.record = await locks(w1); await cancel(w2);
  await button(w2, 'Correct').click(); await sleep(400); out.locks.correct = await locks(w1); await cancel(w2); out.locks.none = await locks(w1);
  // ---- today: words typed in window 2, the window closed, window 1 read again by a rename, then Next version pressed there ----------------------------------------------------------
  const today = async (label, setUp) => { await go(w1, base, COCO); const t = await d.context.newPage(); await go(t, base, COCO); await setUp(t); await sleep(800); await t.close(); await sleep(300);
    const before = await drafts(w1); const n = await d.context.newPage(); await go(n, base, BASE2); await n.close(); await button(w1, 'Next version').click(); await sleep(600);
    const why = await w1.locator('textarea[aria-label="Why"]').inputValue(); const notice = await readNotice(w1); const shot = label === 'close' ? await page$(w1) : null; await cancel(w1); out['today_' + label] = { before, why, notice, after: await drafts(w1), shot }; };
  await today('close', async (t) => { await button(t, 'Next version').click(); await t.locator('textarea[aria-label="Why"]').fill(WHY); });
  await today('batch', async (t) => { await button(t, 'Record another').click(); await t.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  // ---- the kept words back in their pen (a reload does it today): Next version, Record another, Correct, a tasting ------------------------------------------------------------------
  const back = async (key, to, open, vp) => { const p = await d.context.newPage(); if (vp) await p.setViewportSize(vp); await go(p, base, to); await open(p); await sleep(800); await p.goto(base + to, { waitUntil: 'load' }); await poll(() => readNotice(p), (t) => t.length > 0, 8000, 50); await sleep(150);
    out[key] = await page$(p); out[key].notice$ = await p.evaluate(() => { const n = document.querySelector('.page-status'); const r = n.getBoundingClientRect(); return { html: n.outerHTML, words: n.textContent, x: r.x, y: r.y, w: r.width, h: r.height, foot: innerHeight - r.bottom }; });
    out[key].drafts = await drafts(p); await cancel(p); await p.close(); };
  await back('backNext', COCO, async (p) => { await button(p, 'Next version').click(); await p.locator('textarea[aria-label="Why"]').fill(WHY); });
  await back('backRecord', COCO, async (p) => { await button(p, 'Record another').click(); await p.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  await back('backCorrect', COCO_BATCH, async (p) => { await button(p, 'Correct').click(); await p.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  await back('backBase', BASE2, async (p) => { await button(p, 'Record batch').click(); await p.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  // ---- where focus and scroll land when each opener is pressed (the board keeps them) ------------------------------------------------------------------------------------------------
  out.press = {};
  for (const [k, to, name] of [['next', COCO, 'Next version'], ['record', COCO, 'Record another'], ['correct', COCO_BATCH, 'Correct'], ['base', BASE2, 'Record batch']]) { await go(w1, base, to); const y0 = await w1.evaluate(() => scrollY); await button(w1, name).click(); await sleep(500); out.press[k] = await w1.evaluate((y) => ({ from: y, to: Math.round(scrollY), focus: document.activeElement.getAttribute('aria-label') || document.activeElement.closest('label')?.textContent.trim() || document.activeElement.tagName, y: Math.round(document.activeElement.getBoundingClientRect().top) }), y0); await cancel(w1); }
  // ---- 393: the phone's one named job, recording a tasting ---------------------------------------------------------------------------------------------------------------------------
  const VP = { width: 393, height: 852 }; const n = await d.context.newPage(); await n.setViewportSize(VP); await go(n, base, COCO); out.n393rest = await page$(n);
  await button(n, 'Record tasting').click(); await sleep(700); out.n393press = await n.evaluate(() => { const a = document.activeElement, s = document.querySelector('section[aria-label="Tasting"]'); return { scrollY: Math.round(scrollY), focus: a.closest('label')?.textContent.trim() || a.getAttribute('aria-label') || a.tagName, focusY: Math.round(a.getBoundingClientRect().top), sectionY: Math.round(s.getBoundingClientRect().top + scrollY) }; }); await n.getByLabel('How did it turn out?', { exact: true }).fill(TASTE); await sleep(800); out.n393kind = await drafts(n);
  await n.goto(base + '/', { waitUntil: 'load' }); await n.waitForSelector('.home__list'); await sleep(600); out.n393home = await page$(n);
  await n.goto(base + COCO, { waitUntil: 'load' }); await poll(() => readNotice(n), (t) => t.length > 0, 8000, 50); await sleep(300); out.n393back = await page$(n);
  out.n393back.notice$ = await n.evaluate(() => { const e = document.querySelector('.page-status'); const r = e.getBoundingClientRect(); return { html: e.outerHTML, x: r.x, y: r.y, w: r.width, h: r.height, foot: innerHeight - r.bottom }; });
  out.n393back.taste = await n.evaluate(() => { const e = document.querySelector('textarea[aria-label="How did it turn out?"]'); const s = e.closest('section').getBoundingClientRect(); return { sectionY: Math.round(s.top + scrollY), fieldY: Math.round(e.getBoundingClientRect().top + scrollY) }; }); await cancel(n);
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally {
  await browser?.close().catch(() => {}); if (entry) await stopEntry(entry).catch(() => {});
  await writeFile(path.join(HERE, 'onedraft-capture.json'), JSON.stringify(out, null, 1));
  const brief = (v) => (v && v.html ? `${v.html.length}ch ${Math.round(v.w)}x${Math.round(v.h)}` : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brief(x)])) : v);
  for (const [k, v] of Object.entries(out)) if (k !== 'css') console.log(k, JSON.stringify(brief(v)).slice(0, 1500));
}
process.exit(0);
