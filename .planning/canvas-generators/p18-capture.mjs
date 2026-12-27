// Sid, 2026-12-27 (Phase 18): captures the built pages p18.py draws over: This device with drafts and without, a recipe page, the first copy's panel with its bar, the policy page, and the build's one stylesheet.
//   TMPDIR=<a folder of your own> PROBE_DIST=<scratch build made with SPRINKLES_CENTRAL=on, never app/dist> WRANGLER=<app/node_modules/.bin/wrangler> node p18-capture.mjs [commit]   -> p18-capture.json
// WebKit, 1366 x 1024, coarse pointer (hasTouch), one maker through Phase 17's dev entry (a local D1; nothing is sent to Cloudflare). Every typed word is made up.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '../../app/node_modules/playwright-core/index.mjs';
import { joinDevice } from '../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { DIST, freePort, holdApi, openDevice, settled, sleep, startEntry, stopEntry } from '../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const COCO = '/notebook/coconut/coconut-v2';
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { commit: process.argv[2] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString() };
const grab = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { html: e.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const page$ = async (p) => ({ url: await p.evaluate(() => location.pathname), head: await p.evaluate(grab, '.shell__head'), main: await p.evaluate(grab, '.shell__main') });
const go = async (p, base, to, sel) => { await p.goto(base + to, { waitUntil: 'load' }); await p.waitForSelector(sel, { timeout: 20000 }); await sleep(900); };
const button = (p, name) => p.getByRole('button', { name, exact: true }).first();
const port = await freePort(); let entry = null; let browser = null;
try {
  entry = await startEntry('p18', DIST, port); browser = await webkit.launch(); const base = entry.base; const opts = { hasTouch: true, deviceScaleFactor: 1 };
  // the first copy's panel, held in its first state: the bar it stands under is the one with no Places
  const f = await openDevice(browser, 'F', opts); const gate = await holdApi(f.context); await f.page.goto(base + '/'); await f.page.waitForSelector('.sc-panel', { timeout: 30000 }); await sleep(400); out.firstCopy = await page$(f.page); await gate.release(); await f.context.close();
  const d = await openDevice(browser, 'A', opts); const w = d.page; await joinDevice(w, base + '/'); await w.waitForSelector('.shell', { timeout: 30000 }); await settled(w); w.setDefaultTimeout(15000);
  out.coarse = await w.evaluate(() => matchMedia('(pointer: coarse)').matches);
  await go(w, base, COCO, '.notebook-recipe__name'); out.recipe = await page$(w);
  await go(w, base, '/this-device', '.sc-state'); out.device = await page$(w);
  await go(w, base, '/privacy', '.sc-read'); out.policy = await page$(w);
  await go(w, base, COCO, '.notebook-recipe__name'); await button(w, 'Next version').click(); await w.getByLabel('Version name', { exact: true }).fill('softer'); await w.locator('textarea[aria-label="Why"]').fill('Less sucrose, to try a softer scoop.'); await sleep(900);
  await go(w, base, '/this-device', '.sc-entry'); out.deviceDraft = await page$(w);
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally {
  await browser?.close().catch(() => {}); if (entry) await stopEntry(entry).catch(() => {});
  await writeFile(path.join(HERE, 'p18-capture.json'), JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) console.log(k, k === 'css' ? v.file : v?.main ? `${v.url} main ${v.main.html.length}ch ${Math.round(v.main.h)}` : v);
}
process.exit(0);
