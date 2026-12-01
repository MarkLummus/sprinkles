// Sid, 2026-11-30: measures the control library amendment (sketch 018 decisions 38 to 40, proposed) on LIB_Pieces2 as a plain page, so the board's notes carry figures.
//   SPRINKLES_STYLES=<styles at da2d8301> python3 controls.py measure <out> ; node libamend-measure.mjs <out>   -> libamend-measure.json
// Playwright WebKit and Chrome, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);

function measure() {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const q = (k) => document.querySelector(`[data-am="${k}"]`);
  const gap = (a, b) => r1(B(b).top - B(a).bottom);
  const firstChar = (p) => { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const t = w.nextNode(); const rg = document.createRange(); rg.setStart(t, 0); rg.setEnd(t, 1); return rg.getClientRects()[0]; };
  const inkTop = (el) => { const cv = document.createElement('canvas').getContext('2d'); cv.font = getComputedStyle(el).font; const m = cv.measureText(el.textContent); const b = B(el); return b.top + b.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 - m.actualBoundingBoxAscent; };
  const ring = (k) => { const h = q(k).querySelector('.sc-h1'); const d = q(k).querySelector('.sc-date'); const s = getComputedStyle(h); const foot = B(h).bottom + (s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset)); return { box: r1(B(d).top - foot), ink: r1(inkTop(d) - foot), titleToDate: r1(B(d).top - B(h).bottom), outline: s.outlineStyle }; };
  const p = (k) => [...q(k).querySelectorAll('.sc-body')];
  const body = p('para-after')[0]; const bs = getComputedStyle(body);
  const lis = [...q('steps-lead').querySelectorAll('.sc-step')]; const n = lis[0].querySelector('.sc-step__n'); const words = lis[0].querySelector('.sc-body');
  const fc = firstChar(words); const list = q('steps-lead').querySelector('.sc-steps');
  const probe = document.createElement('div'); probe.style.width = '65ch'; probe.style.font = bs.font; q('steps-lead').appendChild(probe); const measurePx = r1(B(probe).width); probe.remove();
  const inRead = q('steps-in-read'); const kids = [...inRead.children];
  const listIdx = kids.findIndex((e) => e.classList.contains('sc-steps'));
  const before = q('steps-before'); const bb = p('steps-before');
  return {
    lineGap: r1(parseFloat(bs.lineHeight) - parseFloat(bs.fontSize)),
    para: { before: gap(...p('para-before')), after: gap(...p('para-after')), headToBody: gap(q('para-after').querySelector('.sc-h2'), p('para-after')[0]) },
    steps: { nW: r1(B(n).width), colGap: r1(fc.left - B(n).right), stepGap: gap(lis[0], lis[1]), baselineDiff: r1(Math.abs(firstChar(n).bottom - fc.bottom)), numFont: `${getComputedStyle(n).fontSize}/${getComputedStyle(n).fontWeight}`, listW: r1(B(list).width), measurePx,
      wordsRight: r1(Math.max(...lis.map((l) => B(l.querySelector('.sc-body')).right)) - B(list).left), paraToList: gap(kids[listIdx - 1], kids[listIdx]), listToPara: gap(kids[listIdx], kids[listIdx + 1]),
      role: list.getAttribute('role'), heightAsList: r1(B(inRead).height), heightAsParas: r1(B(before).height), parasGap: gap(bb[1], bb[2]) },
    ring: { before: ring('ring-before'), after: ring('ring-after'), rest: ring('ring-rest') },
  };
}

const out = { at: new Date().toISOString() };
for (const [name, launch] of [['webkit', () => webkit.launch()], ['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })]]) {
  const browser = await launch();
  try { const page = await (await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 })).newPage();
    await page.goto('file://' + path.join(OUT, 'measure-part-LIB_Pieces2.html')); await page.waitForTimeout(400); out[name] = await page.evaluate(measure);
  } finally { await browser.close(); }
}
await writeFile(path.join(HERE, 'libamend-measure.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
