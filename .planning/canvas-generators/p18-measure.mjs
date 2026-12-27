// Sid, 2026-12-27: measures p18.py's boards as plain pages with the stylesheet inlined (python3 p18.py measure <out>), so their notes carry figures.
//   node p18-measure.mjs <out with measure-P18_*.html> [shots]   -> p18-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEYS = ['P18_SignOut', 'P18_Draft', 'P18_Names', 'P18_Policy'];
const FRAME = () => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`; const px = (n) => `${r1(n)}px`;
  const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); const tops = new Set([...r.getClientRects()].map((c) => Math.round(c.top))); return tops.size; };
  // A Word's tap area is its ::after: 44 at least each way, centred on the word (sketch 018, decision 32).
  const hit = (e) => { const s = getComputedStyle(e, '::after'); return s.content === 'none' ? 'none' : `${r1(parseFloat(s.width))} by ${r1(parseFloat(s.height))}`; };
  const res = {}; const small = []; const over = [];
  for (const f of document.querySelectorAll('[data-measure]')) {
    const o = B(f); const m = { size: wh(f) }; res[f.dataset.measure] = m; const last = (s) => [...f.querySelectorAll(s)].at(-1);
    const ch = f.querySelector('.sc-choice'); if (ch) { m.choice = wh(ch); m.choiceEnd = px(B(ch).bottom - o.top); const bs = [...ch.querySelectorAll('.sc-btn')]; m.btns = bs.map(wh); m.btnRows = new Set(bs.map((b) => Math.round(B(b).top))).size; m.last = wh(bs.at(-1)); }
    const n = f.querySelector('.page-status'); if (n && n.textContent) { m.notice = wh(n); m.lines = lines(n); m.foot = px(o.bottom - B(n).bottom); }
    const k = f.querySelector('.sc-ask'); if (k) { m.ask = wh(k); m.askFoot = px(o.bottom - B(k).bottom); }
    const b0 = f.querySelector('.sc-panel .sc-btn'); if (b0) m.btn0 = wh(b0);
    const r = last('.sc-entries > .sc-entry'); if (r) { m.lastRow = wh(r); const w = r.querySelector('.sc-entry__acts .sc-link--word'); if (w) { m.lastWord = wh(w); m.lastWordHit = hit(w); } const d = r.querySelector('.sc-entry__more .sc-btn'); if (d) m.discard = wh(d); }
    const w1 = f.querySelector('.sc-entry__acts .sc-link--word'); if (w1) { m.word = wh(w1); m.wordHit = hit(w1); }
    const qs = [...f.querySelectorAll('.sc-entry .sc-body--quiet')]; if (qs.length) m.maxLines = Math.max(...qs.map(lines));
    const bw = [...f.querySelectorAll('.sc-section')].find((s) => s.querySelector('.sc-h2')?.textContent === 'Your browsers'); if (bw) { m.browsers = wh(bw.querySelector('.sc-entries')); m.browsersEnd = px(B(bw).bottom - o.top); }
    const rd = f.querySelector('.sc-read'); if (rd) { m.page = px(B(rd).height); m.pageEnd = px(B(rd).bottom - o.top); }
    for (const e of f.querySelectorAll('.sc-btn, .sc-link--word, .sc-barbtn, .sc-link')) { if (!B(e).width) continue; const s = getComputedStyle(e, '::after'); const h = Math.max(B(e).height, s.content === 'none' ? 0 : parseFloat(s.height) || 0); if (h < 43.9 && !e.closest('.shell__head')) small.push(`${f.dataset.measure}: ${e.textContent} ${r1(h)}`); }
    // A word's own room is 4 each side and its tap area a little more (sketch 018): neither counts.
    // Text past the frame, past its own box, or cut at the frame's foot (a page frame may cut its page: the Sheet under a notice, only).
    for (const e of f.querySelectorAll('.sc-read *, .sc-panel *, .sc-ask, .sc-ask *, .page-status, .sc-entry *, .sc-choice *')) { const b = B(e); if (!b.width) continue;
      if (b.right > o.right + 4.5 || b.left < o.left - 4.5) over.push(`${f.dataset.measure}: ${e.className || e.tagName} past the side`); else if (b.bottom > o.bottom + 0.5) over.push(`${f.dataset.measure}: ${e.className || e.tagName} cut at the foot by ${r1(b.bottom - o.bottom)}`); else if (e.scrollWidth > e.clientWidth + 5 && getComputedStyle(e).display !== 'inline' && e.clientWidth) over.push(`${f.dataset.measure}: ${e.className || e.tagName} wider than its box`); }
    if (n && n.textContent && b0 && B(n).top < B(b0).bottom) over.push(`${f.dataset.measure}: the notice lies on Sign in`);
  }
  // The board's own notes and tables must not run past the board.
  for (const e of document.querySelectorAll('.lb-box, .lb-tbl, .lb-pair, .lb-row, .lb-tag, .lb-say')) if (B(e).right > 1366 - 12) over.push(`note past the board: ${e.className}`);
  return { res, small: small.length ? small.slice(0, 6).join('; ') : 'none', over: over.length ? [...new Set(over)].slice(0, 12).join('; ') : 'none' };
};
async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, docW: {}, all: {}, errors: [] }; const name = engine === chromium ? 'chromium' : 'webkit';
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    for (const KEY of KEYS) {
      await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height)); res.docW[KEY] = await p.evaluate(() => document.documentElement.scrollWidth);
      const m = await p.evaluate(`(${FRAME.toString()})()`); Object.assign(res, m.res); res.all[KEY] = { small: m.small, over: m.over };
      if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${KEY}-${name}.png`), fullPage: true });
    }
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p18-measure.json'), JSON.stringify(out, null, 1));
for (const e of ['webkit', 'chromium']) { const { heights, docW, errors, all, ...f } = out[e]; console.log(e, JSON.stringify({ heights, docW, errors }), '\n ', JSON.stringify(all)); if (e === 'webkit') for (const [k, v] of Object.entries(f)) console.log(' ', k, JSON.stringify(v)); }
