// Sid, 2026-11-29: measures the cells changed after the critique review of 2026-11-28 on the control library boards. WebKit and Chrome, 1366, coarse pointer, as plain pages.
//   python3 controls.py measure <out> ; node controls-fix-measure.mjs <out>   -> controls-fix-measure.json (keyed by engine), which controls.py reads for the boards' notes
//   hit:  the Word's three target options (LIB_Actions). The hit box is found by asking the engine what a tap lands on, every quarter pixel round the word (elementFromPoint);
//         both engines answer per whole pixel, so the hit box is given in whole pixels and a 43.6 wide box takes taps over 44.
//         the ring is read off a screenshot (ink pixels), not off the computed style.
//   mark: the field error with and without the leading mark (LIB_Forms), and every error message's words.
//   fold: the Fold row in the build's markup and in the library's (LIB_Pieces, LIB_Sheet): the heading's text, where the parts stand, and the heading's accessible name
//         (Chrome: the engine's accessibility tree over CDP; WebKit: Playwright's own aria snapshot, which is not the engine's tree).
import { writeFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import { createRequire } from 'node:module';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const { PNG } = createRequire(import.meta.url)('/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/lib/utilsBundle.js');
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const res = {};
const r1 = (n) => Math.round(n * 10) / 10;
const inPage = () => { window.r1 = (n) => Math.round(n * 10) / 10;
  // the extent, through the element's middle, over which a tap lands on it
  window.hitOf = (el) => { el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); const cx = b.left + b.width / 2, cy = b.top + b.height / 2; const on = (x, y) => { const e = document.elementFromPoint(x, y); return e === el || el.contains(e); };
    const run = (f) => { let lo = 0, hi = 0; while (lo > -90 && f(lo - 0.25)) lo -= 0.25; while (hi < 90 && f(hi + 0.25)) hi += 0.25; return [lo, hi]; };
    const [l, r] = run((d) => on(cx + d, cy)); const [t, bt] = run((d) => on(cx, cy + d)); const taker = {}; let over = 0; const opts = [...document.querySelectorAll('.sc-seg__opt')].map((o) => o.getBoundingClientRect()); for (let d = -22; d <= 22; d += 0.25) { const e = document.elementFromPoint(cx, cy + d); const mine = e === el || el.contains(e); if (mine && opts.some((o) => cx >= o.left && cx <= o.right && cy + d >= o.top && cy + d <= o.bottom)) over += 0.25; if (!mine) { const k = e.classList.contains('sc-seg__opt') ? 'option' : e.className.split(' ')[0] || e.tagName; taker[k] = (taker[k] || 0) + 0.25; } }
    return { box: [r1(b.width), r1(b.height)], hit: [Math.floor(r - l + 0.01), Math.floor(bt - t + 0.01)], over: Math.round(over), left: b.left + b.width / 2 + l - 0.125, right: b.left + b.width / 2 + r + 0.125, lost: taker }; };
  window.rel = (e, to) => { const a = e.getBoundingClientRect(), b = to.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height]; };
  window.letters = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); w.nextNode(); const r = document.createRange(); r.selectNodeContents(w.currentNode); return r.getBoundingClientRect(); }; };
async function ring(page, sel) { const el = page.locator(sel); await el.scrollIntoViewIfNeeded(); const b = await el.boundingBox(); const clip = { x: b.x - 12, y: b.y - 12, width: b.width + 24, height: b.height + 24 };
  const png = PNG.sync.read(await page.screenshot({ clip })); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) { const i = (y * png.width + x) * 4; if (png.data[i] < 70 && png.data[i + 1] < 70 && png.data[i + 2] < 70) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const s = png.width / clip.width; return x1 < 0 ? null : [r1((x1 - x0 + 1) / s), r1((y1 - y0 + 1) / s)]; }
for (const [name, b] of [['webkit', await webkit.launch()], ['chromium', await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })]]) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 2 }); const R = res[name] = { hit: {} }; await ctx.addInitScript(inPage);
  const open = async (key) => { const p = await ctx.newPage(); await p.goto('file://' + OUT + `/measure-${key}.html`); await p.waitForTimeout(400); return p; };
  // ---- the Word's target
  let page = await open('LIB_Actions');
  for (const k of 'ABC') { const m = await page.evaluate((k) => { const q = (s) => document.querySelector(s); const one = hitOf(q(`[data-hit="${k}-one"]`));
      const row = q(`[data-hitrow="${k}"]`); const ws = [...row.children]; const hs = ws.map(hitOf); const L = ws.map(letters);
      const capEl = q(`[data-hit="${k}-cap"]`); const cap = hitOf(capEl); const f = q(`[data-hitcap="${k}"]`);
      return { box: one.box, hit: one.hit, row_letters: r1(L[1].left - L[0].right), row_letters_2: r1(L[2].left - L[1].right), row_h: r1(row.getBoundingClientRect().height), row_hit_gap: Math.round(hs[1].left - hs[0].right), row_boxes: ws.map((e) => [r1(e.getBoundingClientRect().width), r1(e.getBoundingClientRect().height)]), row_hits: hs.map((h) => h.hit),
        cap_head_h: r1(f.querySelector('.sc-head').getBoundingClientRect().height), cap_field_h: r1(f.getBoundingClientRect().height), cap_hit: cap.hit, cap_lost: r1(cap.lost.option || 0), cap_over: cap.over, cap_takers: cap.lost, cap_box: cap.box }; }, k);
    m.ring = await ring(page, `[data-hit="${k}-focus"]`); R.hit[k] = m; }
  await page.close();
  // ---- the field error, with and without the mark
  page = await open('LIB_Forms');
  R.mark = await page.evaluate(() => { const q = (k) => document.querySelector(`[data-err="${k}"]`); const h = (e) => r1(e.getBoundingClientRect().height); const fh = (k) => h(q(k).closest('.sc-field')); const b = q('B-text'); const svg = b.querySelector('svg').getBoundingClientRect(); const sp = b.querySelector('span').getBoundingClientRect(); const fl = b.closest('.sc-field').getBoundingClientRect();
    const sL = q('B-long').querySelector('span'); const lr = [...sL.getClientRects()];
    return { line_plain: h(q('A-text')), line_mark: h(b), field_plain: fh('A-text'), field_mark: fh('B-text'), mark: [r1(svg.width), r1(svg.height)], mark_top_to_line_top: r1(svg.top - b.getBoundingClientRect().top), words_x: r1(sp.left - fl.left), mark_x: r1(svg.left - fl.left),
      long_plain: h(q('A-long')), long_mark: h(q('B-long')), long_field_plain: fh('A-long'), long_field_mark: fh('B-long'), long_lines_mark: Math.round(h(sL) / 18.2), long_second_line_x: r1(sL.getBoundingClientRect().left - q('B-long').closest('.sc-field').getBoundingClientRect().left),
      group_plain: h(q('A-group')), group_mark: h(q('B-group')), group_field_plain: fh('A-group'), group_field_mark: fh('B-group'), hint: h(q('hint')), hint_field: fh('hint'), filled_field: h([...document.querySelectorAll('.sc-field')].find((f) => !f.querySelector('.sc-feedback') && f.querySelector('textarea:not(.sc-input--prose)') && !f.querySelector('.sc-helper'))),
      font: (() => { const s = getComputedStyle(q('B-text')); return `${s.fontSize}/${s.fontWeight} ${s.color}`; })(), stroke: getComputedStyle(b.querySelector('svg')).color,
      messages: [...document.querySelectorAll('.sc-feedback.is-error')].map((e) => e.textContent), tags: [...document.querySelectorAll('.lb-cell')].filter((c) => /version name/.test(c.textContent)).map((c) => c.querySelector('.lb-tag').textContent + ' | ' + (c.querySelector('.lb-say')?.textContent || '')) }; });
  await page.close();
  // ---- the Fold row's markup
  const names = async (p, sel, n) => { const out = []; for (let i = 0; i < n; i++) { const s = await p.locator(sel).nth(i).ariaSnapshot(); out.push((s.match(/heading "([^"]*)"/) || [])[1] ?? s.split('\n')[0]); } return out; };
  const axNames = async (p, re) => { const cdp = await ctx.newCDPSession(p); const { nodes } = await cdp.send('Accessibility.getFullAXTree'); return nodes.filter((n) => n.role && n.role.value === 'heading' && re.test(n.name?.value || '')).map((n) => n.name.value); };
  const foldGeo = () => { const rows = [...document.querySelectorAll('.asb .fold-row')]; const parts = (f) => ['.fold-row__head', '.fold-row__control', '.fold-row__count'].map((s) => f.querySelector(s)).filter(Boolean).map((e) => rel(e, f)).concat([[0, 0, f.getBoundingClientRect().width, f.getBoundingClientRect().height]]);
    const diff = (a, b) => Math.max(...parts(a).flatMap((p, i) => p.map((v, j) => Math.abs(v - parts(b)[i][j])))); return { rows, diff, text: (f) => f.closest('h2').textContent }; };
  page = await open('LIB_Pieces');
  R.fold = await page.evaluate(`(${foldGeo})()`.replace(/^/, '(() => { const g = ') + '; return { built_text: g.text(g.rows[0]), target_text: g.text(g.rows[1]), max_shift: r1(g.diff(g.rows[0], g.rows[1])), row: [r1(g.rows[1].getBoundingClientRect().width), r1(g.rows[1].getBoundingClientRect().height)], all_text: g.rows.map(g.text) }; })()');
  const pw = await names(page, '.asb h2.region-name', 2); R.fold.playwright_names = pw;
  if (name === 'chromium') { const ax = await axNames(page, /Batch/); R.fold.built_name = ax[0]; R.fold.target_name = ax[1]; R.fold.name_source = 'Chrome accessibility tree'; } else { R.fold.built_name = pw[0]; R.fold.target_name = pw[1]; R.fold.name_source = 'Playwright aria snapshot'; }
  R.title = await page.evaluate(() => { const e = document.querySelector('h1.sc-h1.is-focus'); const s = getComputedStyle(e); return { text: e.textContent, box: [r1(e.getBoundingClientRect().width), r1(e.getBoundingClientRect().height)], radius: s.borderRadius, outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} off ${s.outlineOffset}`, tabindex: e.getAttribute('tabindex'), says: [...document.querySelectorAll('.lb-say')].filter((x) => /arrival/i.test(x.textContent)).map((x) => x.textContent) }; });
  R.title.ring = await ring(page, 'h1.sc-h1.is-focus'); await page.close();
  page = await open('LIB_Sheet');
  const sh = await page.evaluate(`(() => { const g = (${foldGeo})(); const t = g.rows.find((f) => / <span class="fold-row__control"/.test(f.innerHTML)); return { sheet_built_text: g.text(g.rows[0]), sheet_target_text: g.text(t), sheet_max_shift: r1(g.diff(g.rows[0], t)), sheet_all_text: g.rows.map(g.text) }; })()`);
  Object.assign(R.fold, sh); R.fold.sheet_playwright_names = await names(page, '.asb h2.region-name', 6).catch((e) => String(e).slice(0, 80)); if (name === 'chromium') R.fold.sheet_ax_names = await axNames(page, /Balance|Watch/);
  await page.close(); await b.close(); }
await writeFile(path.join(HERE, 'controls-fix-measure.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
