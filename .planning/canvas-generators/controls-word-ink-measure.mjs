// Sid, 2026-11-30 (decision 37, decide-v21-lib-word-vs-link-look, "Word in ink, links stay blue"): every Word and every App-look link on the four control library sketch files, before
// and after the Word went to ink. WebKit and Chrome, 1366, coarse pointer, as plain pages.
//   node controls-word-ink-measure.mjs <before dir: the four sketch 018 files as they stood> <after dir: controls.py measure out, measure-<key>.html>   -> controls-word-ink-measure.json
// For each: its colour and its underline's, what stands behind it (the first painted background up the tree), the contrast between them, on a focused one the ring's colour and its
// contrast on the same ground, its box and its place in its cell's stage. summary compares before and after: nothing drawn may move.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/Documents/projects/sprinkles/app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const [BEFORE, AFTER] = process.argv.slice(2).map((p) => path.resolve(p));
const FILES = { LIB_Actions: 'actions-and-places.html', LIB_Forms: 'form-controls.html', LIB_Pieces: 'page-pieces.html', LIB_Sheet: 'sheet-looks.html' };
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + 0.05) / (y + 0.05)).toFixed(2) + ':1'; };
const MEASURE = () => {
  const hex = (c) => { const m = c.match(/[\d.]+/g).map(Number); return '#' + m.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };
  const painted = (c) => { const m = c.match(/[\d.]+/g); return m && (m.length < 4 || Number(m[3]) > 0); };
  const ground = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (painted(b)) return hex(b); } return '#ffffff'; };
  const r1 = (n) => Math.round(n * 10) / 10;
  return [...document.querySelectorAll('.sc-link')].filter((e) => e.dataset.look !== 'sheet').map((e) => {
    const cl = e.classList; const s = getComputedStyle(e); const t = cl.contains('sc-link--back') ? e.querySelector('span') : e; const ts = getComputedStyle(t);
    const kind = cl.contains('sc-link--word') ? 'word' : cl.contains('sc-link--inline') ? 'inline' : cl.contains('sc-link--back') ? 'back' : cl.contains('is-current') ? 'current' : 'standalone';
    const state = cl.contains('is-hover') ? 'hover' : cl.contains('is-pressed') ? 'pressed' : cl.contains('is-focus') ? 'focus' : cl.contains('lb-hit-after') ? 'hit' : 'rest';
    const sec = e.closest('.lb-sec'); const cell = e.closest('.lb-cell'); const stage = e.closest('.lb-stage').getBoundingClientRect(); const b = e.getBoundingClientRect();
    return { kind, state, text: e.textContent, section: sec.querySelector(':scope > h3').textContent, cell: [...sec.querySelectorAll('.lb-cell')].indexOf(cell), tag: cell.querySelector('.lb-tag').childNodes[0].textContent.trim().slice(0, 50),
      color: hex(s.color), line: hex(ts.textDecorationColor), thick: ts.textDecorationThickness, font: `${s.fontSize}/${s.fontWeight}`, bg: ground(e),
      ring: state === 'focus' ? hex(s.outlineColor) : null, box: [r1(b.width), r1(b.height)], at: [r1(b.left - stage.left), r1(b.top - stage.top)] };
  });
};
const out = { at: new Date().toISOString(), before: BEFORE, after: AFTER };
for (const engine of ['webkit', 'chromium']) {
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage(); const runs = {};
    for (const [run, dir] of [['before', BEFORE], ['after', AFTER]]) {
      const all = [];
      for (const [key, file] of Object.entries(FILES)) { await page.goto('file://' + path.join(dir, run === 'before' ? file : `measure-${key}.html`)); await page.waitForTimeout(300); all.push(...(await page.evaluate(MEASURE)).map((x) => ({ board: key, ...x }))); }
      for (const x of all) { x.ratio = ratio(x.color, x.bg); if (x.ring) x.ring_ratio = ratio(x.ring, x.bg); }
      runs[run] = { all };
    }
    const A = runs.after.all, B = runs.before.all; const words = A.filter((x) => x.kind === 'word'); const uniq = (a) => [...new Set(a)];
    const moved = A.filter((x, i) => !B[i] || B[i].text !== x.text || B[i].box.join() !== x.box.join() || B[i].at.join() !== x.at.join());
    const entry = (k) => A.find((x) => x.board === 'LIB_Pieces' && x.section === 'Entry row' && x.state === 'rest' && (k === 'word' ? x.kind === 'word' : x.kind === 'standalone'));
    runs.after.summary = {
      words: words.length, word_colors: uniq(words.map((x) => x.color)), word_lines: uniq(words.map((x) => x.line)), word_fonts: uniq(words.map((x) => x.font)),
      word_by_state: Object.fromEntries(['rest', 'hover', 'pressed', 'focus', 'hit'].map((s) => [s, uniq(words.filter((x) => x.state === s).map((x) => `${x.ratio} on ${x.bg}`)).join(', ') || null])),
      word_grounds: uniq(words.map((x) => x.bg)), ring: uniq(words.filter((x) => x.ring).map((x) => `${x.ring_ratio}`)).join(', '),
      word_where: Object.entries(words.reduce((m, x) => ({ ...m, [`${x.board} · ${x.section}`]: (m[`${x.board} · ${x.section}`] || 0) + 1 }), {})).map(([k, v]) => `${k}: ${v}`),
      link_colors: uniq(A.filter((x) => ['standalone', 'back', 'inline'].includes(x.kind)).map((x) => x.color)), link_ratios: uniq(A.filter((x) => ['standalone', 'back', 'inline'].includes(x.kind)).map((x) => `${x.ratio} on ${x.bg}`)),
      before_word_rest: uniq(B.filter((x) => x.kind === 'word' && x.state === 'rest').map((x) => x.ratio)).join(', '), before_word_colors: uniq(B.filter((x) => x.kind === 'word').map((x) => x.color)),
      compared: A.length, before_count: B.length, moved: moved.length, moved_list: moved.map((x) => `${x.board} ${x.section} #${x.cell} ${x.text}`),
      entry: { clear: entry('word')?.ratio, link: entry('link')?.ratio, words: words.filter((x) => x.board === 'LIB_Pieces').length },
    };
    out[engine] = runs;
  } finally { await browser.close(); }
}
await writeFile(path.join(HERE, 'controls-word-ink-measure.json'), JSON.stringify(out, null, 1));
for (const e of ['webkit', 'chromium']) console.log(e, JSON.stringify(out[e].after.summary, null, 1));
