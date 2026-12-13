// Sid, 2026-12-13 (Phase 16, 16-CONTEXT D-11 to D-13): measures R4_CopyMore as a plain page (p16d.py measure <out>), so the board's notes carry figures, not CSS-source reasoning.
//   node p16d-measure.mjs <out with measure-R4_CopyMore.html>   -> p16d-measure.json
// Playwright WebKit (Mark's iPad engine) and Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Every [data-measure] frame: the bar's lead group, its visible tools
// and Update; the State panel's title, line, button and link; the policy page's Back link and Page title; the page notice and its foot.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]); const KEY = 'R4_CopyMore';
const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const q = (s) => f.querySelector(s);
  const wh = (e) => `${r1(B(e).width)} by ${r1(B(e).height)}`; const font = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}`; };
  const res = { width: r1(o.width), height: r1(o.height) };
  const hd = q('.shell__head'); const lead = q('.shell__lead'); const up = q('.sc-barbtn');
  if (hd) res.barH = r1(B(hd).height); if (lead) res.lead = wh(lead); if (up) res.updateX = r1(B(up).x - o.x);
  res.tools = [...f.querySelectorAll('.shell__tools > *')].filter((e) => e.tagName !== 'INPUT' && getComputedStyle(e).display !== 'none').map((e) => e.textContent.trim()).join(', ') || 'none';
  res.status = q('.sc-status') ? q('.sc-status').textContent.trim() : 'none';
  const ph1 = q('.sc-panel .sc-h1');
  if (ph1) { const b = q('.sc-panel .sc-body'); res.h1 = font(ph1); res.body = font(b); res.bodyW = r1(B(b).width); res.bodyLines = Math.round(B(b).height / parseFloat(getComputedStyle(b).lineHeight));
    const bt = q('.sc-panel .sc-btn'), ln = q('.sc-panel .sc-link'); if (bt) res.button = wh(bt); if (ln) res.link = wh(ln); if (bt && ln) res.linkGap = r1(B(ln).x - B(bt).right);
    res.panelFoot = r1(o.bottom - B(q('.sc-panel')).bottom); res.overflowX = f.scrollWidth > f.clientWidth; }
  const back = q('.sc-link--back');
  if (back) { const t = q('.sc-read .sc-h1'); res.back = wh(back); res.backWords = back.textContent.trim(); res.backX = r1(B(back).x - o.x); res.backY = r1(B(back).y - B(hd).bottom); res.backToTitle = r1(B(t).top - B(back).bottom);
    res.advice = [...f.querySelectorAll('.sc-advice h3')].map((e) => e.textContent).join(' | '); }
  const n = q('.page-status'); if (n && n.textContent) { res.notice = wh(n); res.foot = r1(o.bottom - B(n).bottom); res.noticeX = r1(B(n).x - o.x); res.noticeFixed = getComputedStyle(n.parentElement).position; }
  const sb = q('.sc-state'); if (sb) res.state = wh(sb);
  { const br = q('.shell__brand'); if (br) { const rg = document.createRange(); rg.selectNodeContents(br); res.brandX = r1(rg.getBoundingClientRect().x - o.x); res.brandW = r1(rg.getBoundingClientRect().width); res.brandY = r1(rg.getBoundingClientRect().y - o.y); res.barHeight = r1(B(f.querySelector('.shell__head')).height); res.brandLink = !!br.querySelector('a'); res.places = !!q('.shell__menu'); }
    res.stops = [...f.querySelectorAll('a[href], button')].filter((e) => e.tabIndex >= 0 && getComputedStyle(e).display !== 'none').map((e) => e.getAttribute('aria-label') || e.textContent.trim()).join(', ') || 'none'; } // D-14, 2026-12-13
  return [f.dataset.measure, res];
});
async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {} };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errors = [];
    p.on('pageerror', (e) => errors.push(String(e))); p.on('requestfailed', (r) => errors.push('failed ' + r.url()));
    await p.goto(pathToFileURL(path.join(OUT, `measure-${KEY}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    res.heights[KEY] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
    res.docW = await p.evaluate(() => document.documentElement.scrollWidth); res.errors = errors;
    for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
    if (process.argv[3]) await p.screenshot({ path: path.join(OUT, `shot-${engine === chromium ? 'chromium' : 'webkit'}.png`), fullPage: true });
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p16d-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
