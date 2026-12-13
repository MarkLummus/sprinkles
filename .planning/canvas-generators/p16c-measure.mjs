// Sid, 2026-12-13 (v2.1 design round 4, option C): measures p16c.py's two boards as plain pages (p16c.py measure <out>), so their notes carry figures, not CSS-source reasoning.
//   node p16c-measure.mjs <out with measure-R4_Narrow.html and measure-R4_ToolsList.html>   -> p16c-measure.json
// Playwright WebKit (Mark's iPad engine) and Chrome as a cross-check, 1366 x 1024, coarse pointer (hasTouch). Per frame: the bar strips' room (clear of the wordmark group,
// gutter, fits), the Tools button, the open list's box, where it stands against the bar's foot and the window's edge, what it covers, the focus ring's room inside the list, and
// the Tab order through the open list on the 1024 window (DOM order on the board, not the iPad).
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);
const FILES = ['R4_Narrow', 'R4_ToolsList'];

const FRAME = () => [...document.querySelectorAll('[data-measure]')].map((f) => {
  const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect(); const o = B(f); const vis = (e) => getComputedStyle(e).display !== 'none';
  const wh = (e) => { const b = B(e); return `${r1(b.width)} by ${r1(b.height)}`; };
  const q = (s) => f.querySelector(s); const res = {};
  const head = q('.shell__head'), lead = q('.shell__lead'), tools = q('.shell__tools');
  if (tools) {
    const items = [...tools.children].filter((e) => vis(e) && e.tagName !== 'INPUT');
    const first = items[0], last = items[items.length - 1];
    if (first && lead) res.clear = r1(B(first).x - B(lead).right);
    if (last) { res.rightGutter = r1(o.right - parseFloat(getComputedStyle(f).borderRightWidth || '0') - B(last).right); res.tools = `${r1(B(last).x - o.x)} to ${r1(B(last).right - o.x)}`; }
    res.tallest = r1(Math.max(...items.map((e) => B(e).height)));
    res.toolsX = [...tools.querySelectorAll(':scope > .shell__place')].map((e) => r1(B(e).x - o.x)).join(', ');
    res.barH = r1(B(head).height);
    if (f.dataset.w && !f.classList.contains('lb-end')) res.fits = res.rightGutter >= 47.5 && (res.clear === undefined || res.clear >= 19.5) && res.tallest <= 44.5 ? 'yes' : 'no';
    const st = q('.sc-status'); if (st) res.status = wh(st);
  }
  const btn = q('.sc-barlist > .sc-barbtn'); if (btn) { res.toolsBtn = wh(btn); res.btn = res.toolsBtn; }
  const list = q('.sc-barlist__list');
  if (list && head) {
    const lb = B(list); res.list = wh(list); res.below = r1(lb.top - B(head).bottom); res.rightTo = r1(B(btn).right - lb.right); res.right = r1(o.right - lb.right);
    res.row = wh(list.querySelector('.sc-baritem'));
    const ring = list.querySelector('.sc-baritem[data-state="focus"]');
    if (ring) { const s = getComputedStyle(ring); const out = parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth); const rb = B(ring), bw = parseFloat(getComputedStyle(list).borderLeftWidth);
      res.ringRoom = r1(Math.min(rb.left - out - lb.left - bw, lb.right - bw - (rb.right + out))); }
    if (f.dataset.open !== undefined) { // what lies under the list, on the page
      list.scrollIntoView({ block: 'center' }); const lc = B(list);
      list.style.visibility = 'hidden'; const e = document.elementFromPoint(lc.left + lc.width / 2, lc.top + lc.height / 2); list.style.visibility = '';
      // The page's words the list stands over: each text line on the page under the bar whose box meets the list's box. None means it covers only ground and lines.
      const seen = new Set(); const page = f.querySelector('.lb-clip'); const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
        if ([...r.getClientRects()].some((b) => b.right > lc.left && b.left < lc.right && b.bottom > lc.top && b.top < lc.bottom)) seen.add(n.textContent.trim().slice(0, 32)); }
      const c = page.querySelector('.home-lead, [class*="lead"]'); res.under = seen.size ? [...seen].map((t) => `"${t}"`).join(', ') : 'no words';
    }
  }
  const bf = q('.sc-barbtn[data-state="focus"]'); if (bf) { const s = getComputedStyle(bf); res.ring = `${s.outlineWidth} ink, ${s.outlineOffset} off, corner ${s.borderTopLeftRadius}`; }
  res.boxes = [...f.querySelectorAll('.sc-barbtn, .sc-baritem')].map((e) => wh(e)).join(' | ');
  return [f.dataset.measure, res];
});

async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {} };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    for (const key of FILES) {
      await p.goto(pathToFileURL(path.join(OUT, `measure-${key}.html`)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[key] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
      for (const [k, v] of await p.evaluate(`(${FRAME.toString()})()`)) res[k] = v;
      if (key === 'R4_Narrow') { // the Tab order through the open list, from Tools on the 1024 window; and Shift+Tab back
        const name = () => p.evaluate(() => { const e = document.activeElement; return e ? (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 24) : null; });
        await p.evaluate(() => document.querySelector('[data-measure="o1024"] .sc-barlist > .sc-barbtn').focus());
        const order = [await name()]; for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); order.push(await name()); }
        await p.evaluate(() => document.querySelector('[data-measure="o1024"] .sc-barlist > .sc-barbtn').focus()); await p.keyboard.press('Shift+Tab');
        res.tab = { order: order.join(', then ') + ` (Shift+Tab from Tools: ${await name()})` };
      }
    }
    // The longest line, whole, beside Update and Tools: the narrowest window it fits (20 clear) is the 1024 strip's width less its room beyond 20.
    if (res.c10241) res.fullFrom = Math.round((1024 - (res.c10241.clear - 20)) * 10) / 10;
    const lib = ['l-rest', 'l-hover', 'l-pressed', 'l-focus', 'l-open', 'l-openfocus', 'l-row-focus', 'l-row-hover', 'l-row-pressed', 'l-current'].map((k) => res[k] && res[k].boxes);
    const btns = lib.map((x) => x && x.split(' | ')[0]); const rows = lib.slice(4).map((x) => x && x.split(' | ').slice(1).join(' | '));
    res.sameBoxes = new Set(btns).size === 1 && new Set(rows).size === 1 ? `yes, Tools ${btns[0]} in all ten, the rows ${rows[0]} in all six open` : `NO: ${JSON.stringify({ btns, rows })}`;
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p16c-measure.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ heights: [out.webkit.heights, out.chromium.heights], tab: out.webkit.tab, tabC: out.chromium.tab, same: [out.webkit.sameBoxes, out.chromium.sameBoxes] }, null, 1));
