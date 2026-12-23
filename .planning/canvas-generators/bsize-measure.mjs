// Sid, 2026-12-21: measures the batch size boards (bsize.py) as plain pages with the stylesheet inlined, WebKit with a coarse pointer and Chrome, at 1366.
//   python3 bsize.py measure <out> ; node bsize-measure.mjs <out> [shots]   -> bsize-measure.json (heights, the new pieces' boxes, anything wider than its column)
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2]); const SHOTS = process.argv[3] || null;
const res = {};
for (const [name, type, opts] of [['webkit', webkit, {}], ['chromium', chromium, { executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }]]) {
  const browser = await type.launch(opts); const r = res[name] = { heights: {} };
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: name === 'webkit', deviceScaleFactor: 1 });
  for (const key of ['BS_Pen', 'BS_Print', 'BS_Record']) {
    const page = await ctx.newPage(); await page.goto('file://' + path.join(OUT, `measure-${key}.html`)); await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const r1 = (n) => Math.round(n * 10) / 10; const bx = (e) => { const b = e.getBoundingClientRect(); return `${r1(b.width)} by ${r1(b.height)}`; };
      const o = { h: Math.ceil(document.querySelector('.lb').getBoundingClientRect().height) };
      for (const e of document.querySelectorAll('[data-measure]')) { const k = e.getAttribute('data-measure'); if (k && !(k in o)) o[k] = { box: bx(e) }; }
      const w = document.querySelector('.sc-link--word.lb-new'); if (w) o.word = { box: bx(w) };
      const t = document.querySelector('.ingredient-table tfoot tr'); if (t) o.tfoot = { box: bx(t) };
      // anything new wider than the column that holds it: the choice in its region, a field past the choice, a body line past the choice
      const bad = [];
      for (const c of document.querySelectorAll('.sc-choice')) { const cb = c.getBoundingClientRect(); const p = c.parentElement.getBoundingClientRect();
        if (cb.right > p.right + 0.5) bad.push('choice past its column ' + r1(cb.right - p.right));
        for (const k of c.querySelectorAll('.sc-field, .sc-body, .sc-acts, .sc-seg')) { const kb = k.getBoundingClientRect(); if (kb.right > cb.right + 0.5) bad.push(k.className + ' past the choice ' + r1(kb.right - cb.right)); } }
      for (const s of document.querySelectorAll('.sc-input--figure')) if (s.scrollWidth > s.clientWidth + 0.5) bad.push('figure text clipped ' + s.value);
      // BS_Print: the Sheet's line at print size (the pictures are drawn at three quarters), its lines, and the room left on the page
      const ls = [...document.querySelectorAll('.bs-pic .ps-scaled')]; if (ls.length) { const k = 0.75; const cut = [];
        ls.forEach((l, i) => { const g = document.createRange(); g.selectNodeContents(l); const tr = g.getBoundingClientRect(); const c = l.closest('.ps-ingredients').getBoundingClientRect(); const fit = l.closest('.ps-fit').getBoundingClientRect(); const pic = l.closest('.bs-pic').getBoundingClientRect(); const pg = l.closest('.ps-page').getBoundingClientRect();
          o[i ? 'sheetTotal' : 'sheetOne'] = { box: `${l.offsetWidth} by ${l.offsetHeight}` };
          if (tr.right > c.right + 0.5) cut.push('line past its column'); if (pg.bottom > fit.bottom + 0.5) cut.push('content past the print area'); if (tr.bottom > pic.bottom || pg.bottom > pic.bottom) cut.push('past the picture');
          if (i) { o.sheetCol = l.closest('.ps-ingredients').offsetWidth; o.sheetTotalLines = Math.round(l.offsetHeight / parseFloat(getComputedStyle(l).lineHeight)); o.sheetRoom = Math.round((fit.bottom - pg.bottom) / k); } });
        o.sheetCut = cut.length ? cut.join('; ') : 'nothing'; }
      // BS_Record: the scale line inside the Ingredients column, and the As made fields as built
      const rt = document.querySelector('[data-measure="rec3"] .ingredient-table'); if (rt) o.recTable = { box: bx(rt) };
      // the saved Total's two figures: the room between them as drawn (the pen's live-total class) and as built (without it)
      const st = document.querySelector('[data-measure="rec4"] .ingredient-table tfoot tr'); if (st) { const at = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
        const room = () => r1(at(st.querySelector('.ingredient-table__plan-grams')).left - at(st.querySelector('.sheet-hand')).right); o.totalGap = room(); const c = st.querySelector('.ingredient-table__live-total'); c.classList.remove('ingredient-table__live-total'); o.totalAsBuilt = room(); c.classList.add('ingredient-table__live-total'); }
      for (const l of document.querySelectorAll('.ingredient-table__scale')) { const p = l.parentElement.getBoundingClientRect(); if (l.getBoundingClientRect().right > p.right + 0.5) bad.push('scale line past its column'); }
      for (const f of document.querySelectorAll('.ingredient-table__as-made-field')) if (f.scrollWidth > f.clientWidth + 0.5) bad.push('as made text clipped ' + f.value);
      o[document.querySelector('[data-measure="rec3"]') ? 'recOverflow' : 'overflow'] = bad.length ? bad.join('; ') : 'none';
      o.fieldsTop = [...document.querySelectorAll('.sc-choice__fields')].map((f) => r1(f.getBoundingClientRect().top - f.previousElementSibling.getBoundingClientRect().bottom));
      return o; });
    r.heights[key] = m.h + 2; delete m.h;
    for (const [k, v] of Object.entries(m)) if (!(k in r) || k === 'overflow') r[k] = k === 'overflow' && r[k] && r[k] !== 'none' && v === 'none' ? r[k] : v;
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${key}-${name}.png`), fullPage: true });
    await page.close();
  }
  await browser.close();
}
await writeFile(path.join(HERE, 'bsize-measure.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
