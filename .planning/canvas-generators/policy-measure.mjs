// Sid, 2026-11-30 (v2.1 design round 2): measures the round 2 boards as plain pages (policy.py measure <out>) and the built /components page's Reading layout, so the boards' notes
// carry figures, not CSS-source reasoning.
//   node policy-measure.mjs <out with measure-*.html> <dist built from the commit the boards draw over>   -> policy-measure.json
// Playwright WebKit (Mark's iPad engine) and Chromium as a cross-check, 1366 x 1024, coarse pointer (hasTouch). The dist is served read-only on a throwaway 127.0.0.1 port.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const DIST = path.resolve(process.argv[3]);
const url = (f) => pathToFileURL(path.join(OUT, f)).href;
const r1 = (n) => Math.round(n * 10) / 10;

// The properties a Reading layout piece is compared on, board against build.
const PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'marginTop', 'marginBottom', 'textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset', 'maxWidth', 'paddingTop', 'paddingLeft'];
const readPieces = (root) => {
  const r = document.querySelector(root + ' .sc-read'); const pick = (e) => { if (!e) return null; const s = getComputedStyle(e); return Object.fromEntries(['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'marginTop', 'marginBottom', 'textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset', 'maxWidth', 'paddingTop', 'paddingLeft'].map((k) => [k, s[k]])); };
  return { read: pick(r), back: pick(r.querySelector('.sc-link--back')), backWords: pick(r.querySelector('.sc-link--back span')), h1: pick(r.querySelector('.sc-h1')), date: pick(r.querySelector('.sc-date')), h2: pick(r.querySelector('.sc-h2')), body: pick(r.querySelector('.sc-body')) };
};

function measurePolicy() {
  const r1 = (n) => Math.round(n * 10) / 10;
  const root = document.querySelector('[data-measure="page"]'); const read = root.querySelector('.sc-read'); const B = (e) => e.getBoundingClientRect();
  const font = (e) => { const s = getComputedStyle(e); const lh = parseFloat(s.lineHeight); return `${s.fontSize}/${s.fontWeight}, leading ${isNaN(lh) ? s.lineHeight : r1(lh) + 'px'}`; };
  const kids = [...read.children].filter((e) => e.tagName !== 'ASIDE');
  const bodies = kids.filter((e) => e.classList.contains('sc-body'));
  // characters per rendered line, by the y of each character's box
  let maxChars = 0;
  for (const p of bodies) { const t = p.firstChild; if (!t) continue; const rg = document.createRange(); let y = null, n = 0;
    for (let i = 0; i < t.length; i++) { rg.setStart(t, i); rg.setEnd(t, i + 1); const rs = rg.getClientRects(); if (!rs.length) continue; const cy = Math.round(rs[0].top); if (y === null || Math.abs(cy - y) > 4) { maxChars = Math.max(maxChars, n); y = cy; n = 0; } n++; }
    maxChars = Math.max(maxChars, n); }
  const probe = document.createElement('div'); probe.style.width = '65ch'; probe.style.font = getComputedStyle(bodies[0]).font; read.appendChild(probe); const measurePx = r1(probe.getBoundingClientRect().width); probe.remove();
  const gaps = (sel) => kids.map((e, i) => (e.matches(sel) && kids[i - 1] ? [kids[i - 1], e] : null)).filter(Boolean);
  const h2s = kids.filter((e) => e.classList.contains('sc-h2'));
  const h2Above = r1(B(h2s[1]).top - B(kids[kids.indexOf(h2s[1]) - 1]).bottom); const h2Below = r1(B(kids[kids.indexOf(h2s[1]) + 1]).top - B(h2s[1]).bottom);
  const date = read.querySelector('.sc-date'); const bb = gaps('.sc-body').filter(([a]) => a.classList.contains('sc-body')).map(([a, b]) => r1(B(b).top - B(a).bottom));
  const lum = (c) => { const m = c.match(/[\d.]+/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  const ratio = (c) => { const l = lum(c); return (1.05 / (l + 0.05)).toFixed(2) + ':1'; };
  const rects = kids.map((e) => { const b = B(e); return [e.tagName + '.' + e.className, r1(b.x), r1(b.y - B(read).y), r1(b.width), r1(b.height)]; });
  const t = read.querySelector('.sc-h1'); const ts = getComputedStyle(t); const ringFoot = B(t).bottom + parseFloat(ts.outlineWidth) + parseFloat(ts.outlineOffset);
  const cv = document.createElement('canvas').getContext('2d'); cv.font = getComputedStyle(date).font; const mm = cv.measureText(date.textContent); const lb = B(date);
  const inkTop = lb.top + lb.height / 2 + (mm.fontBoundingBoxAscent - mm.fontBoundingBoxDescent) / 2 - mm.actualBoundingBoxAscent;   // baseline of a line centred in its box, less the letters' rise
  const list = read.querySelector('.sc-steps'); let st = null;
  if (list) { const lis = [...list.querySelectorAll('.sc-step')]; const fc = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const t = w.nextNode(); const rg = document.createRange(); rg.setStart(t, 0); rg.setEnd(t, 1); return rg.getClientRects()[0]; };
    const n = lis[0].querySelector('.sc-step__n'); const li = kids.indexOf(list);
    st = { nW: r1(B(n).width), colGap: r1(fc(lis[0].querySelector('.sc-body')).left - B(n).right), baselineDiff: r1(Math.abs(fc(n).bottom - fc(lis[0].querySelector('.sc-body')).bottom)), stepGap: r1(B(lis[1]).top - B(lis[0]).bottom),
      paraToList: r1(B(list).top - B(kids[li - 1]).bottom), listToPara: r1(B(kids[li + 1]).top - B(list).bottom), wordsRight: r1(Math.max(...lis.map((l) => B(l.querySelector('.sc-body')).right)) - B(read).left - parseFloat(getComputedStyle(read).paddingLeft)), role: list.getAttribute('role') }; }
  return { steps: st, ringClearDate: r1(B(date).top - ringFoot), ringIntoDate: r1(ringFoot - B(date).top), ringToDateInk: r1(inkTop - ringFoot), headH: r1(B(root.querySelector('.shell__head')).height), pageH: r1(B(read).height), h1Font: font(read.querySelector('.sc-h1')), dateFont: font(date), h2Font: font(h2s[0]), bodyFont: font(bodies[0]), maxChars, measurePx,
    h2Above, h2Below, dateToBody: r1(B(bodies[0]).top - B(date).bottom), gapBodyBody: bb.length ? Math.max(...bb) : null, sections: h2s.length, paragraphs: bodies.length,
    contrast: { body: ratio(getComputedStyle(bodies[0]).color), date: ratio(getComputedStyle(date).color), back: ratio(getComputedStyle(read.querySelector('.sc-link--back')).color) }, rects };
}

function measureHome() {
  const r1 = (n) => Math.round(n * 10) / 10;
  const root = document.querySelector('[data-measure="home"]'); const B = (e) => e.getBoundingClientRect(); const a = root.querySelector('.home__foot a');
  const rows = [...root.querySelectorAll('.home__row')]; const last = rows[rows.length - 1]; const lp = root.querySelector('.list-page');
  a.scrollIntoView({ block: 'center' }); const b = B(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = b.top - 30; y <= b.bottom + 30; y += 0.25) for (let x = b.left - 40; x <= b.right + 40; x += 1) { const e = document.elementFromPoint(x, y); if (e === a || a.contains(e)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const s = getComputedStyle(a); const lum = (c) => { const m = c.match(/[\d.]+/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  const hex = (c) => '#' + c.match(/\d+/g).slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join('');
  const f = document.querySelector('.home__foot a[data-state="focus"]'); f.scrollIntoView({ block: 'center' }); const fb = B(f); const fs = getComputedStyle(f); const o = parseFloat(fs.outlineWidth) + parseFloat(fs.outlineOffset);
  return { box: `${r1(b.width)} by ${r1(b.height)}`, hit: `${Math.round(x1 - x0 + 1)} by ${Math.round(y1 - y0 + 0.25)}`, color: hex(s.color), contrast: (1.05 / (lum(s.color) + 0.05)).toFixed(2) + ':1', gapAbove: r1(B(a).top - B(last).bottom), gapBelow: r1(B(lp).bottom - B(a).bottom),
    pageH: r1(B(root.querySelector('.shell')).height), ring: `${r1(fb.width + 2 * o)} by ${r1(fb.height + 2 * o)}, corner ${fs.borderRadius}, ${fs.outlineWidth} ${fs.outlineStyle}, ${fs.outlineOffset} off` };
}

const out = { at: new Date().toISOString(), dist: DIST };
const { appUrl, close } = await startServers({ appRoot: DIST });
try {
  for (const [name, launch] of [['webkit', () => webkit.launch()], ['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })]]) {
    const browser = await launch(); const R = (out[name] = { heights: {} });
    try {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage();
      for (const key of ['R2_Policy', 'R2_HomeLink']) { await page.goto(url(`measure-${key}.html`)); await page.waitForTimeout(300); R.heights[key] = await page.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height)); }
      await page.goto(url('measure-R2_Policy.html')); await page.waitForTimeout(300); Object.assign(R, await page.evaluate(measurePolicy)); const board = await page.evaluate(readPieces, '[data-measure="page"]');
      await page.goto(url('measure-clean.html')); await page.waitForTimeout(300); const clean = await page.evaluate(measurePolicy);
      R.notesShift = Math.max(...R.rects.map((r, i) => Math.max(...r.slice(1).map((v, j) => Math.abs(v - clean.rects[i][j + 1]))))); R.cleanSame = R.rects.length === clean.rects.length && R.rects.every((r, i) => r[0] === clean.rects[i][0]);
      await page.goto(url('measure-R2_HomeLink.html')); await page.waitForTimeout(300); R.home = await page.evaluate(measureHome);
      // the built Reading layout, at /components
      await page.goto(appUrl + '/components', { waitUntil: 'load' }); await page.waitForSelector('.sc-read'); await page.waitForTimeout(600);
      const built = await page.evaluate(readPieces, '');
      const diffs = [];
      for (const k of Object.keys(board)) { if (!board[k] || !built[k]) continue; for (const p of PROPS) if (!(k === 'h1' && /^padding|^margin/.test(p)) && board[k][p] !== built[k][p]) diffs.push(`${k}.${p}: board ${board[k][p]}, build ${built[k][p]}`); }
      R.conformDiffs = diffs; R.conform = diffs.length ? `${diffs.length} differences` : `all ${Object.keys(board).filter((k) => board[k] && built[k]).length * PROPS.length - PROPS.filter((p) => /^padding|^margin/.test(p)).length} values equal`;
      delete R.rects; await ctx.close();
    } finally { await browser.close(); }
  }
} finally { await close(); await writeFile(path.join(HERE, 'policy-measure.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); }
