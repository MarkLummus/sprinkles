// Sid, 2026-12-12 (v2.1 design round 4): measures the round 4 boards as plain pages (p16.py measure <out>), so the boards' notes carry figures, not CSS-source reasoning.
//   node p16-measure.mjs <out with measure-*.html>   -> p16-measure.json
// Playwright WebKit (Mark's iPad engine) and Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Every [data-measure] frame on a board is measured the same way:
// the Bar status item, Update, the built tools and the wordmark group in the bar; the State panel, State block, page notice and the Page title's gap in the page.
import { writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);
const CAP = JSON.parse(await readFile(path.join(HERE, 'p16-capture.json'), 'utf8'));
const files = (await readdir(OUT)).filter((f) => /^measure-R4_.*\.html$/.test(f));

const FRAME = (asBuilt) => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f);
  const rel = (e) => { const b = B(e); return { x: r1(b.x - o.x), y: r1(b.y - o.y), w: r1(b.width), h: r1(b.height), wh: `${r1(b.width)} by ${r1(b.height)}` }; };
  const q = (s) => f.querySelector(s); const res = { width: r1(o.width) };
  const st = q('.sc-status'), up = q('.sc-barbtn'), lead = q('.shell__lead'), tools = q('.shell__tools');
  if (st) res.status = rel(st); if (up) res.update = rel(up); if (lead) res.lead = rel(lead).wh;
  if (tools) {
    const places = [...f.querySelectorAll('.shell__tools > .shell__place')].filter((e) => getComputedStyle(e).display !== 'none');
    res.toolsX = places.map((e) => rel(e).x).join(', ');
    res.toolsSame = places.length === asBuilt.length && places.every((e, i) => Math.abs(rel(e).x - asBuilt[i]) < 0.5);
    const first = [...tools.children].find((e) => getComputedStyle(e).display !== 'none' && e.tagName !== 'INPUT');
    if (first && lead) { res.toolsStart = rel(first).x; res.clear = r1(B(first).x - B(lead).right); }
    const last = places[places.length - 1]; if (last) res.rightGutter = r1(o.right - B(last).right);
  }
  if (f.dataset.w) { // the narrow strips (R4_Narrow): every bar item on screen, the bar's height, and whether it fits (48 gutter, 20 clear of the wordmark group, no word wrapped)
    const hd = q('.shell__head'); res.barH = r1(B(hd).height);
    const items = [...tools.children].filter((e) => getComputedStyle(e).display !== 'none' && e.tagName !== 'INPUT' && !e.classList.contains('lb-row2')).concat([...f.querySelectorAll('.lb-row2 > *')]);
    res.tallest = r1(Math.max(...items.map((e) => B(e).height)));
    const right = Math.max(...items.map((e) => B(e).right)); res.rightGutter = r1(o.right - parseFloat(getComputedStyle(f).borderRightWidth) - right);
    res.fits = res.rightGutter >= 47.5 && res.clear >= 19.5 && res.tallest <= 44.5 ? 'yes' : 'no';
  }
  if (st && up) { res.gap = r1(B(up).x - B(st).right); if (st.closest('.shell__lead')) res.clear = r1(B(up).x - B(st).right); }
  if (st && st.closest('.shell__lead')) { const prev = st.previousElementSibling; if (prev) res.fromLead = r1(B(st).x - B(prev).right); }
  const font = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}`; };
  const ph1 = q('.sc-panel .sc-h1'); if (ph1) { res.h1 = font(ph1); res.body = font(q('.sc-panel .sc-body')); const c = q('.sc-count'); if (c) res.count = font(c); }
  const sb = q('.sc-state'); if (sb) { res.state = rel(sb).wh; const b = q('.sc-state .sc-btn'); if (b) res.button = rel(b).wh; }
  const n = q('.page-status'); if (n && n.textContent) { const nb = B(n); res.notice = `${r1(nb.width)} by ${r1(nb.height)}`; res.foot = r1(o.bottom - nb.bottom); }
  const t = q('.sc-read .sc-h1'); if (t && t.nextElementSibling) { const next = [...f.querySelectorAll('.sc-read > *')].find((e) => e !== t && B(e).height > 0 && B(e).top >= B(t).bottom - 0.5); if (next) res.titleGap = r1(B(next).top - B(t).bottom); }
  { const br = q('.shell__brand'); if (br) { const rg = document.createRange(); rg.selectNodeContents(br); res.brandX = r1(rg.getBoundingClientRect().x - o.x); res.brandW = r1(rg.getBoundingClientRect().width); res.brandY = r1(rg.getBoundingClientRect().y - o.y); res.barHeight = r1(B(f.querySelector('.shell__head')).height); res.brandLink = !!br.querySelector('a'); res.places = !!q('.shell__menu'); }
    res.stops = [...f.querySelectorAll('a[href], button')].filter((e) => e.tabIndex >= 0 && getComputedStyle(e).display !== 'none').map((e) => e.getAttribute('aria-label') || e.textContent.trim()).join(', ') || 'none'; } // D-14, 2026-12-13
  return [f.dataset.measure, res];
});

async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {} };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    let asBuilt = null;
    for (const f of files) {
      const key = f.replace(/^measure-|\.html$/g, '');
      await p.goto(pathToFileURL(path.join(OUT, f)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      // The bar as built, in this engine: a copy of the board's first 1366 strip with the status item and Update taken out, measured, then removed.
      if (!asBuilt) asBuilt = await p.evaluate(() => { const s = [...document.querySelectorAll('.lb-strip[data-measure]')].find((e) => e.getBoundingClientRect().width === 1366); if (!s) return null;
        const c = s.cloneNode(true); c.removeAttribute('data-measure'); c.querySelectorAll('.sc-status, .sc-barbtn').forEach((e) => e.remove()); document.body.appendChild(c);
        const o = c.getBoundingClientRect(); const xs = [...c.querySelectorAll('.shell__tools > .shell__place')].map((e) => Math.round((e.getBoundingClientRect().x - o.x) * 10) / 10); c.remove(); return xs; });
      if (asBuilt) res.asBuilt = asBuilt.join(', ');
      res.heights[key] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
      const frames = await p.evaluate(`(${FRAME.toString()})(${JSON.stringify(asBuilt)})`);
      for (const [k, v] of frames) res[k] = v;
    }
    const st = Object.keys(res).filter((k) => /^st\d+$/.test(k));
    res.statesToolsSame = st.every((k) => res[k].toolsSame) ? `yes, all ${st.length}, to the half pixel` : 'NO: ' + st.filter((k) => !res[k].toolsSame).join(', ');
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p16-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ heights: [out.webkit.heights, out.chromium.heights] }));
