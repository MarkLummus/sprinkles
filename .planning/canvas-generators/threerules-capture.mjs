// Sid, 2026-12-24 (Phase 17; the three rules of .planning/architecture-reviews/2026-12-24/PLAN.md): captures the built pages threerules.py draws over, and measures in the engine what the
// swap and Import lean on (Web Locks asked and taken over from another window; the file picker opened a moment after the tap).
//   TMPDIR=<a folder of your own> PROBE_DIST=<scratch build made with SPRINKLES_CENTRAL=on, never app/dist> WRANGLER=<app/node_modules/.bin/wrangler> \
//     node threerules-capture.mjs [commit]   -> threerules-capture.json
// Run from a worktree at the commit when another task is changing app/ (the dev entry copies app/worker from the tree this file stands in).
// WebKit, 1366 x 1024 and 393 x 852, coarse pointer (hasTouch), one device of one maker through Phase 17's dev entry (a local D1; nothing is sent to Cloudflare). Every typed word is made up.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { joinDevice } from '../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { DIST, freePort, openDevice, poll, readDb, readNotice, settled, sleep, startEntry, stopEntry } from '../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const COCO = '/notebook/coconut/coconut-v2', COCO_BATCH = COCO + '/batch/coconut-v2-batch-01', BASE2 = '/notebook/standard-base/standard-base-v2';
const WHY = 'Less sucrose, to try a softer scoop.', NAME = 'softer', MACHINE = 'Drew fast, a little soft at the edges.', TASTE = 'Coconut first, then a clean finish.', RENAME = 'Coconut, toasted', FRESH = 'Brown butter';
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { commit: process.argv[2] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString(), words: { why: WHY, name: NAME, machine: MACHINE, taste: TASTE, rename: RENAME, fresh: FRESH } };
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea, select'); const cf = c.querySelectorAll('input, textarea, select');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.tagName === 'SELECT') [...k.options].forEach((o, j) => { if (e.options[j].selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); }); else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else if (e.type !== 'file') k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const page$ = async (p) => ({ url: await p.evaluate(() => location.pathname), scrollY: await p.evaluate(() => Math.round(scrollY)), notice: await readNotice(p).catch(() => ''), focus: await p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'body' : `${e.tagName} ${e.getAttribute('aria-label') || e.textContent.trim().slice(0, 40)}`; }),
  head: await p.evaluate(grab, '.shell__head'), main: await p.evaluate(grab, '.shell__main'), tabs: await p.evaluate(grab, '.shell__tabs') });
const drafts = async (p) => ((await readDb(p, ['drafts'])).stores.drafts ?? []);
const button = (p, name) => p.getByRole('button', { name, exact: true }).first();
const go = async (p, base, to, sel = '.notebook-recipe__name') => { await p.goto(base + to, { waitUntil: 'load' }); await p.waitForSelector(sel, { timeout: 20000 }); await sleep(700); };
const cancel = async (p) => { await button(p, 'Cancel').click(); await sleep(600); };
const port = await freePort(); let entry = null; let browser = null;
try {
  entry = await startEntry('threerules', DIST, port); browser = await webkit.launch(); const base = entry.base;
  const d = await openDevice(browser, 'A', { hasTouch: true, deviceScaleFactor: 1 }); const w = d.page; await joinDevice(w, base + '/'); await w.waitForSelector('.shell', { timeout: 30000 }); await settled(w); w.setDefaultTimeout(15000);
  out.coarse = await w.evaluate(() => matchMedia('(pointer: coarse)').matches);
  // ---- at rest --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  await go(w, base, COCO); out.cocoRest = await page$(w); await go(w, base, COCO_BATCH); out.batchRest = await page$(w);
  await go(w, base, '/', '.home__list'); out.home = await page$(w); await go(w, base, '/notebook', '.nb__list'); out.notebook = await page$(w); await go(w, base, '/this-device', '.sc-read'); out.device = await page$(w);
  // ---- forms with words in them ----------------------------------------------------------------------------------------------------------------------------------------------------------
  await go(w, base, COCO); await button(w, 'Rename').click(); await w.getByLabel('Recipe name', { exact: true }).fill(RENAME); await sleep(200); out.rename = await page$(w); await cancel(w);
  await go(w, base, '/notebook', '.nb__list'); await button(w, 'New recipe').click(); await w.getByLabel('Name', { exact: true }).fill(FRESH); await sleep(200); out.newRecipe = await page$(w); await cancel(w);
  // ---- kept drafts, opened again by the button pressed (one draft per version, as built) ------------------------------------------------------------------------------------------------
  const kept = async (key, to, open, press) => { await go(w, base, to); await open(w); await sleep(800); await go(w, base, '/', '.home__list'); if (key === 'plan') out.homeDraft = await page$(w); await w.goto(base + to, { waitUntil: 'load' }); if (press) await press(w); await poll(() => readNotice(w), (t) => t.length > 0, 8000, 50); await sleep(150);
    out[key] = await page$(w); out[key].drafts = await drafts(w); await cancel(w); };
  await kept('plan', COCO, async (p) => { await button(p, 'Next version').click(); await p.getByLabel('Version name', { exact: true }).fill(NAME); await p.locator('textarea[aria-label="Why"]').fill(WHY); });
  await kept('record', COCO, async (p) => { await button(p, 'Record another').click(); await p.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  await kept('amend', COCO_BATCH, async (p) => { await button(p, 'Correct').click(); await p.getByLabel('At the machine', { exact: true }).fill(MACHINE); });
  await go(w, base, COCO); await button(w, 'Next version').click(); await sleep(400); out.planEmpty = await page$(w); await cancel(w);
  // ---- the form's own captions, in order: the names a kept draft's words are read under ------------------------------------------------------------------------------------------------
  const captions = async (name) => { await go(w, base, name === 'Correct' ? COCO_BATCH : COCO); await button(w, name).click(); await sleep(400); const c = await w.evaluate(() => [...document.querySelectorAll('.shell__main textarea, .shell__main input, .shell__main select')].map((e) => e.getAttribute('aria-label') || e.closest('label')?.textContent.trim()).filter(Boolean)); await cancel(w); return c; };
  out.captions = { next: await captions('Next version'), record: await captions('Record another') };
  // ---- Import: the built refusal, and the built panel with a file it cannot read --------------------------------------------------------------------------------------------------------
  await go(w, base, '/', '.home__list'); await w.setInputFiles('.shell__file-input', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":') }); await w.waitForSelector('.shell__import-errors'); await sleep(200);
  out.importErrors = await w.evaluate(grab, '.shell__import-errors'); await button(w, 'Close').click();
  // ---- what the swap leans on: a lock asked about and taken over from another window of the browser ------------------------------------------------------------------------------------
  const w2 = await d.context.newPage(); await go(w2, base, COCO);
  await w.evaluate(() => { window.__lost = null; navigator.locks.request('probe-place', () => new Promise(() => {})).catch((e) => { window.__lost = { name: e.name, at: Date.now() }; }); }); await sleep(100);
  out.swap = await w2.evaluate(async () => { const t0 = performance.now(); const q = await navigator.locks.query(); const t1 = performance.now(); const seen = q.held.some((l) => l.name === 'probe-place'); const at = Date.now(); let got = false; await new Promise((ok) => { navigator.locks.request('probe-place', { steal: true }, () => { got = true; ok(); return new Promise((r) => setTimeout(r, 200)); }).catch(ok); }); return { seen, got, queryMs: Math.round(t1 - t0), stealMs: Math.round(performance.now() - t1), at }; });
  await sleep(200); out.swap.lost = await w.evaluate(() => window.__lost); if (out.swap.lost) out.swap.lostAfterMs = out.swap.lost.at - out.swap.at;
  // a word sent to the other window and answered
  await w.evaluate(() => { const c = new BroadcastChannel('probe'); c.onmessage = () => c.postMessage('kept'); }); out.swap.askMs = await w2.evaluate(() => new Promise((ok) => { const c = new BroadcastChannel('probe'); const t = performance.now(); c.onmessage = () => ok(Math.round(performance.now() - t)); c.postMessage('ask'); }));
  // ---- the file picker opened a moment after the tap ------------------------------------------------------------------------------------------------------------------------------------
  out.picker = {}; for (const ms of [0, 50, 300, 900, 1500, 6000]) { await w2.evaluate((wait) => { document.querySelector('#probe-b')?.remove(); const b = document.createElement('button'); b.id = 'probe-b'; b.textContent = 'p'; b.style.cssText = 'position:fixed;top:200px;left:200px;width:80px;height:60px;z-index:9999'; b.onclick = async () => { if (wait) await new Promise((r) => setTimeout(r, wait)); document.querySelector('.shell__file-input').click(); }; document.body.append(b); }, ms); const wait = w2.waitForEvent('filechooser', { timeout: ms + 1500 }).then(() => true, () => false); await w2.tap('#probe-b'); out.picker[ms] = await wait; }
  await w2.close();
  // ---- 393: the phone's one named job, recording a tasting ------------------------------------------------------------------------------------------------------------------------------
  const n = await d.context.newPage(); await n.setViewportSize({ width: 393, height: 852 }); await go(n, base, COCO); out.n393rest = await page$(n); await button(n, 'Record tasting').click(); await sleep(700); out.n393press = { scrollY: await n.evaluate(() => Math.round(scrollY)) };
  await n.getByLabel('How did it turn out?', { exact: true }).fill(TASTE); await sleep(800); await n.goto(base + COCO, { waitUntil: 'load' }); await poll(() => readNotice(n), (t) => t.length > 0, 8000, 50); await sleep(300); out.n393back = await page$(n); out.n393back.drafts = await drafts(n); await cancel(n);
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally {
  await browser?.close().catch(() => {}); if (entry) await stopEntry(entry).catch(() => {});
  await writeFile(path.join(HERE, 'threerules-capture.json'), JSON.stringify(out, null, 1));
  const brief = (v) => (v && v.html ? `${v.html.length}ch ${Math.round(v.w)}x${Math.round(v.h)}` : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brief(x)])) : v);
  for (const [k, v] of Object.entries(out)) if (k !== 'css') console.log(k, JSON.stringify(brief(v)).slice(0, 900));
}
process.exit(0);
