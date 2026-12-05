// Sid, 2026-12-05 (v2.1 design round 3): measures the round 3 boards as plain pages (p15.py measure <out>), so the boards' notes carry figures, not CSS-source reasoning.
//   node p15-measure.mjs <out with measure-*.html>   -> p15-measure.json
// Playwright WebKit (Mark's iPad engine) and Chromium as a cross-check, 1366 x 1024, coarse pointer (hasTouch).
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const OUT = path.resolve(process.argv[2]);
const url = (f) => pathToFileURL(path.join(OUT, f)).href;
const CAP = JSON.parse(await readFile(path.join(HERE, 'p15-capture.json'), 'utf8'));

// what a tap lands on: walk out from the element's middle every quarter pixel, both axes, and keep the run that hits the element
const HIT = `window.__hit = (el) => { const b = el.getBoundingClientRect(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2; const on = (x, y) => { const e = document.elementFromPoint(x, y); return e && (e === el || el.contains(e)); };
  let l = cx, r = cx, t = cy, d = cy; while (on(l - 0.25, cy) && cx - l < 400) l -= 0.25; while (on(r + 0.25, cy) && r - cx < 400) r += 0.25; while (on(cx, t - 0.25) && cy - t < 100) t -= 0.25; while (on(cx, d + 0.25) && d - cy < 100) d += 0.25;
  return { l, r, t, d, w: Math.round(r - l), h: Math.round(d - t) }; };`;

async function run(engine) {
  const b = engine === chromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await engine.launch(); const res = { heights: {} };
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    for (const k of ['R3_Offer', 'R3_Library', 'R3_Privacy', 'R3_Home']) {
      if (k === 'R3_Offer') { await p.goto(url('measure-clean.html')); await p.waitForTimeout(200); globalThis.__ab = await p.evaluate(() => { const s = document.querySelector('[data-measure="strip0"]'); const o = s.getBoundingClientRect(); return [...s.querySelectorAll('.shell__tools > .shell__place')].map((e) => Math.round((e.getBoundingClientRect().x - o.x) * 10) / 10); }); }
      await p.goto(url(`measure-${k}.html`)); if (k === 'R3_Offer') await p.evaluate((a) => { window.__asBuilt = a; }, globalThis.__ab); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      res.heights[k] = await p.evaluate(() => Math.ceil(document.querySelector('.lb').getBoundingClientRect().height));
      if (k === 'R3_Offer') res.offer = await p.evaluate((bar) => {
        const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect();
        const s15 = document.querySelector('[data-measure="strip15"]'); const o = B(s15); const u = s15.querySelector('.sc-barbtn'); const ub = B(u);
        const tools = [...s15.querySelectorAll('.shell__tools > .shell__place')].map((e) => r1(B(e).x - o.x));
        const asBuilt = window.__asBuilt; const same = tools.every((x, i) => Math.abs(x - asBuilt[i]) < 0.5);
        const search = s15.querySelector('.shell__tools > a.shell__place');
        const s17 = document.querySelector('[data-measure="strip17"] .sc-status');
        const sl = document.querySelector('[data-measure="strip17long"]'); const slo = B(sl); const first = sl.querySelector('.shell__tools > *'); const lead = sl.querySelector('.shell__lead');
        return { box: `${r1(ub.width)} by ${r1(ub.height)} at x ${r1(ub.x - o.x)}`, toSearch: r1(B(search).x - ub.right), toolsSame: same ? 'the same x as built, to the half pixel: ' + tools.join(', ') : 'MOVED: ' + tools.join(', ') + ' against ' + asBuilt.join(', '),
          status17: `${r1(B(s17).width)} by ${r1(B(s17).height)}`, longStart: r1(B(first).x - slo.x), longClear: r1(B(first).x - B(lead).right) };
      }, CAP.bar);
      if (k === 'R3_Privacy') {
        res.privacy = await p.evaluate(() => {
          const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect();
          const root = document.querySelector('[data-measure="privacy"]'); const read = root.querySelector('.sc-read');
          const kids = [...read.children].filter((e) => e.tagName !== 'ASIDE');
          const h = kids.find((e) => e.tagName === 'H2' && e.textContent.startsWith('What stays')); const i = kids.indexOf(h);
          const [bodyP, adv1, adv2, st, last] = kids.slice(i + 1, i + 6);
          const f = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}`; };
          const hs = getComputedStyle(h); const ow = parseFloat(hs.outlineWidth) + parseFloat(hs.outlineOffset); const hb = B(h);
          const probe = document.createElement('div'); probe.style.width = '65ch'; probe.style.font = getComputedStyle(adv1.querySelector('.sc-body')).font; read.appendChild(probe); const measure = r1(B(probe).width); probe.remove();
          const widest = Math.max(...[adv1, adv2, st, last].map((e) => B(e).width));
          return { pageH: r1(B(root.querySelector('.shell__main')).height), ring: `${r1(hb.width + 2 * ow)} by ${r1(hb.height + 2 * ow)}, corner ${hs.borderTopLeftRadius}`,
            bodyToAdv: r1(B(adv1).top - B(bodyP).bottom), advToAdv: r1(B(adv2).top - B(adv1).bottom), advToSteps: r1(B(st).top - B(adv2).bottom), stepsToBody: r1(B(last).top - B(st).bottom),
            h3ToBody: r1(B(adv1.querySelector('.sc-body')).top - B(adv1.querySelector('.sc-h3')).bottom), measure: `${measure}px, the widest new block ${r1(widest)}px`, h3Font: f(adv1.querySelector('.sc-h3')), bodyFont: f(adv1.querySelector('.sc-body')),
            pos: kids.map((e) => r1(B(e).top - B(read).top)) };
        });
        res.read = { bodyToAdv: res.privacy.bodyToAdv, advToAdv: res.privacy.advToAdv, advToSteps: res.privacy.advToSteps, h3ToBody: res.privacy.h3ToBody };
      }
      if (k === 'R3_Home') {
        await p.evaluate(() => document.querySelector('[data-measure="home"] .home__foot').scrollIntoView({ block: 'center' }));
        await p.addScriptTag({ content: HIT });
        res.home = await p.evaluate(() => {
          const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect();
          const root = document.querySelector('[data-measure="home"]'); const [pol, adv] = root.querySelectorAll('.home__foot a'); const pb = B(pol), ab = B(adv);
          const ph = window.__hit(pol), ah = window.__hit(adv);
          const pad = (e) => parseFloat(getComputedStyle(e).paddingRight) + parseFloat(getComputedStyle(adv).paddingLeft); return { letters: r1(ab.left - pb.right + pad(pol)), box: `${r1(ab.width)} by ${r1(ab.height)}`, hit: `${ah.w} by ${ah.h}`, gap: r1(ab.left - pb.right), sameLine: Math.abs(ab.top - pb.top) < 0.5 ? 'yes' : 'no, ' + r1(ab.top - pb.top) + ' lower',
            hitApart: r1(ah.l - ph.r), polRel: [r1(pb.x - B(root).x), r1(pb.y - B(root).y)], pageH: r1(B(root.querySelector('.shell__main')).height) };
        });
      }
    }
    await p.goto(url('measure-clean.html')); await p.waitForTimeout(200);
    const clean = await p.evaluate(() => { const r1 = (n) => Math.round(n * 10) / 10; const B = (e) => e.getBoundingClientRect();
      const read = document.querySelector('[data-measure="privacy"] .sc-read'); const kids = [...read.children].filter((e) => e.tagName !== 'ASIDE');
      const hr = document.querySelector('[data-measure="homeclean"]'); const pol = hr.querySelector('.home__foot a');
      return { pos: kids.map((e) => r1(B(e).top - B(read).top)), polRel: [r1(B(pol).x - B(hr).x), r1(B(pol).y - B(hr).y)], homeH: r1(B(hr.querySelector('.shell__main')).height) }; });
    res.privacy.notesShift = Math.max(...clean.pos.map((y, i) => Math.abs(y - res.privacy.pos[i])));
    const d = [res.home.polRel[0] - clean.polRel[0], res.home.polRel[1] - clean.polRel[1]];
    res.home.policyMoved = Math.abs(d[0]) < 0.5 && Math.abs(d[1]) < 0.5 ? 'it stands where it stands without the new line' : `MOVED by ${d[0]}, ${d[1]}`;
    res.home.pageH = `${res.home.pageH} with the line, ${clean.homeH} without it`;
    res.privacy.pageH = `${res.privacy.pageH}`;
    await ctx.close();
  } finally { await b.close(); }
  return res;
}
const out = { at: new Date().toISOString(), webkit: await run(webkit), chromium: await run(chromium) };
await writeFile(path.join(HERE, 'p15-measure.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
