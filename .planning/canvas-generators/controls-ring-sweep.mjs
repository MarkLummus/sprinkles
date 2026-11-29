// Sid, 2026-11-29: every focus ring drawn on the four control library boards, with the computed corner of the element it wraps. WebKit and Chrome.
//   python3 controls.py measure <out> ; node controls-ring-sweep.mjs <out> [label]   -> controls-ring-sweep.json (keyed by label, default "now"), crops in <out>/shots/sweep-<engine>-<board>-NN.png
import { writeFile, readFile, mkdir } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const label = process.argv[3] || 'now'; const file = path.join(HERE, 'controls-ring-sweep.json');
let all = {}; try { all = JSON.parse(await readFile(file, 'utf8')); } catch {} all[label] = {}; await mkdir(OUT + '/shots', { recursive: true });
for (const [name, b] of [['webkit', await webkit.launch()], ['chromium', await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })]]) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 2 }); all[label][name] = [];
  for (const key of ['LIB_Actions', 'LIB_Forms', 'LIB_Pieces', 'LIB_Sheet']) { const page = await ctx.newPage(); await page.goto('file://' + OUT + `/measure-${key}.html`); await page.waitForTimeout(400);
    const rows = await page.evaluate(() => { const r1 = (n) => Math.round(n * 10) / 10; const sec = (e) => { let n = e.closest('.lb-sec'); return n ? n.querySelector('h2, .lb-h, :scope > *').textContent.slice(0, 44) : ''; };
      return [...document.querySelectorAll('.lb-cell *')].filter((e) => { const ok = (s) => s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2; return (ok(getComputedStyle(e)) || ok(getComputedStyle(e, '::after'))) && !e.classList.contains('lb-hit'); }).map((e) => { const own = getComputedStyle(e); const s = own.outlineStyle === 'solid' && parseFloat(own.outlineWidth) >= 2 ? own : getComputedStyle(e, '::after'); const c = e.closest('.lb-cell'); const r = e.getBoundingClientRect(); const cr = c.getBoundingClientRect();
        return { section: sec(e), cell: c.querySelector('.lb-tag').childNodes[0].textContent.trim().slice(0, 48), el: e.tagName.toLowerCase() + '.' + [...e.classList].filter((x) => x !== 'is-focus').slice(0, 2).join('.'), text: e.textContent.trim().slice(0, 22), radius: s.borderRadius, off: s.outlineOffset, box: `${r1(r.width)}x${r1(r.height)}`, clip: { x: Math.max(0, cr.x - 6), y: cr.y + scrollY - 4, width: Math.min(cr.width + 12, 720), height: Math.min(cr.height + 8, 300) } }; }); });
    let i = 0; for (const r of rows) { if (label === 'now') await page.screenshot({ path: `${OUT}/shots/sweep-${name}-${key}-${String(i).padStart(2, '0')}.png`, clip: r.clip, fullPage: true }); delete r.clip; r.board = key; r.n = i++; all[label][name].push(r); }
    await page.close(); }
  await b.close(); }
await writeFile(file, JSON.stringify(all, null, 1));
const w = all[label].webkit, c = all[label].chromium; console.log(w.length, c.length);
w.forEach((r, i) => console.log([r.board.slice(4), r.n, r.section, r.cell, r.el, r.text, r.radius, c[i] && c[i].radius, r.off, r.box].join(' | ')));
