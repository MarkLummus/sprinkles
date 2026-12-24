// Sid, 2026-12-24: measures threerules.py's boards as plain pages with the stylesheet inlined (python3 threerules.py measure <out>), so their notes carry figures.
//   node threerules-measure.mjs <out with measure-TR_*.html> [shots]   -> threerules-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEYS = ['TR_Window', 'TR_Controls', 'TR_Import', 'TR_Draft', 'TR_Words', 'TR_Drafts'];
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`; const px = (n) => `${r1(n)}px`; const res = { size: wh(f) };
  const n = f.querySelector('.page-status'); if (n && n.textContent) { const t = n.querySelector('.page-status__words') ?? n; const s = getComputedStyle(t); const pad = t === n ? parseFloat(s.paddingTop) + parseFloat(s.paddingBottom) + 2 : 0;
    res.notice = wh(n); res.words = t.textContent; res.foot = px(o.bottom - B(n).bottom); res.lines = Math.round((B(t).height - pad) / parseFloat(s.lineHeight)); [...n.querySelectorAll('button, a')].forEach((b, i) => { res['b' + i] = wh(b); }); }
  const t = f.querySelector('.shell__tabs'); if (t && n && B(t).height) res.footTabs = px(B(t).top - B(n).bottom);
  const p = f.querySelector('.shell__import-errors'); if (p) { res.panel = wh(p); res.panelTop = px(B(p).top - B(f.querySelector('.shell__head')).bottom); res.panelRight = px(o.right - B(p).right); }
  const k = f.querySelector('.kept-draft'); if (k) { const s = k.querySelector('.sc-state'); res.block = wh(s); res.discard = wh(k.querySelector('button')); res.leadY = px(B(k.querySelector('.sc-lead')).top - o.top); const band = f.querySelector('.notebook-band'); if (band) { res.blockTop = px(B(s).top - B(band).bottom); res.sheetShift = px(B(k).height); } }
  const ss = [...f.querySelectorAll('.sc-section')]; if (ss.length) { res.sect = wh(ss[0].querySelector('.sc-entries') ?? ss[0]); res.sectY = px(B(ss[0]).top - o.top); res.sectEnd = px(B(ss[0]).bottom - o.top); res.lastEnd = px(B(ss.at(-1)).bottom - o.top); const sb = ss[0].querySelector('.sc-acts .sc-btn'); if (sb) res.sectBtn = wh(sb); }
  const el = f.querySelector('.sc-section .sc-entry .sc-body--quiet') ?? f.querySelector('.sc-section .sc-body--quiet'); if (el) res.entryLines = Math.round(B(el).height / parseFloat(getComputedStyle(el).lineHeight));
  const wide = [...f.querySelectorAll('.sc-read *')].filter((e) => B(e).width > 0 && B(e).right > o.right + 0.5); if (ss.length) res.wide = wide.length ? `yes: ${[...new Set(wide.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  const fs = f.querySelector('form .form-status'); if (fs && fs.textContent) res.formLines = Math.round(B(fs).height / parseFloat(getComputedStyle(fs).lineHeight));
  const a = f.querySelector('.notebook-recipe__form-actions'); if (a) res.formEnd = px(B(a).bottom - o.top);
  const past = [...f.querySelectorAll('.page-status, .page-status *, .kept-draft *, .shell__import-errors *')].filter((e) => B(e).width > 0 && B(e).right > o.right + 0.5); res.past = past.length ? `yes: ${[...new Set(past.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  return [f.dataset.measure, res];
});
const CONTRAST = () => { const n = document.querySelector('.page-status--asks'); const b = n.querySelector('.sc-btn'); const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number); const L = (c) => { const [r, g, bl] = rgb(c).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const C = (x, y) => { const [h, l] = [L(x), L(y)].sort((p, q) => q - p); return Math.round(((h + 0.05) / (l + 0.05)) * 100) / 100; }; const S = getComputedStyle; return { words: C(S(n).color, S(n).backgroundColor), fill: C(S(b).backgroundColor, S(n).backgroundColor), label: C(S(b).color, S(b).backgroundColor) }; };
async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, docW: {}, errors: [] }; const name = engine === chromium ? 'chromium' : 'webkit';
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    for (const KEY of KEYS) {
      await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height)); res.docW[KEY] = await p.evaluate(() => document.documentElement.scrollWidth);
      for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
      if (KEY === 'TR_Window') res.contrast = await p.evaluate(`(${CONTRAST.toString()})()`);
      if (process.argv[3]) for (const f of await p.$$('[data-measure]')) await f.screenshot({ path: path.join(OUT, `shot-${await f.getAttribute('data-measure')}-${name}.png`) });
      if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${KEY}-${name}.png`), fullPage: true });
    }
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'threerules-measure.json'), JSON.stringify(out, null, 1));
for (const e of ['webkit', 'chromium']) { const { heights, docW, errors, ...f } = out[e]; console.log(e, JSON.stringify({ heights, docW, errors })); if (e === 'webkit') for (const [k, v] of Object.entries(f)) console.log(' ', k, JSON.stringify(v)); }
