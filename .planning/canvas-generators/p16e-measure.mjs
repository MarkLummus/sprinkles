// Sid, 2026-12-14: measures p16e.py's five boards as plain pages with the stylesheet inlined (python3 p16e.py measure <out>), so their notes carry figures, not CSS-source
// reasoning. A canvas artboard gets no narrow viewport, so the frames under 724 are drawn with the build's narrow rules forced in (p16e.py) and measured here, not on the canvas.
//   node p16e-measure.mjs <out with measure-R4_*.html> [shots]   -> p16e-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Every [data-measure] frame is measured the same
// way: the header and what it holds, the status item, the tab row, More's list, the State panel, the State block and its action, and whether anything runs past the frame.
import { writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);
const KEYS = ['R4_PanelNoPage', 'R4_NotFound', 'R4_Under724', 'R4_Under724Page', 'R4_BlockNarrow'];
const files = (await readdir(OUT)).filter((f) => KEYS.some((k) => f === `measure-${k}.html`));
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o0 = B(f); const bl = parseFloat(getComputedStyle(f).borderLeftWidth) || 0; const o = { x: o0.x + bl, right: o0.right, bottom: o0.bottom, width: o0.width, height: o0.height }; const q = (s) => f.querySelector(s);
  const shown = (e) => e && getComputedStyle(e).display !== 'none' && B(e).width > 0;
  const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`; const font = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}`; };
  const res = { width: r1(o.width), height: r1(o.height) };
  const hd = q('.shell__head'), lead = q('.shell__lead'), st = q('.shell__head .sc-status'), tabs = q('.shell__tabs');
  if (hd) { res.barH = r1(B(hd).height); res.barPos = getComputedStyle(hd).position; res.rows = B(hd).height < 80 ? 1 : 2; }
  if (lead) res.lead = wh(lead);
  if (hd) res.toolsX = [...f.querySelectorAll('.shell__tools > .shell__place')].filter(shown).map((e) => r1(B(e).x - o.x)).join(', ') || 'none';
  if (st) { const b = B(st); res.status = { x: r1(b.x - o.x), y: r1(b.y - o.y), w: r1(b.width), h: r1(b.height), wh: wh(st), second: shown(st.querySelector('.sc-status__second')) && B(st.querySelector('.sc-status__second')).width > 2 };
    res.rightGutter = r1(o.right - parseFloat(getComputedStyle(f).borderRightWidth) - b.right); if (lead) res.clear = r1(b.x - B(lead).right); res.sameRow = lead ? Math.abs((b.top + b.height / 2) - (B(lead).top + B(lead).height / 2)) < 12 : null; }
  if (shown(tabs)) { const kids = [...tabs.children]; res.tabsH = r1(B(tabs).height); res.tabsFoot = r1(o.bottom - parseFloat(getComputedStyle(f).borderBottomWidth) - B(tabs).bottom); res.tileW = r1(B(kids[0]).width);
    const ul = tabs.querySelector('.shell__more[open] > ul'); if (ul) { res.more = wh(ul); const lis = [...ul.children].filter((li) => !li.classList.contains('shell__more-sep')); res.tileH = r1(B(lis[0]).height); res.stateTileH = r1(B(lis[lis.length - 1]).height); res.moreRows = lis.map((li) => li.textContent.trim()).join(' | '); } }
  const line = q('.lb-line'); if (line) { res.lineH = r1(B(line).height); res.lineFromFoot = r1(o.bottom - parseFloat(getComputedStyle(f).borderBottomWidth) - B(line).top); res.lineStatus = wh(line.querySelector('.sc-status')); }
  const ph1 = q('.sc-panel .sc-h1');
  if (ph1) { const b = q('.sc-panel .sc-body'); res.h1 = font(ph1); res.h1Words = ph1.textContent; res.body = font(b); res.bodyW = r1(B(b).width); res.bodyLines = Math.round(B(b).height / parseFloat(getComputedStyle(b).lineHeight)); res.panel = wh(q('.sc-panel'));
    const ln = q('.sc-panel .sc-link'), bt = q('.sc-panel .sc-btn'); if (ln) { res.link = wh(ln); res.linkTop = r1(B(ln).top - B(b).bottom); res.linkX = r1(B(ln).x - B(ph1).x); } if (bt) res.button = wh(bt); }
  const sb = q('.sc-state');
  if (sb) { const b = B(sb); res.state = wh(sb); res.stateX = r1(b.x - o.x); res.stateOver = r1(Math.max(0, b.right - (o.right - parseFloat(getComputedStyle(f).borderRightWidth)))); res.over = res.stateOver;
    const bt = sb.querySelector('.sc-btn'), wd = sb.querySelector('.sc-state__words'); if (bt) { res.button = wh(bt); res.btnToWords = r1(B(bt).x - B(wd).x); res.btnUnder = B(bt).top >= B(wd).bottom - 0.5; res.btnGap = r1(B(bt).top - B(wd).bottom); }
    const t = q('.sc-read .sc-h1'); if (t) res.titleGap = r1(b.top - B(t).bottom); }
  // Anything of the app's that runs past the frame's right edge (the page would scroll sideways).
  const edge = o.right - parseFloat(getComputedStyle(f).borderRightWidth);
  const past = [...f.querySelectorAll('.shell__head *, .shell__main *, .shell__tabs > *, .sc-state')].filter((e) => shown(e) && B(e).right > edge + 0.5 && !e.closest('.shell__more > ul') && getComputedStyle(e).position !== 'absolute');
  res.overflow = past.length ? `yes: ${[...new Set(past.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  res.stops = [...f.querySelectorAll('a[href], button, summary')].filter((e) => e.tabIndex >= 0 && shown(e) && !e.closest('.shell__more:not([open]) > ul')).map((e) => e.getAttribute('aria-label') || e.textContent.trim()).join(', ') || 'none';
  const names = (list) => list.filter((e) => e.tabIndex >= 0 && shown(e) && !e.closest('.shell__more:not([open]) > ul')).map((e) => e.getAttribute('aria-label') || e.textContent.trim()).join(', ') || 'none';
  if (hd) res.headStops = names([...hd.querySelectorAll('a[href], button, summary')]); if (shown(tabs)) res.tabStops = names([...tabs.querySelectorAll('a[href], button, summary')]);
  return [f.dataset.measure, res];
});
async function run(engine, name) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, errors: [] };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    for (const f of files) {
      const key = f.replace(/^measure-|\.html$/g, '');
      await p.goto(pathToFileURL(path.join(OUT, f)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[key] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
      res['docW_' + key] = await p.evaluate(() => document.documentElement.scrollWidth);
      for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
      if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${key}-${name}.png`), fullPage: true });
    }
    const strips = Object.keys(res).filter((k) => /^uS\d+$/.test(k)); if (strips.length) res.stripsBarH = [...new Set(strips.map((k) => res[k].barH))].join(', ');
    const fits = Object.keys(res).filter((k) => /^uF\d+$/.test(k)); if (fits.length) res.fitRows = fits.every((k) => res[k].rows === 1 && res[k].sameRow && res[k].overflow === 'none') ? 'yes, all ' + fits.length : 'NO: ' + fits.filter((k) => !(res[k].rows === 1 && res[k].sameRow && res[k].overflow === 'none')).join(', ');
    // At 320: which of the eight first phrases stay on the wordmark's row. Room = the header's content width (320 less its two gutters of 20) less the wordmark group.
    if (res.uF320) { const room = Math.round((320 - 40 - parseFloat(res.uF320.lead)) * 10) / 10; const ws = strips.map((k) => [res[k].status.w, res[k].headStops.split(', ').slice(1).join(', ')]); const fit = ws.filter(([w]) => w <= room);
      res.fit320 = { room, which: `${fit.length} of the ${ws.length} first phrases fit; not: ${ws.filter(([w]) => w > room).map(([, n]) => n.replace('This device, ', '').split(' · ')[0]).join('; ') || 'none'}` }; }
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit, 'webkit'), chromium: await run(chromium, 'chromium') };
await writeFile(path.join(HERE, 'p16e-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ heights: [out.webkit.heights, out.chromium.heights], errors: [out.webkit.errors, out.chromium.errors] }));
