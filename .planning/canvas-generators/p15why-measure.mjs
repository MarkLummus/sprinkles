// Sid, 2026-12-07 (Phase 15, decide-update-says-why-it-did-not-update): measures R3_UpdateWhy as a plain page (p15why.py measure <out>), so the board's notes carry figures.
//   node p15why-measure.mjs <out with measure-R3_UpdateWhy.html>   -> p15why-measure.json
// Playwright WebKit (Mark's iPad engine) and Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);
async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    await p.goto(pathToFileURL(path.join(OUT, 'measure-R3_UpdateWhy.html')).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    return await p.evaluate(() => {
      const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect();
      const win = document.querySelector('[data-measure="tab1"]'); const w = B(win); const n = win.querySelector('.page-status'); const nb = B(n); const s = getComputedStyle(n);
      const lh = parseFloat(s.lineHeight); const inner = nb.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth);
      const lines = Math.round(inner / lh);
      const btn = (k) => { const st = document.querySelector(`[data-measure="${k}"]`); const o = B(st); const e = st.querySelector('.sc-barbtn'); const bb = B(e); return { x: r1(bb.x - o.x), w: r1(bb.width), h: r1(bb.height) }; };
      const [a1, a2, a3] = ['s1', 's2', 's3'].map(btn);
      return { height: Math.ceil(B(document.querySelector('.lb')).height),
        tab1: { box: `${r1(nb.width)} by ${r1(nb.height)}`, lines: `${lines} line${lines === 1 ? '' : 's'}`, centre: r1(nb.x - w.x + nb.width / 2) === 683 ? 'yes (683)' : `off: ${r1(nb.x - w.x + nb.width / 2)}`,
          foot: r1(w.bottom - nb.bottom), font: `${s.fontSize}/${s.lineHeight}, ${s.fontWeight}` },
        press: { box: `${a1.w} by ${a1.h} at x ${a1.x}`, busy: `${a2.w} by ${a2.h} at x ${a2.x}`, back: a3.x === a1.x && a3.w === a1.w ? 'yes' : `no: ${a3.w} at x ${a3.x}`, rightEdge: r1(a1.x + a1.w) === r1(a2.x + a2.w) ? 'yes' : 'no' } };
    });
  } finally { await b.close(); }
}
const res = { webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p15why-measure.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
