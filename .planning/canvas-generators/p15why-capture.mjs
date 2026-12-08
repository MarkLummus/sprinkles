// Sid, 2026-12-07 (Phase 15, decide-update-says-why-it-did-not-update, option say-why): captures the two tabs of the case where Update cannot go ahead, from a scratch
// build of main, so p15why.py draws them as built and adds only the line. Tab 1: a version's Edit, opened while nothing else holds the version, then typed in after tab 2
// has typed in the same version's Next version pen, so tab 1's kept-draft write is refused (the steps Bishop walked for the audit's claim 1). The drafts store is read to
// confirm the refusal. Import is then pressed in tab 1's bar, so the build itself puts its page notice in its own place on the edit page; the board swaps only its words.
//   node p15why-capture.mjs <dist built from the commit to draw over> [commit]   -> p15why-capture.json
// WebKit, coarse pointer, 1366 x 1024 (Mark's iPad, landscape); the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process).
// No service worker update is taken here (a plain static server serves one build), so Update is not offered by the build: the board draws it with the built Bar button's markup.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DIST = path.resolve(process.argv[2]);
const cssFile = (await readdir(path.join(DIST, 'assets'))).find((f) => f.endsWith('.css'));
const out = { dist: DIST, commit: process.argv[3] || null, engine: 'webkit', viewport: '1366x1024 coarse', at: new Date().toISOString() };
const NAME = 'Vanilla bean', EDIT_TYPED = 'Less sugar, more vanilla.', WHY_TYPED = 'Try honey for half the sugar.';
const grab = (sel) => { const live = document.querySelector(sel); if (!live) return null; const c = live.cloneNode(true);
  const lf = live.querySelectorAll('input, textarea'); const cf = c.querySelectorAll('input, textarea');
  lf.forEach((e, i) => { const k = cf[i]; if (e.tagName === 'TEXTAREA') k.textContent = e.value; else if (e.type === 'radio' || e.type === 'checkbox') { if (e.checked) k.setAttribute('checked', ''); else k.removeAttribute('checked'); } else k.setAttribute('value', e.value); });
  const b = live.getBoundingClientRect(); return { html: c.outerHTML, x: b.x, y: b.y, w: b.width, h: b.height }; };
const drafts = (page) => page.evaluate(() => new Promise((resolve, reject) => { const o = indexedDB.open('sprinkles'); o.onerror = () => reject(o.error);
  o.onsuccess = () => { const r = o.result.transaction('drafts').objectStore('drafts').getAll(); r.onsuccess = () => resolve(r.result.map((d) => ({ versionId: d.versionId, kind: d.kind, payload: JSON.stringify(d.payload) }))); r.onerror = () => reject(r.error); }; }));
const { appUrl, close } = await startServers({ appRoot: DIST }); const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 });
  const a = await ctx.newPage(); a.setDefaultTimeout(15000);
  // Tab 1: a new recipe with one ingredient, saved, then its Edit (no seeded version is editable: each has a batch or a child).
  await a.goto(appUrl + '/notebook', { waitUntil: 'load' }); await a.waitForSelector('.shell');
  await a.getByRole('button', { name: 'New recipe', exact: true }).click();
  await a.getByLabel('Name', { exact: true }).fill(NAME);
  await a.getByRole('button', { name: 'Start', exact: true }).click();
  await a.waitForURL('**/notebook/new');
  await a.getByRole('button', { name: 'Add ingredient', exact: true }).click();
  await a.locator('button', { hasText: /^Heavy cream, 36% fat/ }).first().click();
  await a.getByLabel(/grams/).first().fill('500');
  await a.getByRole('button', { name: 'Save', exact: true }).click();
  await a.waitForFunction(() => !location.pathname.endsWith('/notebook/new'));
  const versionPath = new URL(a.url()).pathname; out.versionPath = versionPath;
  await a.getByRole('button', { name: 'Edit', exact: true }).click(); await a.waitForURL('**/edit'); await a.waitForTimeout(600);
  // Tab 2: the same version's Next version pen, typed in Why, given time to be written.
  const b = await ctx.newPage(); b.setDefaultTimeout(15000);
  await b.goto(appUrl + versionPath, { waitUntil: 'load' }); await b.waitForSelector('.shell');
  await b.getByRole('button', { name: 'Next version', exact: true }).click();
  const why = b.getByLabel('Why', { exact: true }).first(); await why.waitFor(); await why.click(); await b.keyboard.type(WHY_TYPED); await b.waitForTimeout(700);
  // Tab 1 typed in after: its kept-draft write must be refused (the store keeps tab 2's plan draft, and no edit draft holds tab 1's words).
  await a.bringToFront(); const desc = a.getByLabel('Recipe description', { exact: true }).first(); await desc.click(); await a.keyboard.type(EDIT_TYPED); await a.waitForTimeout(700);
  const stored = await drafts(a);
  out.refusal = { stored: stored.map((d) => ({ kind: d.kind, holdsWhy: d.payload.includes(WHY_TYPED), holdsEdit: d.payload.includes(EDIT_TYPED) })),
    refused: stored.some((d) => d.kind === 'plan' && d.payload.includes(WHY_TYPED)) && !stored.some((d) => d.payload.includes(EDIT_TYPED)) };
  // Tab 1: Import in the bar, refused, so the page notice shows where the build puts it.
  await a.evaluate(() => window.scrollTo(0, 0)); await a.waitForTimeout(200);
  await a.getByRole('button', { name: 'Import', exact: true }).click(); await a.waitForTimeout(500);
  out.editHead = await a.evaluate(grab, '.shell__head'); out.editMain = await a.evaluate(grab, '.shell__main');
  out.notice = await a.evaluate(() => { const n = document.querySelector('.page-status'); const b = n.getBoundingClientRect(); const s = getComputedStyle(n);
    return { words: n.textContent, inMain: !!n.closest('.shell__main'), role: n.getAttribute('role'), live: n.getAttribute('aria-live'), x: b.x, y: b.y, w: b.width, h: b.height, font: s.fontSize + '/' + s.lineHeight, bottomGap: innerHeight - b.bottom }; });
  out.editPage = await a.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, title: document.title }));
  // Tab 2 as it stands: the pen open with Why typed, scrolled to the pen.
  await b.bringToFront();
  out.penScroll = await b.evaluate(() => { const ta = [...document.querySelectorAll('textarea, input')].find((e) => e.getAttribute('aria-label') === 'Why' || (e.labels && [...e.labels].some((l) => l.textContent.trim() === 'Why')));
    const pen = ta.closest('form') || ta.closest('section') || ta.parentElement; const r = pen.getBoundingClientRect(); const y = Math.max(0, Math.round(window.scrollY + r.top - 140)); window.scrollTo(0, y); return { y }; });
  await b.waitForTimeout(300); out.penScroll.y = await b.evaluate(() => window.scrollY);
  out.penHead = await b.evaluate(grab, '.shell__head'); out.penMain = await b.evaluate(grab, '.shell__main');
  await ctx.close();
  out.css = { file: cssFile, text: await readFile(path.join(DIST, 'assets', cssFile), 'utf8') };
} finally { await browser.close(); await close(); await writeFile(path.join(HERE, 'p15why-capture.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).map(([k, v]) => `${k}: ${v && v.html ? v.html.length + 'ch ' + Math.round(v.w) + 'x' + Math.round(v.h) : v && v.text ? v.file + ' ' + v.text.length + 'ch' : JSON.stringify(v)}`).join('\n')); }
