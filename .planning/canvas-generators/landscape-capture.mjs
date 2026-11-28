// Sid, 2026-11-27 (Mark, chat, 2026-11-27: a phone in landscape is not an editing device and shows the phone arrangement, stretched; sketch 011 decision 60): captures the
// narrow (below-724) arrangement at landscape phone windows, where nobody has drawn or seen it, for the boards of landscape.py.
//   node landscape-capture.mjs <dist of a SCRATCH build> <shots dir> [chromium]   -> landscape-capture.json (WebKit) or landscape-capture-chromium.json
// The live build cannot show it (at 852 wide it serves the wide layout), so the dist is a scratch copy of app/ at 3adfd27e whose 724 rung also holds at a short window: every
// "(max-width: 723.98px)" prelude reads "(max-width: 723.98px), (max-height: 599.98px)", every "(min-width: 724px)" prelude also reads "and (min-height: 600px)", and
// BELOW_724_QUERY in useBelowDesktop.js takes the same list. Window height stands in for the device's short side HERE ONLY: it is a measuring rig, not the build's mechanism.
// Nothing else differs from main. Served from a throwaway 127.0.0.1 port (never Mark's preview on :4173; no Vite process).
// Windows: 852 x 393 and 932 x 430 (the phones Mark named, nothing taken off for the browser); 734 x 343 and 814 x 380 (the same two phones as iOS Safari is expected to lay them
// out in landscape with its bar showing and the notch sides inset, since index.html has no viewport-fit=cover: recalled figures, not read from a device).
// WebKit with touch by default. A kept Next version draft is made at 1366 x 1024 in the same context, then the window is turned. The clock is fixed at 4 Aug 2026.
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2]); const SHOTS = path.resolve(process.argv[3]); const useChromium = process.argv[4] === 'chromium'; await mkdir(SHOTS, { recursive: true });
const PENONLY = process.env.ONLY === 'pen'; const prior = PENONLY ? JSON.parse((await import('node:fs')).readFileSync(path.join(HERE, 'landscape-capture.json'))) : null;
const out = prior || { dist: DIST, engine: useChromium ? 'chromium' : 'webkit', at: new Date().toISOString(), states: {} };
const dead = setTimeout(() => { console.log('TIMEOUT', Object.keys(out.states).join(' ')); process.exit(2); }, 400000);
const SIZES = [[852, 393], [932, 430], [734, 343], [814, 380]];

const bake = (sel) => { const root = document.querySelector(sel); if (!root) return null;
  for (const i of root.querySelectorAll('input')) { if (i.type === 'radio' || i.type === 'checkbox') { if (i.checked) i.setAttribute('checked', ''); else i.removeAttribute('checked'); } else i.setAttribute('value', i.value); }
  for (const t of root.querySelectorAll('textarea')) t.textContent = t.value;
  return root.outerHTML; };
// what the page looks like as numbers: the window, the document, everything fixed or sticky, the longest lines of running words, and the controls
const measure = () => { const r1 = (n) => Math.round(n * 10) / 10; const box = (e) => { const b = e.getBoundingClientRect(); return { x: r1(b.left), y: r1(b.top + scrollY), w: r1(b.width), h: r1(b.height) }; };
  const name = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const pinned = [...document.querySelectorAll('body *')].filter((e) => { const p = getComputedStyle(e).position; return (p === 'fixed' || p === 'sticky') && e.getClientRects().length; }).map((e) => ({ el: name(e), pos: getComputedStyle(e).position, ...box(e) }));
  // running words: each element whose own text nodes hold words; characters per line = its text length / its line count
  const lines = []; const walker = document.createTreeWalker(document.querySelector('.shell__main') || document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set(); let n; while ((n = walker.nextNode())) { const e = n.parentElement; if (!n.textContent.trim() || seen.has(e) || !e.getClientRects().length) continue; seen.add(e);
    const s = getComputedStyle(e); if (s.visibility === 'hidden') continue; const range = document.createRange(); range.selectNodeContents(e); const rects = [...range.getClientRects()].filter((r) => r.width > 1);
    const tops = [...new Set(rects.map((r) => Math.round(r.top)))]; const text = e.textContent.trim().replace(/\s+/g, ' '); const widest = Math.max(0, ...tops.map((t) => rects.filter((r) => Math.round(r.top) === t).reduce((a, r) => a + r.width, 0)));
    lines.push({ el: name(e), chars: text.length, rows: tops.length, perLine: Math.round(text.length / Math.max(1, tops.length)), widest: r1(widest), boxW: r1(e.getBoundingClientRect().width), size: s.fontSize, text: text.slice(0, 90) }); }
  lines.sort((a, b) => b.widest - a.widest);
  const controls = [...(document.querySelector('#root') || document.body).querySelectorAll('button, a, summary, textarea, input, select')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 50), el: name(e).slice(0, 60), ...box(e) }));
  const over = [...document.querySelectorAll('#root *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 0.5).slice(0, 12).map((e) => ({ el: name(e), ...box(e) }));
  const main = document.querySelector('.shell__main'); const head = document.querySelector('.shell__head'); const tabs = document.querySelector('.shell__tabs');
  return { innerW: innerWidth, innerH: innerHeight, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, below724: matchMedia('(max-width: 723.98px), (max-height: 599.98px)').matches,
    head: head ? { ...box(head), pos: getComputedStyle(head).position } : null, tabs: tabs ? { ...box(tabs), pos: getComputedStyle(tabs).position, display: getComputedStyle(tabs).display } : null, main: main ? { ...box(main), padB: getComputedStyle(main).paddingBottom, padL: getComputedStyle(main).paddingLeft } : null,
    pinned, longest: lines.slice(0, 14), controls, over, small: controls.filter((c) => c.h < 43.5 || c.w < 43.5).slice(0, 40) }; };

const { appUrl, close } = await startServers({ appRoot: DIST });
const browser = useChromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await webkit.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 2 }); const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date('2026-08-04T12:00:00'));
  const load = async (route, sel = '.shell__main') => { await page.goto(appUrl + route, { waitUntil: 'load' }); await page.waitForSelector(sel); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700); };
  const clickUntil = async (target, sel) => { for (let i = 0; i < 6; i++) { await target().first().click(); try { await page.waitForSelector(sel, { timeout: 1200 }); return; } catch { /* a first click after a navigation can miss */ } } throw new Error('never appeared: ' + sel); };
  let W = 0, H = 0;
  const snap = async (key, { full = true } = {}) => { const k = `${key}_${W}`; out.states[k] = { url: page.url().replace(appUrl, ''), html: await page.evaluate(bake, '#root'), m: await page.evaluate(measure) };
    await page.screenshot({ path: path.join(SHOTS, `${k}-${out.engine}.png`) }); if (full) await page.screenshot({ path: path.join(SHOTS, `${k}-full-${out.engine}.png`), fullPage: true }); };

  // the seed's routes, read at the phone's upright size
  await page.setViewportSize({ width: 393, height: 852 }); await load('/');
  const hrefs = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.home__row')].map((r) => [r.querySelector('.home__standing').textContent, r.querySelector('.home__name a').getAttribute('href')]).reverse()));
  const awaiting = await page.evaluate(() => { const a = document.querySelector('.home__row .home__action[href*="/batch/"], .home__lead a[href*="/batch/"]'); return a ? a.getAttribute('href') : null; });
  out.routes = { tasted: hrefs['Tasted'], none: hrefs['Not yet churned'], awaiting, hrefs };
  await load(out.routes.tasted, '.notebook-version'); out.routes.batch = await page.evaluate(() => { const a = document.querySelector('a[href*="/batch/"]'); return a ? a.getAttribute('href') : null; });
  out.upright = { home: null }; await load('/'); out.upright.home = await page.evaluate(measure);

  const pass = async (tag) => {
    for ([W, H] of SIZES) {
      await page.setViewportSize({ width: W, height: H });
      if (!PENONLY) { await load('/'); await snap('home' + tag);
      await load('/notebook'); await snap('notebook' + tag); }
      if (!tag && !PENONLY) { await page.locator('.shell__more summary').click(); await page.waitForTimeout(400); await snap('more', { full: false }); }
      if (!PENONLY) for (const k of ['tasted', 'none']) { await load(out.routes[k], '.notebook-version'); await snap(`recipe_${k}` + tag); }
      if (false) { await load(out.routes.batch, '.notebook-version'); await snap('batch');
        await page.evaluate(() => { const l = document.querySelector('.notebook-log, .batch-log, [class*="log"]'); if (l) l.scrollIntoView(); }); await page.waitForTimeout(300); await snap('batch_at_log', { full: false }); }
      if (!tag && !PENONLY) { await load('/notebook/new'); await snap('new', { full: false }); await load('/ingredients'); await snap('ingredients'); await load('/search'); await snap('search', { full: false });
        await load(out.routes.tasted + '/print'); await snap('print'); }
      if (!tag) {      // the record pen, opened by the band's filled act; then the batch in view by Go to batch, and the tasting pen on a batch that awaits it
        await load(out.routes.none, '.notebook-version');
        try { await clickUntil(() => page.locator('.notebook-version__acts button', { hasText: /^Record batch$/ }), '.shell__main textarea, .shell__main input'); await page.waitForTimeout(500); await snap('pen');
          const f = page.locator('.shell__main textarea, .shell__main input').first(); await f.focus(); await page.waitForTimeout(300); out.states[`pen_${W}`].focusY = await page.evaluate(() => { const b = document.activeElement.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, innerH: innerHeight, label: document.activeElement.getAttribute('aria-label') }; }); await snap('pen_focus', { full: false }); } catch (e) { out.states[`pen_${W}`] = { error: String(e).slice(0, 300) }; }
        await load(out.routes.tasted, '.notebook-version');
        try { await page.locator('button, a', { hasText: /^Go to batch/ }).first().click(); await page.waitForTimeout(700); await snap('batch', { full: false }); } catch (e) { out.states[`batch_${W}`] = { error: String(e).slice(0, 300) }; }
        await load(out.routes.awaiting, '.notebook-version'); await snap('awaiting', { full: false });
        try { await clickUntil(() => page.locator('.notebook-version__acts button', { hasText: /^Record tasting$/ }), '.shell__main textarea'); await page.waitForTimeout(500); await snap('tasting_pen'); } catch (e) { out.states[`tasting_pen_${W}`] = { error: String(e).slice(0, 300) }; }
      }
    }
  };
  await pass('');

  // a kept Next version draft, made where the pen can open, then the window turned
  if (!PENONLY) {
  await page.setViewportSize({ width: 1366, height: 1024 }); await load(out.routes.tasted, '.notebook-version');
  await clickUntil(() => page.locator('.notebook-version__acts button', { hasText: /^Next version$/ }), '.notebook-ceremony'); await page.waitForTimeout(400);
  await page.fill('[aria-label="Version name"]', 'less cream'); await page.waitForTimeout(1500);
  await pass('_draft'); }
} finally { await writeFile(path.join(HERE, useChromium ? 'landscape-capture-chromium.json' : 'landscape-capture.json'), JSON.stringify(out)); clearTimeout(dead); await browser.close(); await close(); }
console.log(Object.keys(out.states).length, 'states', JSON.stringify(out.routes));
