// Sid, 2026-11-29 (v2.1 design round 1, COMP-02: the whole control library): step 1, measure before drawing.
//   node controls-measure.mjs <dist built from the commit to measure> [commit] [chromium]   -> controls-measure.json (WebKit) or controls-measure-chromium.json
// WebKit with a coarse pointer by default, 1366 x 1024, the dist served read-only on a throwaway 127.0.0.1 port (never Mark's preview, no Vite process), one throwaway context.
// It answers four questions from the real DOM:
//   1. does any button stand on Sheet ground on the read Sheet, or show in print;   2. does any underlined-word action stand on Sheet ground on the read Sheet;
//   3. which folds stand on Sheet ground;   4. the Place as built (bar, rail as the fly-out, tab row at 393), and the built looks the library is drawn from.
// "Ground" is the first painted background among a control's ancestors (not its own). Sheet ground is --sheet-ground, rgb(247, 247, 244).
// Hover, pressed and focus are read in a second, fine-pointer context with a real mouse and a real Tab.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { webkit, chromium } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '../milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2]); const useChromium = process.argv[4] === 'chromium';
const out = { dist: DIST, commit: process.argv[3] || null, engine: useChromium ? 'chromium' : 'webkit', at: new Date().toISOString(), states: {}, errors: [] };
const dead = setTimeout(async () => { console.log('TIMEOUT'); await save(); process.exit(2); }, 400000);
const save = () => writeFile(path.join(HERE, useChromium ? 'controls-measure-chromium.json' : 'controls-measure.json'), JSON.stringify(out, null, 1));

const collect = () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const painted = (c) => c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent';
  const ground = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const b = getComputedStyle(p).backgroundColor; if (painted(b)) return { bg: b, by: p.tagName.toLowerCase() + (p.className && typeof p.className === 'string' ? '.' + p.className.split(' ')[0] : '') }; } return { bg: 'none', by: null }; };
  const style = (e, pseudo) => { const s = getComputedStyle(e, pseudo); return { color: s.color, bg: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, borderB: `${s.borderBottomWidth} ${s.borderBottomStyle} ${s.borderBottomColor}`, radius: `${s.borderTopLeftRadius} ${s.borderTopRightRadius} ${s.borderBottomRightRadius} ${s.borderBottomLeftRadius}`, padding: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
    font: `${s.fontSize}/${s.fontWeight} ${s.fontFamily.split(',')[0]}`, lh: s.lineHeight, deco: `${s.textDecorationLine} ${s.textDecorationThickness} ${s.textUnderlineOffset} ${s.textDecorationColor}`, minH: s.minHeight, transform: s.textTransform, tracking: s.letterSpacing, outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} +${s.outlineOffset}`, display: s.display, gap: s.columnGap, w: s.width, h: s.height, content: pseudo ? s.content : undefined, shadow: s.boxShadow }; };
  const sel = 'button, a, select, input, textarea, summary, label.segmented__option, label.axis-mark__stop, h1, h2, h3, .page-status, [role="status"], [role="alert"]';
  return [...document.querySelectorAll(sel)].map((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); if (!b.width || !b.height || s.visibility === 'hidden' || (e.tagName === 'INPUT' && e.type === 'file')) return null; const g = ground(e);
    const row = { tag: e.tagName.toLowerCase(), type: e.getAttribute('type'), cls: typeof e.className === 'string' ? e.className : '', words: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 60), text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), ground: g.bg, groundBy: g.by, sheet: g.bg === 'rgb(247, 247, 244)',
      x: r1(b.left), y: r1(b.top + scrollY), w: r1(b.width), h: r1(b.height), current: e.getAttribute('aria-current'), expanded: e.getAttribute('aria-expanded'), pressed: e.getAttribute('aria-pressed'), checked: e.checked ?? null, ...style(e) };
    const bf = getComputedStyle(e, '::before'); if (bf.content && bf.content !== 'none') row.before = style(e, '::before');
    const svg = e.querySelector(':scope > svg'); if (svg) { const sb = svg.getBoundingClientRect(); const ss = getComputedStyle(svg); row.svg = { w: r1(sb.width), h: r1(sb.height), stroke: ss.stroke, strokeW: ss.strokeWidth, fill: ss.fill, html: svg.outerHTML.slice(0, 1500) }; }
    const words = [...e.children].filter((k) => k.tagName !== 'svg').map((k) => { const ks = getComputedStyle(k); return { tag: k.tagName.toLowerCase(), cls: k.className, t: k.textContent.trim().slice(0, 40), color: ks.color, font: `${ks.fontSize}/${ks.fontWeight}`, deco: `${ks.textDecorationLine} ${ks.textDecorationThickness} ${ks.textUnderlineOffset}`, transform: ks.textTransform, tracking: ks.letterSpacing, ml: ks.marginLeft, w: r1(k.getBoundingClientRect().width), x: r1(k.getBoundingClientRect().left) }; }); if (words.length && words.length < 8) row.kids = words;
    return row; }).filter(Boolean);
};
const frame = () => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const c = getComputedStyle(e); return { x: Math.round(b.left * 10) / 10, y: Math.round((b.top + scrollY) * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, bg: c.backgroundColor, pad: c.padding, gap: c.columnGap, border: `${c.borderBottomWidth} ${c.borderBottomStyle} ${c.borderBottomColor}`, borderT: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, shadow: c.boxShadow, position: c.position, display: c.display, html: e.outerHTML.length < 9000 ? e.outerHTML : null }; };
  return { head: q('.shell__head'), lead: q('.shell__lead'), tools: q('.shell__tools'), rail: q('.shell__rail'), tabs: q('.shell__tabs'), main: q('.shell__main'), sheet: q('.notebook-body__sheet'), recipePage: q('.recipe-page'), log: q('.notebook-log'), band: q('.notebook-band'), notice: q('.page-status'), notFound: q('.not-found'), place: q('.place'), listPage: q('.list-page'), body: { bg: getComputedStyle(document.body).backgroundColor }, coarse: matchMedia('(pointer: coarse)').matches, w: innerWidth }; };

const { appUrl, close } = await startServers({ appRoot: DIST });
const browser = useChromium ? await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }) : await webkit.launch();
const READ = '/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1';
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  const snap = async (key) => { out.states[key] = { url: page.url().replace(appUrl, ''), frame: await page.evaluate(frame), controls: await page.evaluate(collect) }; };
  const go = async (p, wait = '.shell') => { await page.goto(appUrl + p, { waitUntil: 'load' }); await page.waitForSelector(wait); await page.waitForTimeout(900); };
  const clickUntil = async (target, sel) => { for (let i = 0; i < 6; i++) { await target().first().click(); try { await page.waitForSelector(sel, { timeout: 1200 }); return; } catch { /* a first click after a navigation can miss */ } } throw new Error('never appeared: ' + sel); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { out.errors.push(`${name}: ${String(e).slice(0, 300)}`); } };

  await step('home', async () => { await go('/'); await snap('home'); await page.click('.shell__menu'); await page.waitForSelector('.shell__rail--open'); await page.waitForTimeout(300); await snap('home-places-open'); });
  await step('notebook', async () => { await go('/notebook'); await snap('notebook'); });
  await step('ingredients', async () => { await go('/ingredients'); await snap('ingredients'); });
  await step('search', async () => { await go('/search'); await snap('search'); });
  await step('kitchen', async () => { await go('/kitchen'); await snap('placeholder-kitchen'); });
  await step('not-found', async () => { await go('/notebook/no-such-recipe/no-such-version'); await page.waitForTimeout(600); await snap('not-found'); });
  await step('read', async () => { await go(READ, '.notebook-version'); await snap('read');
    // every fold on the route, opened, so a control inside a closed fold is counted too
    for (let i = 0; i < 12; i++) { const closed = page.locator('button[aria-expanded="false"]'); if (!(await closed.count())) break; await closed.first().click(); await page.waitForTimeout(250); }
    await snap('read-all-folds-open');
 });
  // every seeded recipe's read Sheet, folds open, and Show changes where a version has it: what stands on Sheet ground
  await step('sheet-sweep', async () => { await go('/notebook'); const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/notebook/"]')].map((a) => a.getAttribute('href')))].filter((h) => !h.endsWith('/new'))); out.sweep = [];
    for (const h of links) { await go(h, '.shell'); try { await page.waitForSelector('.notebook-version', { timeout: 4000 }); } catch { out.sweep.push({ route: h, missing: true }); continue; }
      for (let i = 0; i < 12; i++) { const closed = page.locator('button[aria-expanded="false"]:not(.shell__menu)'); if (!(await closed.count())) break; await closed.first().click(); await page.waitForTimeout(200); }
      const onSheet = async () => (await page.evaluate(collect)).filter((r) => r.sheet && ['button', 'a', 'select', 'input', 'textarea', 'summary'].includes(r.tag)).map((r) => `${r.tag}.${r.cls.split(' ')[0]}|${r.text.slice(0, 28)}`);
      const row = { route: page.url().replace(appUrl, ''), onSheet: await onSheet() };
      const sc = page.locator('button', { hasText: /^Show changes$/ }); if (await sc.count()) { await sc.first().click(); await page.waitForTimeout(400); row.showChanges = await onSheet(); }
      out.sweep.push(row); } });
  await step('print', async () => { await go(READ + '/print'); await page.waitForTimeout(1200); await snap('print-route-screen'); await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(400); await snap('print-route-print');
    await go(READ, '.notebook-version'); await page.waitForTimeout(400); await snap('read-in-print-media'); await page.emulateMedia({ media: 'screen' }); });
  // the built App looks the library is drawn from: the pens
  await step('rename', async () => { await go(READ, '.notebook-version'); await clickUntil(() => page.locator('button', { hasText: /^Rename$/ }), 'label.notebook-field'); await page.waitForTimeout(300); await snap('rename-open'); });
  await step('next-version', async () => { await go(READ, '.notebook-version'); await clickUntil(() => page.locator('.notebook-version__acts button', { hasText: /^Next version$/ }), '.notebook-ceremony'); await page.waitForTimeout(400); await snap('next-version-pen');
    await page.click('.notebook-ceremony__actions .notebook-action:not(.notebook-action--outline)'); await page.waitForTimeout(500); await snap('next-version-pen-save-without-name'); });
  await step('record', async () => { await go(READ, '.notebook-version'); const rec = () => page.locator('button', { hasText: /^(Record another|Record a batch|Record batch)$/ }); await clickUntil(rec, '.batch-margin--pen, .save-ceremony'); await page.waitForTimeout(500); await snap('record-pen');
    const add = page.locator('button', { hasText: /^Add tasting$/ }); if (await add.count()) { await add.first().click(); await page.waitForTimeout(500); }
    const stop = page.locator('label.axis-mark__stop'); if (await stop.count()) await stop.nth(3).click(); const chip = page.locator('button.chip-toggle'); if (await chip.count()) await chip.first().click(); const seg = page.locator('label.segmented__option'); if (await seg.count()) await seg.first().click(); await page.waitForTimeout(400);
    await snap('record-pen-tasting-marked');
    const saveB = page.locator('.notebook-log .save-ceremony button').last(); if (await saveB.count()) { await saveB.click(); await page.waitForTimeout(600); await snap('record-pen-save-pressed'); } });
  await step('creation', async () => { await go('/notebook'); await clickUntil(() => page.locator('.nb__head .notebook-action'), '.nb__new textarea'); await snap('notebook-new-form'); await page.fill('.nb__new textarea', 'Coffee'); await page.locator('.nb__new-actions button', { hasText: /^Start$/ }).click(); await page.waitForSelector('.ingredient-table-region'); await page.waitForTimeout(500); await snap('creation-editor'); });
  await ctx.close();

  // ---- the tab row, as built below 724 (not a 1366 thing; measured so the Place is whole) --------------------------------------------------------------------------------------
  await step('tabs-393', async () => { const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, deviceScaleFactor: 1 }); const p = await c.newPage(); await p.goto(appUrl + '/notebook', { waitUntil: 'load' }); await p.waitForSelector('.shell__tabs'); await p.waitForTimeout(800);
    out.states['tabs-393'] = { url: '/notebook', frame: await p.evaluate(frame), controls: (await p.evaluate(collect)).filter((r) => r.cls.includes('shell__place')) }; await c.close(); });

  // ---- hover, pressed, focus: a fine pointer, a real mouse, a real Tab ---------------------------------------------------------------------------------------------------------
  const fine = await browser.newContext({ viewport: { width: 1366, height: 1024 }, deviceScaleFactor: 1 }); const fp = await fine.newPage(); fp.setDefaultTimeout(6000);
  const pick = (sel, text) => (text ? fp.locator(sel, { hasText: text }) : fp.locator(sel)).first();
  const read = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, color: s.color, bg: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, padding: s.padding, deco: `${s.textDecorationLine} ${s.textDecorationThickness} ${s.textUnderlineOffset}`, weight: s.fontWeight, outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} +${s.outlineOffset}`, shadow: s.boxShadow, transform: s.transform, opacity: s.opacity, cursor: s.cursor, kid: e.firstElementChild ? getComputedStyle(e.querySelector('.fold-row__control') || e.firstElementChild).textDecorationThickness : null }; });
  const states = async (key, route, wait, sel, text) => { try { await fp.goto(appUrl + route, { waitUntil: 'load' }); await fp.waitForSelector(wait); await fp.waitForTimeout(900); const loc = pick(sel, text); if (!(await loc.count())) { out.errors.push(`states ${key}: not found`); return; }
    await fp.mouse.move(2, 500); const rest = await read(loc); await loc.hover(); await fp.waitForTimeout(250); const hover = await read(loc); await fp.mouse.down(); await fp.waitForTimeout(200); const pressed = await read(loc); await fp.mouse.move(2, 500); await fp.mouse.up(); await fp.waitForTimeout(150);
    await loc.evaluate((e) => { const prev = e.previousElementSibling; e.blur(); e.setAttribute('data-probe', '1'); }); let focus = null;
    for (let i = 0; i < 60; i++) { await fp.keyboard.press('Tab'); if (await fp.evaluate(() => document.activeElement?.getAttribute('data-probe') === '1')) { focus = await read(loc); break; } }
    out.pointer = out.pointer || {}; out.pointer[key] = { rest, hover, pressed, focus }; } catch (e) { out.errors.push(`states ${key}: ${String(e).slice(0, 200)}`); } };
  await states('home-action', '/', '.shell', '.home__action');
  await states('home-row-link', '/', '.shell', '.list-page a[href^="/notebook/"]');
  await states('place-search', '/', '.shell', '.shell__tools a.shell__place');
  await states('place-import', '/', '.shell', '.shell__tools button.shell__place');
  await states('notebook-action', READ, '.notebook-version', '.notebook-version__acts .notebook-action');
  await states('notebook-link-rename', READ, '.notebook-version', 'button.notebook-link', /^Rename$/);
  await states('text-control', READ, '.notebook-version', '.text-control');
  await states('fold-row', READ, '.notebook-version', 'button.fold-row');
  await states('new-recipe', '/notebook', '.nb__head', '.nb__head .notebook-action');
  await states('ing-head', '/ingredients', '.shell', '.ing__head');
  await fine.close();
} catch (e) { out.errors.push('fatal: ' + String(e).slice(0, 400)); } finally { await browser.close(); await close(); clearTimeout(dead); await save(); console.log(Object.keys(out.states).join(' '), '\nerrors:', out.errors); }
