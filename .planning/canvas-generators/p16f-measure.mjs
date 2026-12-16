// Sid, 2026-12-16: measures p16f.py's one board (R4_CheckFailed) as a plain page with the stylesheet inlined (python3 p16f.py measure <out>), so its notes carry figures, not
// CSS-source reasoning.
//   node p16f-measure.mjs <out with measure-R4_CheckFailed.html> [shots]   -> p16f-measure.json
// Playwright WebKit (Mark's iPad engine) and the installed Google Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Every [data-measure] frame is measured the same
// way: the bar and its tools, the status item, the State block, its line and its button.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '../../app/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEY = 'R4_CheckFailed';
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const q = (s) => f.querySelector(s);
  const shown = (e) => e && getComputedStyle(e).display !== 'none' && B(e).width > 0; const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`;
  const res = { width: r1(o.width), height: r1(o.height) };
  const hd = q('.shell__head'), lead = q('.shell__lead'), st = q('.shell__head .sc-status');
  if (hd) { res.barH = r1(B(hd).height); res.toolsX = [...f.querySelectorAll('.shell__tools > .shell__place')].filter(shown).map((e) => r1(B(e).x - o.x)).join(', ') || 'none'; }
  if (st) { const b = B(st); const s = getComputedStyle(st); res.status = { x: r1(b.x - o.x), w: r1(b.width), h: r1(b.height), wh: wh(st), words: st.textContent, current: st.getAttribute('aria-current'), weight: s.fontWeight, outline: `${s.outlineStyle} ${s.outlineWidth}`, border: `${s.borderTopStyle} ${s.borderTopWidth}`, shadow: s.boxShadow, second: shown(st.querySelector('.sc-status__second')) };
    res.rightGutter = r1(o.right - B(q('.shell__tools')).right); if (lead) res.clear = r1(b.x - B(lead).right); }
  const sb = q('.sc-state');
  if (sb) { const b = B(sb); res.state = wh(sb); const line = sb.querySelector('.sc-state__words > .sc-body'); res.lines = Math.round(B(line).height / parseFloat(getComputedStyle(line).lineHeight)); res.lineWords = line.textContent; res.lead = sb.querySelector('.sc-lead').textContent;
    const bt = sb.querySelector('.sc-btn'); if (bt) { const s = getComputedStyle(bt); res.button = wh(bt); res.buttonWords = bt.textContent; res.buttonFill = s.backgroundColor; res.buttonInk = s.color; }
    const rl = sb.querySelector('.sc-result'); if (rl) res.result = rl.textContent;
    const t = q('.sc-read .sc-h1'); if (t) res.titleGap = r1(b.top - B(t).bottom); res.over = r1(Math.max(0, b.right - o.right)); }
  const ents = [...f.querySelectorAll('.sc-entry')]; if (ents.length) res.entries = ents.length;
  res.stops = [...f.querySelectorAll('a[href], button')].filter((e) => e.tabIndex >= 0 && shown(e)).map((e) => e.textContent.trim()).join(', ') || 'none';
  const past = [...f.querySelectorAll('.shell__head *, .shell__main *, .sc-state')].filter((e) => shown(e) && B(e).right > o.right + 0.5 && getComputedStyle(e).position !== 'absolute');
  res.overflow = past.length ? `yes: ${[...new Set(past.map((e) => e.className || e.tagName))].slice(0, 3).join(', ')}` : 'none';
  return [f.dataset.measure, res];
});
async function run(engine, name) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {}, errors: [] };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => res.errors.push(String(e))); p.on('requestfailed', (r) => res.errors.push('failed ' + r.url()));
    await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
    res.docW = await p.evaluate(() => document.documentElement.scrollWidth);
    res.coarse = await p.evaluate(() => matchMedia('(pointer: coarse)').matches);
    for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
    res.toolsSame = res.fc1.toolsX === res.fc2.toolsX && res.fc1.toolsX === res.fp1.toolsX ? 'the same in every frame' : `NOT the same: ${res.fc1.toolsX} / ${res.fc2.toolsX} / ${res.fp1.toolsX}`;
    if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${KEY}-${name}.png`), fullPage: true });
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit, 'webkit'), chromium: await run(chromium, 'chromium') };
await writeFile(path.join(HERE, 'p16f-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ heights: [out.webkit.heights, out.chromium.heights], errors: [out.webkit.errors, out.chromium.errors], docW: [out.webkit.docW, out.chromium.docW] }));
