// Sid, 2026-12-23: measures onedraft.py's boards as plain pages with the stylesheet inlined (python3 onedraft.py measure <out>), so their notes carry figures.
//   node onedraft-measure.mjs <out with measure-OD_*.html> [shots]   -> onedraft-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEYS = ['OD_Draft', 'OD_Other'];
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`; const res = { size: wh(f) };
  const n = f.querySelector('.page-status'); if (n && n.textContent) { const s = getComputedStyle(n); res.notice = wh(n); res.words = n.textContent; res.foot = `${r1(o.bottom - B(n).bottom)}px`; res.lines = Math.round((B(n).height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - 2) / parseFloat(s.lineHeight)); res.centred = Math.abs((B(n).left - o.left) - (o.right - B(n).right)) < 3 ? 'yes' : 'no'; }
  const t = f.querySelector('.shell__tabs'); if (t && n && B(t).height) res.footTabs = `${r1(B(t).top - B(n).bottom)}px`;
  res.openers = [...f.querySelectorAll('button')].filter((e) => /^(Next version|Record batch|Record another|Record tasting|Correct)$/.test(e.textContent.trim()) && B(e).width > 0).map((e) => `${e.textContent.trim()} ${wh(e)}`).join(', ') || 'none';
  const kept = [...f.querySelectorAll('textarea')].filter((e) => e.value && B(e).width > 0).map((e) => e.value.slice(0, 60)); if (kept.length) res.typed = kept;
  res.fieldInView = [...f.querySelectorAll('textarea')].filter((e) => e.value && B(e).top > o.top && B(e).bottom < o.bottom).map((e) => e.getAttribute('aria-label')).join(', ');
  const past = [...f.querySelectorAll('.page-status, .notebook-band *, .notebook-log *')].filter((e) => B(e).width > 0 && B(e).right > o.right + 0.5 && !e.closest('.visually-hidden')); res.past = past.length ? `yes: ${[...new Set(past.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  return [f.dataset.measure, res];
});
async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, docW: {}, errors: [] }; const name = engine === chromium ? 'chromium' : 'webkit';
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    for (const KEY of KEYS) {
      await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height)); res.docW[KEY] = await p.evaluate(() => document.documentElement.scrollWidth);
      for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
      if (process.argv[3]) for (const f of await p.$$('[data-measure]')) await f.screenshot({ path: path.join(OUT, `shot-${await f.getAttribute('data-measure')}-${name}.png`) });
      if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${KEY}-${name}.png`), fullPage: true });
    }
    res.sameOpeners = res.oa1.openers === res.ob1.openers ? 'yes' : 'NO';
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'onedraft-measure.json'), JSON.stringify(out, null, 1));
for (const e of ['webkit', 'chromium']) { const { heights, docW, errors, ...f } = out[e]; console.log(e, JSON.stringify({ heights, docW, errors })); for (const [k, v] of Object.entries(f)) console.log(' ', k, JSON.stringify(v)); }
