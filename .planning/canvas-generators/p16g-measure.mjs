// Sid, 2026-12-18: measures p16g.py's two boards (R4_Held, R4_HeldPicks) as plain pages with the stylesheet inlined (python3 p16g.py measure <out>), so their notes carry
// figures, not CSS-source reasoning.
//   node p16g-measure.mjs <out with measure-R4_Held.html and measure-R4_HeldPicks.html> [shots]   -> p16g-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Every [data-measure] frame is measured the
// same way: the bar and its tools, the status item, the State block with its line and button, the section and its first row, the page notice, and anything past the frame.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEYS = ['R4_Held', 'R4_HeldPicks'];
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const q = (s) => f.querySelector(s);
  const shown = (e) => e && getComputedStyle(e).display !== 'none' && B(e).width > 0; const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`;
  const res = { width: r1(o.width), height: r1(o.height) };
  const hd = q('.shell__head'), lead = q('.shell__lead'), st = q('.shell__head .sc-status');
  if (hd) { res.barH = r1(B(hd).height); res.toolsX = [...f.querySelectorAll('.shell__tools > .shell__place')].filter(shown).map((e) => r1(B(e).x - o.x)).join(', ') || 'none'; }
  if (st) { const b = B(st); const s = getComputedStyle(st); const m = st.querySelector('.sc-mark'); res.status = { x: r1(b.x - o.x), w: r1(b.width), h: r1(b.height), wh: wh(st), words: st.textContent, state: st.dataset.status, current: st.getAttribute('aria-current'), weight: s.fontWeight, shadow: s.boxShadow, mark: m ? wh(m) : null, rows: Math.round(b.height / 44) };
    res.rightGutter = r1(o.right - parseFloat(getComputedStyle(f).borderRightWidth) - B(q('.shell__tools')).right); if (lead) { res.clear = r1(b.x - B(lead).right); res.sameRow = Math.abs(B(lead).top - b.top) < 30 ? 'yes' : 'no'; } }
  const sb = q('.sc-state');
  if (sb) { const b = B(sb); res.state = wh(sb); const line = sb.querySelector('.sc-state__words > .sc-body'); res.lines = Math.round(B(line).height / parseFloat(getComputedStyle(line).lineHeight)); res.lineWords = line.textContent; res.lead = sb.querySelector('.sc-lead').textContent;
    const bt = sb.querySelector('.sc-btn'); if (bt) { const s = getComputedStyle(bt); res.button = wh(bt); res.buttonWords = bt.textContent; res.buttonFill = s.backgroundColor; res.btnUnder = B(bt).top >= B(line).bottom - 1 ? 'under the words' : 'right of the words'; }
    const rl = sb.querySelector('.sc-result'); if (rl) res.result = rl.textContent;
    const t = q('.sc-read .sc-h1'); if (t) res.titleGap = r1(b.top - B(t).bottom); }
  const secs = [...f.querySelectorAll('.sc-section')];
  if (secs.length) { const h = secs[0].querySelector('.sc-h2'); res.sections = secs.map((s) => s.querySelector('.sc-h2').textContent).join(', '); if (sb) res.sectionGap = r1(B(h).top - B(sb).bottom);
    const held = secs.find((s) => s.querySelector('.sc-entry .sc-link:not(.sc-link--word):only-child')) || secs[0]; const e = held.querySelector('.sc-entry'); res.entry = wh(e); res.entryWhat = e.querySelector('.sc-entry__what').textContent;
    const l = e.querySelector('a.sc-link'); if (l) { res.entryLink = wh(l); res.entryLinkWords = l.textContent; } res.entryButtons = e.querySelectorAll('button').length; res.listW = r1(B(held.querySelector('.sc-entries')).width); }
  res.entries = f.querySelectorAll('.sc-entry').length;
  const nt = q('.page-status'); if (nt && nt.textContent) { res.notice = wh(nt); res.noticeWords = nt.textContent; res.noticeFoot = r1(o.bottom - B(nt).bottom); res.noticePos = getComputedStyle(nt).position; }
  res.stops = [...f.querySelectorAll('a[href], button')].filter((e) => e.tabIndex >= 0 && shown(e)).map((e) => e.textContent.trim()).slice(0, 14).join(', ') || 'none';
  const past = [...f.querySelectorAll('.shell__head *, .sc-read *, .sc-state, .sc-entries')].filter((e) => shown(e) && B(e).right > o.right + 0.5 && getComputedStyle(e).position !== 'absolute' && !e.closest('.visually-hidden, .sc-status__name'));
  res.overflow = past.length ? `yes: ${[...new Set(past.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  return [f.dataset.measure, res];
});
async function run(engine, name) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, errors: [], docW: {} };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    for (const KEY of KEYS) {
      await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
      res.docW[KEY] = await p.evaluate(() => document.documentElement.scrollWidth);
      res.coarse = await p.evaluate(() => matchMedia('(pointer: coarse)').matches);
      for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
      if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${KEY}-${name}.png`), fullPage: true });
    }
    const t = ['hb1', 'hb3', 'hp1', 'hl1'].map((k) => res[k].toolsX);
    res.toolsSame = t.every((x) => x === t[0]) ? 'the same in every frame' : `NOT the same: ${t.join(' / ')}`;
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit, 'webkit'), chromium: await run(chromium, 'chromium') };
await writeFile(path.join(HERE, 'p16g-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ heights: [out.webkit.heights, out.chromium.heights], errors: [out.webkit.errors, out.chromium.errors], docW: [out.webkit.docW, out.chromium.docW] }));
