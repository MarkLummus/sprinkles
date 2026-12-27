// Phase 13, plan 13-10 (D-18, CONTRACT sections 2 to 4): the ring rule, the boxes' stability and the
// Word's 44 by 44 hit area, measured in a real engine. jsdom has no layout, so this file builds the
// app into a fresh temporary folder (never app/dist: Mark deploys that by hand), serves it with Vite's
// preview() on 127.0.0.1, and opens /components in Playwright WebKit at 1366. Playwright WebKit is not
// the iPad: every result here is device-unverified until Mark passes the iPad rows (13-ipad-rows.md).
//
// Sketch 018 decisions 34 (the Outline label's pressed blue) and 35 (the 44px hit area on links) are
// measured here too.
//
// Not a second dev server: preview() optimises no dependencies, so the one-Vite-process rule's cause
// (a dev server's dependency optimiser racing a second one) does not apply.
//
// The ready barrier (main.jsx mounts the app only after the store's seed): after opening /components,
// wait until .cp-page is in the page and no .app-boot line is, then for document.fonts.ready and two
// animation frames; nothing is measured before it.
/* eslint-disable no-new-func -- the page gets the helpers as their own source text and rebuilds them there. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { preview } from 'vite';
import { webkit } from 'playwright-core';

const run = promisify(execFile);
const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VIEWPORT = { width: 1366, height: 1024 };
const MIN_CORNER = 4;
const MIN_RING = 2;

let outDir;
let server;
let browser;
let baseUrl;

beforeAll(async () => {
  outDir = mkdtempSync(path.join(tmpdir(), 'sprinkles-ring-'));
  await run('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'warn'], {
    cwd: APP_DIR,
    env: { ...process.env, NODE_ENV: 'production' },
    maxBuffer: 16 * 1024 * 1024,
  });
  server = await preview({
    root: APP_DIR,
    logLevel: 'silent',
    build: { outDir },
    preview: { host: '127.0.0.1', port: 4417, strictPort: false, open: false },
  });
  baseUrl = server.resolvedUrls.local[0].replace(/\/$/, '');
  browser = await webkit.launch();
}, 120_000);

// Closing a browser under a full-suite load can pass vitest's 10 s default for a hook (seen once on
// 2026-12-16 in first-copy-start.test.js, which closes two), so this hook has its own limit. The preview
// server's own close destroys any connection still open before it waits, so a held connection cannot keep the
// hook waiting (quick 261216-f5r).
afterAll(async () => {
  await browser?.close().catch(() => {});
  await server?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
}, 60_000);

async function frames(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function openComponents(context) {
  const page = await context.newPage();
  await page.goto(`${baseUrl}/components`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, {
    timeout: 20000,
  });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await frames(page);
  return page;
}

// Every context is closed by its test, even on a failure.
async function withContext(options, body) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, serviceWorkers: 'block', ...options });
  try {
    return await body(context);
  } finally {
    await context.close();
  }
}

// In the page: the one function that reads a ring and its four corners (controls-ring-sweep.mjs's
// rule: a ring is an outline that is solid and at least 2px wide; its corner is the element's own
// computed radius). Self-contained because Playwright serialises it.
const READ_RING = (el) => {
  const solid = (s) => s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2;
  const own = getComputedStyle(el);
  const after = getComputedStyle(el, '::after');
  const s = solid(own) ? own : solid(after) ? after : null;
  if (!s) return null;
  const corner = (name) => parseFloat(s.getPropertyValue(name));
  return {
    width: parseFloat(s.outlineWidth),
    corners: [
      corner('border-top-left-radius'),
      corner('border-top-right-radius'),
      corner('border-bottom-right-radius'),
      corner('border-bottom-left-radius'),
    ],
  };
};

const NAME_OF = (el) => {
  const classes = [...el.classList].filter((c) => c.startsWith('sc-')).join('.');
  const id = el.closest('[data-live]')?.getAttribute('data-live') ?? el.closest('[data-board-cell]')?.getAttribute('data-board-cell') ?? '';
  return `${el.tagName.toLowerCase()}${classes ? `.${classes}` : ''}[${id}] "${el.textContent.trim().slice(0, 24)}"`;
};

// The sweep over the page's stills (and the Page title, focused on arrival): every ring outside the
// Sheet look; the Sheet look's square ring is outside the rule (D-18).
async function sweepStills(page) {
  return page.evaluate(
    ({ readRing, nameOf, minRing, minCorner }) => {
      const read = new Function(`return (${readRing})`)();
      const name = new Function(`return (${nameOf})`)();
      const rings = [];
      const violations = [];
      let sheet = 0;
      for (const el of document.querySelectorAll('.cp-page *')) {
        const ring = read(el);
        if (!ring || ring.width < minRing) continue;
        if (el.closest('[data-look="sheet"]')) {
          sheet += 1;
          continue;
        }
        rings.push(name(el));
        if (ring.corners.some((c) => !(c >= minCorner))) {
          violations.push(`${name(el)} corners ${ring.corners.join(' ')}`);
        }
      }
      const stills = [...document.querySelectorAll('[data-state="focus"]')].filter((el) => !el.closest('[data-look="sheet"]')).length;
      const title = document.querySelector('.cp-page > .sc-h1');
      const titleRinged = !!title && !!read(title) && document.activeElement === title;
      return { rings: rings.length, sheet, stills, violations, titleRinged };
    },
    { readRing: READ_RING.toString(), nameOf: NAME_OF.toString(), minRing: MIN_RING, minCorner: MIN_CORNER },
  );
}


// Decision 35's sweeps. Each runs inside the page. A live control is an a or button inside .cp-page, not
// inside an inert stage, with a box. Its hit rect is its box for a control with no hit area, and for a link
// or the Word a rect centred on the box, max(width, 44) wide and 44 tall (README decision 35).
const SWEEP_SOURCE = () => {
  const isLive = (el) => {
    const r = el.getBoundingClientRect();
    return !el.closest('[inert]') && r.width > 0 && r.height > 0;
  };
  const hasHitArea = (el) => el.classList.contains('sc-link') && !el.classList.contains('sc-link--inline') && el.getAttribute('data-look') !== 'sheet' && el.getAttribute('aria-current') !== 'page';
  const hitRect = (el) => {
    const r = el.getBoundingClientRect();
    if (!hasHitArea(el)) return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    const w = Math.max(r.width, 44);
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return { left: cx - w / 2, right: cx + w / 2, top: cy - 22, bottom: cy + 22 };
  };
  const controlAt = (x, y) => document.elementFromPoint(x, y)?.closest('a, button') ?? null;
  const name = (el) => `${el.tagName.toLowerCase()}[${el.closest('[data-live]')?.getAttribute('data-live') ?? ''}] "${el.textContent.trim().slice(0, 24)}"`;
  // Pixel centres of a rect: x = left + 0.5, left + 1.5 ... while inside it.
  const points = (rect) => {
    const out = [];
    for (let x = Math.ceil(rect.left - 0.5) + 0.5; x < rect.right; x += 1) {
      for (let y = Math.ceil(rect.top - 0.5) + 0.5; y < rect.bottom; y += 1) out.push([x, y]);
    }
    return out;
  };
  const center = (el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  return { isLive, hasHitArea, hitRect, controlAt, name, points, center };
};

// Every live control's own box, and every live link's and Word's hit rect, reach no different control.
async function sweepMeetings(page) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page.evaluate((src) => {
    const { isLive, hasHitArea, hitRect, controlAt, name, points, center } = new Function(`return (${src})()`)();
    const meetings = [];
    for (const el of document.querySelectorAll('.cp-page a, .cp-page button')) {
      if (!isLive(el)) continue;
      center(el);
      const own = el.getBoundingClientRect();
      const rects = [['own box', { left: own.left, right: own.right, top: own.top, bottom: own.bottom }]];
      if (hasHitArea(el)) rects.push(['hit rect', hitRect(el)]);
      for (const [kind, rect] of rects) {
        const other = new Map();
        for (const [x, y] of points(rect)) {
          const hit = controlAt(x, y);
          if (hit && hit !== el) other.set(name(hit), (other.get(name(hit)) ?? 0) + 1);
        }
        for (const [who, n] of other) meetings.push(`${name(el)} ${kind} reaches ${who} at ${n} points`);
      }
    }
    return meetings;
  }, SWEEP_SOURCE.toString());
}

describe('/components in WebKit at 1366 (D-18, CONTRACT sections 2 to 4)', () => {
  it('every App-look ring on the stills has corners of at least 4px, the live titles keep their focus room', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      const sweep = await sweepStills(page);
      expect(sweep.violations, `rings under ${MIN_CORNER}px: ${sweep.violations.join('; ')}`).toEqual([]);
      expect(sweep.sheet, 'the Sheet look draws rings that the rule leaves out').toBeGreaterThan(0);
      expect(sweep.rings, `App rings ${sweep.rings}, focus stills ${sweep.stills}`).toBeGreaterThanOrEqual(sweep.stills);
      expect(sweep.titleRinged, 'the Page title has focus on arrival and draws a ring').toBe(true);

      // The live State panel's and Reading layout's Page titles, focused by script after a key press so
      // :focus-visible matches by the heuristic. Each keeps CONTRACT section 4's focus room.
      for (const live of ['panel-live', 'reading-live']) {
        await page.keyboard.press('Shift');
        const seen = await page.evaluate(
          ({ live: id, readRing }) => {
            const read = new Function(`return (${readRing})`)();
            const title = document.querySelector(`[data-live="${id}"] .sc-h1`);
            if (!title) return { missing: true };
            title.focus();
            const cs = getComputedStyle(title);
            const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-pad-word'));
            return {
              focused: document.activeElement === title,
              ring: read(title),
              pad,
              marginLeft: parseFloat(cs.marginLeft),
              marginRight: parseFloat(cs.marginRight),
              paddingLeft: parseFloat(cs.paddingLeft),
              paddingRight: parseFloat(cs.paddingRight),
            };
          },
          { live, readRing: READ_RING.toString() },
        );
        expect(seen.missing, `${live} has a Page title`).toBeUndefined();
        expect(seen.focused, `${live}: the title takes focus`).toBe(true);
        expect(seen.ring, `${live}: the focused title draws a solid ring of 2px or more`).not.toBeNull();
        expect(seen.ring.corners.every((c) => c >= MIN_CORNER), `${live}: corners ${seen.ring?.corners}`).toBe(true);
        expect(seen.pad, '--app-pad-word reads as a length').toBeGreaterThan(0);
        expect(seen.marginLeft, `${live}: margin-left`).toBe(-seen.pad);
        expect(seen.marginRight, `${live}: margin-right`).toBe(-seen.pad);
        expect(seen.paddingLeft, `${live}: padding-left`).toBe(seen.pad);
        expect(seen.paddingRight, `${live}: padding-right`).toBe(seen.pad);
      }
    });
  }, 60_000);

  it('sketch 018 decision 40: the reading-live Page title keeps 6px under it and its focus ring stands 2px clear of the date line', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      // A key press first, so :focus-visible matches the script's focus by the heuristic.
      await page.keyboard.press('Shift');
      const seen = await page.evaluate(() => {
        const title = document.querySelector('[data-live="reading-live"] .sc-h1');
        const date = document.querySelector('[data-live="reading-live"] .sc-date');
        if (!title || !date) return { missing: true };
        title.focus();
        const cs = getComputedStyle(title);
        return {
          focused: document.activeElement === title,
          titleBottom: title.getBoundingClientRect().bottom,
          dateTop: date.getBoundingClientRect().top,
          outlineOffset: parseFloat(cs.outlineOffset),
          outlineWidth: parseFloat(cs.outlineWidth),
        };
      });
      expect(seen.missing, 'reading-live has a Page title and a date line').toBeUndefined();
      expect(seen.focused, 'the title takes focus').toBe(true);
      expect(Math.abs(seen.dateTop - seen.titleBottom - 6), `date top ${seen.dateTop} under title bottom ${seen.titleBottom}`).toBeLessThanOrEqual(0.5);
      const ringBottom = seen.titleBottom + seen.outlineOffset + seen.outlineWidth;
      expect(seen.dateTop - ringBottom, `ring bottom ${ringBottom} above the date line's top ${seen.dateTop}`).toBeGreaterThanOrEqual(1.99);
    });
  }, 60_000);

  it('every live Tab stop takes its ring: rounded in the App look, square in the Sheet look, and the stops are exactly the expected set', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      // The expected set: every element inside .cp-page that takes Tab (tabIndex 0 or more), has a
      // non-empty box, has no inert ancestor, and itself or an ancestor carries data-live. A live
      // heading's tabindex -1 keeps it out.
      const expected = await page.evaluate(() =>
        [...document.querySelectorAll('.cp-page *')]
          .map((el, index) => ({ el, index }))
          .filter(({ el }) => {
            const box = el.getBoundingClientRect();
            return el.tabIndex >= 0 && box.width > 0 && box.height > 0 && !el.closest('[inert]') && el.closest('[data-live]') !== null;
          })
          .map(({ index }) => index),
      );
      expect(expected.length, 'the page has live Tab stops').toBeGreaterThan(20);

      // The Page title has focus on arrival, so the first Tab moves on from it.
      expect(await page.evaluate(() => document.activeElement === document.querySelector('.cp-page > .sc-h1'))).toBe(true);
      const reached = [];
      const problems = [];
      for (let presses = 0; presses < 300; presses += 1) {
        await page.keyboard.press('Tab');
        await frames(page);
        const seen = await page.evaluate(
          ({ readRing, nameOf }) => {
            const read = new Function(`return (${readRing})`)();
            const name = new Function(`return (${nameOf})`)();
            const el = document.activeElement;
            if (!el || !el.closest('.cp-page')) return { out: true };
            const all = [...document.querySelectorAll('.cp-page *')];
            return {
              index: all.indexOf(el),
              name: name(el),
              sheet: !!el.closest('[data-look="sheet"]'),
              ring: read(el),
            };
          },
          { readRing: READ_RING.toString(), nameOf: NAME_OF.toString() },
        );
        if (seen.out) break;
        reached.push(seen.index);
        if (!seen.ring) problems.push(`${seen.name}: no solid ring of 2px or more`);
        else if (seen.sheet) {
          if (seen.ring.corners.some((c) => c !== 0)) problems.push(`${seen.name}: Sheet-look ring corners ${seen.ring.corners.join(' ')}, expected 0`);
        } else if (seen.ring.corners.some((c) => !(c >= MIN_CORNER))) {
          problems.push(`${seen.name}: corners ${seen.ring.corners.join(' ')}, expected 4px or more`);
        }
      }
      expect(problems, problems.join('; ')).toEqual([]);
      expect(reached, 'the walk reaches the expected set in page order, none missing and none extra').toEqual(expected);
    });
  }, 60_000);

  it('the sweep can fail: square every sc- corner and it reports a violation', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      expect((await sweepStills(page)).violations).toEqual([]);
      await page.addStyleTag({ content: '[class*="sc-"] { border-radius: 0 !important; }' });
      await frames(page);
      const sweep = await sweepStills(page);
      expect(sweep.violations.length, 'a library ring with square corners is reported').toBeGreaterThan(0);
    });
  }, 60_000);

  it('no live control box changes size from rest to hover to pressed, and a pressed Current status item keeps its weight', async () => {
    await withContext({ hasTouch: false }, async (context) => {
      const page = await openComponents(context);
      expect(await page.evaluate(() => matchMedia('(hover: hover)').matches), 'a fine pointer context').toBe(true);
      // Every live link and button: not inside an inert stage. Each gets a probe number to find it again.
      const count = await page.evaluate(() => {
        let n = 0;
        for (const el of document.querySelectorAll('.cp-page a, .cp-page button')) {
          if (el.closest('[inert]')) continue;
          el.setAttribute('data-probe', String(n));
          n += 1;
        }
        return n;
      });
      expect(count, 'the page has live controls').toBeGreaterThan(20);
      const box = (i) =>
        page.evaluate((n) => {
          const el = document.querySelector(`[data-probe="${n}"]`);
          const r = el.getBoundingClientRect();
          return {
            name: `${el.tagName.toLowerCase()}[${el.closest('[data-live]')?.getAttribute('data-live') ?? ''}] "${el.textContent.trim().slice(0, 24)}"`,
            width: r.width,
            height: r.height,
          };
        }, i);
      const near = (a, b) => Math.abs(a - b) <= 0.5;
      const changed = [];
      for (let i = 0; i < count; i += 1) {
        const target = page.locator(`[data-probe="${i}"]`);
        await target.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        const rest = await box(i);
        await target.hover();
        const hover = await box(i);
        await page.mouse.down();
        const pressed = await box(i);
        // Leave the control before releasing, so the release lands no click.
        await page.mouse.move(0, 0);
        await page.mouse.up();
        if (!near(rest.width, hover.width) || !near(rest.height, hover.height)) {
          changed.push(`${rest.name} rest ${rest.width}x${rest.height} hover ${hover.width}x${hover.height}`);
        }
        if (!near(rest.width, pressed.width) || !near(rest.height, pressed.height)) {
          changed.push(`${rest.name} rest ${rest.width}x${rest.height} pressed ${pressed.width}x${pressed.height}`);
        }
      }
      expect(changed, changed.join('; ')).toEqual([]);

      // The pressed surface of the Bar status item, with the mouse held down on it (13-06: pressed wins
      // over Current's surface and Current keeps its weight; the board draws no such cell).
      const held = async (live) => {
        const target = page.locator(`[data-live="${live}"]`);
        await target.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        const rest = await target.evaluate((el) => getComputedStyle(el).backgroundColor);
        await target.hover();
        await page.mouse.down();
        await frames(page);
        const seen = await target.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { background: cs.backgroundColor, weight: cs.fontWeight };
        });
        await page.mouse.move(0, 0);
        await page.mouse.up();
        return { rest, ...seen };
      };
      const waiting = await held('status-waiting');
      const current = await held('status-current');
      expect(waiting.background, 'a pressed status item takes a surface of its own').not.toBe(waiting.rest);
      expect(current.background, 'a pressed Current status item shows the pressed surface').toBe(waiting.background);
      expect(current.weight, 'a pressed Current status item keeps its 600 weight').toBe('600');
    });
  }, 60_000);

  it('a tap lands on the live Clear over one whole 44 by 44 square, and every corner and edge midpoint reaches it', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'a coarse pointer context').toBe(true);
      // Clear of the sticky bar: the top of the 44 tall square around an 18 tall word lies beneath it
      // when the word is scrolled to the window's start.
      await page.evaluate(() => document.querySelector('[data-live="word-clear"]').scrollIntoView({ block: 'center' }));
      await frames(page);
      const seen = await page.evaluate(() => {
        const word = document.querySelector('[data-live="word-clear"]');
        const r = word.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const misses = [];
        for (let i = 0; i < 44; i += 1) {
          for (let j = 0; j < 44; j += 1) {
            const x = cx - 22 + 0.5 + i;
            const y = cy - 22 + 0.5 + j;
            const hit = document.elementFromPoint(x, y);
            if (!hit || !(hit === word || word.contains(hit))) {
              misses.push(`(${x}, ${y}) -> ${hit ? `${hit.tagName.toLowerCase()}.${hit.className}` : 'nothing'}`);
            }
          }
        }
        window.__clearClicks = 0;
        word.addEventListener('click', () => {
          window.__clearClicks += 1;
        });
        return { cx, cy, box: { width: r.width, height: r.height }, misses: misses.length, first: misses.slice(0, 5) };
      });
      expect(seen.misses, `points off the Word in its 44 by 44 square: ${seen.first.join('; ')} (box ${seen.box.width}x${seen.box.height})`).toBe(0);
      const left = seen.cx - 22;
      const right = seen.cx + 22;
      const top = seen.cy - 22;
      const bottom = seen.cy + 22;
      const points = [
        [left + 1, top + 1],
        [right - 1, top + 1],
        [right - 1, bottom - 1],
        [left + 1, bottom - 1],
        [seen.cx, top + 1],
        [right - 1, seen.cy],
        [seen.cx, bottom - 1],
        [left + 1, seen.cy],
      ];
      // Measured in WebKit 2359: the very first mouse event after a scroll, aimed at the hit area's top
      // edge (outside the word's own box), reaches the page behind it although elementFromPoint says
      // the Word; one move onto the Word first, as a pointer arriving would make, and every point
      // reaches it. A finger's first tap after a scroll is the iPad rows' step (13-ipad-rows.md).
      await page.mouse.move(seen.cx, seen.cy);
      for (const [x, y] of points) await page.mouse.click(x, y);
      const clicks = await page.evaluate(() => window.__clearClicks);
      expect(clicks, 'a click at each corner and edge midpoint reaches the Word').toBe(8);
    });
  }, 60_000);

  it('README decision 34: the Outline label takes the pressed blue while pressed and busy, the border and the box stay', async () => {
    const BLUE = 'rgb(20, 117, 221)';
    const PRESSED = 'rgb(17, 99, 188)';
    const read = (el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { color: cs.color, border: cs.borderTopColor, borderWidth: cs.borderTopWidth, width: r.width, height: r.height };
    };
    await withContext({ hasTouch: false }, async (context) => {
      const page = await openComponents(context);
      expect(await page.evaluate(() => matchMedia('(hover: hover)').matches), 'a fine pointer context').toBe(true);
      const target = page.locator('[data-live="btn-outline"]');
      await target.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      const rest = await target.evaluate(read);
      await target.hover();
      await frames(page);
      const hover = await target.evaluate(read);
      await page.mouse.down();
      await frames(page);
      const pressed = await target.evaluate(read);
      await page.mouse.move(0, 0);
      await page.mouse.up();
      expect(rest.color, 'rest label').toBe(BLUE);
      expect(hover.color, 'hover label').toBe(BLUE);
      expect(pressed.color, 'pressed label (held mouse)').toBe(PRESSED);
      expect(pressed.border, 'pressed border').toBe(BLUE);
      expect(pressed.borderWidth, 'pressed border width').toBe('2px');
      expect(Math.abs(pressed.width - rest.width), 'pressed width against rest').toBeLessThanOrEqual(0.5);
      expect(Math.abs(pressed.height - rest.height), 'pressed height against rest').toBeLessThanOrEqual(0.5);
    });
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      const seen = await page.evaluate((readSrc) => {
        const readFn = new Function(`return (${readSrc})`)();
        const out = {};
        out.busy = readFn(document.querySelector('[data-live="btn-outline-busy"]'));
        for (const n of [0, 1, 2, 3, 4, 5]) {
          const el = document.querySelector(`[data-board-cell="actions-and-places/Button · Outline/${n}"] .sc-btn--outline`);
          out[`outline${n}`] = el ? readFn(el) : null;
        }
        const state = document.querySelector('[data-board-cell="page-pieces/State block/4"] .sc-btn--outline');
        out.state4 = state ? readFn(state) : null;
        return out;
      }, read.toString());
      for (const key of ['busy', 'outline2', 'outline4', 'outline5', 'state4']) {
        expect(seen[key], `${key} is drawn`).not.toBeNull();
        expect(seen[key].color, `${key} label`).toBe(PRESSED);
        expect(seen[key].border, `${key} border`).toBe(BLUE);
        expect(seen[key].borderWidth, `${key} border width`).toBe('2px');
      }
      for (const key of ['outline0', 'outline1', 'outline3']) {
        if (seen[key]) expect(seen[key].color, `${key} label`).toBe(BLUE);
      }
    });
  }, 60_000);

  it('README decision 35: every App-look link except Inline carries the Word\'s unseen 44px ::after, and Inline, Sheet-look and Current carry none', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      const seen = await page.evaluate(() => {
        const rows = [];
        for (const el of document.querySelectorAll('.cp-page .sc-link')) {
          const cs = getComputedStyle(el);
          const after = getComputedStyle(el, '::after');
          const kind = el.classList.contains('sc-link--inline')
            ? 'inline'
            : el.getAttribute('data-look') === 'sheet'
              ? 'sheet'
              : el.getAttribute('aria-current') === 'page'
                ? 'current'
                : el.classList.contains('sc-link--word')
                  ? 'word'
                  : el.classList.contains('sc-link--back')
                    ? 'back'
                    : el.closest('.sc-entry')
                      ? 'entry'
                      : el.closest('.sc-panel')
                        ? 'panel'
                        : 'standalone';
          rows.push({
            kind,
            name: `${el.tagName.toLowerCase()}[${el.closest('[data-live]')?.getAttribute('data-live') ?? el.closest('[data-board-cell]')?.getAttribute('data-board-cell') ?? ''}] "${el.textContent.trim().slice(0, 24)}"`,
            position: cs.position,
            content: after.content,
            height: after.height,
            width: parseFloat(after.width),
            box: el.getBoundingClientRect().width,
          });
        }
        return rows;
      });
      const kinds = new Set(seen.map((row) => row.kind));
      for (const kind of ['standalone', 'back', 'entry', 'panel', 'word', 'inline', 'sheet', 'current']) {
        expect(kinds.has(kind), `the page holds a ${kind} link`).toBe(true);
      }
      const problems = [];
      for (const row of seen) {
        if (['inline', 'sheet', 'current'].includes(row.kind)) {
          if (row.content !== 'none') problems.push(`${row.kind} ${row.name}: ::after content ${row.content}, expected none`);
        } else {
          if (row.position !== 'relative') problems.push(`${row.kind} ${row.name}: position ${row.position}, expected relative`);
          if (row.content !== '""') problems.push(`${row.kind} ${row.name}: ::after content ${row.content}`);
          if (row.height !== '44px') problems.push(`${row.kind} ${row.name}: ::after height ${row.height}`);
          if (Math.abs(row.width - Math.max(row.box, 44)) > 0.5) problems.push(`${row.kind} ${row.name}: ::after width ${row.width}, box ${row.box}`);
        }
      }
      expect(problems, `${problems.length} problems: ${problems.slice(0, 6).join('; ')}`).toEqual([]);
    });
  }, 90_000);

  it('README decision 35: a tap lands on the live Standalone, Back, Reading layout Back and Entry row links over every pixel of a 44 tall hit rect', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'a coarse pointer context').toBe(true);
      const targets = {
        standalone: '[data-live="link-standalone"]',
        back: '[data-live="link-back"]',
        readingBack: '[data-live="reading-live"] a.sc-link--back',
        entryLink: '[data-live="entries-live"] .sc-entry a.sc-link',
      };
      for (const [label, selector] of Object.entries(targets)) {
        await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center', behavior: 'instant' }), selector);
        await frames(page);
        const seen = await page.evaluate(
          ({ sel, src }) => {
            const { points, hitRect } = new Function(`return (${src})()`)();
            const link = document.querySelector(sel);
            if (!link) return { missing: true };
            const r = link.getBoundingClientRect();
            const rect = hitRect(link);
            const misses = [];
            let total = 0;
            for (const [x, y] of points(rect)) {
              total += 1;
              const hit = document.elementFromPoint(x, y);
              if (!hit || !(hit === link || link.contains(hit))) misses.push(`(${x}, ${y}) -> ${hit ? `${hit.tagName.toLowerCase()}.${hit.className}` : 'nothing'}`);
            }
            return { box: { width: r.width, height: r.height }, rect, total, misses: misses.length, first: misses.slice(0, 5) };
          },
          { sel: selector, src: SWEEP_SOURCE.toString() },
        );
        expect(seen.missing, `${label} is on the page`).toBeUndefined();
        expect(seen.rect.bottom - seen.rect.top, `${label}: the hit rect is 44 tall`).toBe(44);
        expect(seen.misses, `${label}: points off the link in its hit rect (${seen.total} sampled, box ${seen.box.width}x${seen.box.height}): ${seen.first.join('; ')}`).toBe(0);
      }
    });
  }, 90_000);

  it('README decision 35: no hit area meets another control, and Open batch and Clear keep their space', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      const meetings = await sweepMeetings(page);
      expect(meetings, meetings.join('; ')).toEqual([]);

      const row = await page.evaluate((src) => {
        const { controlAt, points } = new Function(`return (${src})()`)();
        const entry = document.querySelector('[data-live="entries-live"] .sc-entry');
        entry.scrollIntoView({ block: 'center', behavior: 'instant' });
        const link = entry.querySelector('a.sc-link');
        const clear = entry.querySelector('button');
        const e = entry.getBoundingClientRect();
        const l = link.getBoundingClientRect();
        const c = clear.getBoundingClientRect();
        const cy = l.top + l.height / 2;
        let lastLink = -Infinity;
        let firstClear = Infinity;
        for (let x = Math.ceil(e.left - 0.5) + 0.5; x < e.right; x += 1) {
          const hit = controlAt(x, cy);
          if (hit === link) lastLink = Math.max(lastLink, x);
          if (hit === clear) firstClear = Math.min(firstClear, x);
        }
        // The rows each hit area reaches, down the control's own centre column.
        const span = (control, rect) => {
          const x = Math.round(rect.left + rect.width / 2 - 0.5) + 0.5;
          let top = Infinity;
          let bottom = -Infinity;
          for (let y = Math.floor(e.top) - 30 + 0.5; y < e.bottom + 30; y += 1) {
            if (controlAt(x, y) === control) {
              top = Math.min(top, y);
              bottom = Math.max(bottom, y);
            }
          }
          return { top, bottom };
        };
        return { entry: { top: e.top, bottom: e.bottom }, lastLink, firstClear, link: span(link, l), clear: span(clear, c), sampled: points({ left: 0, right: 1, top: 0, bottom: 1 }).length };
      }, SWEEP_SOURCE.toString());
      const gap = row.firstClear - row.lastLink - 1;
      expect(row.lastLink, 'Open batch is reached on the row\'s middle line').toBeGreaterThan(-Infinity);
      expect(row.firstClear, 'Clear is reached on the row\'s middle line').toBeLessThan(Infinity);
      expect(row.lastLink, 'Open batch lies before Clear').toBeLessThan(row.firstClear);
      expect(gap, `whole-pixel columns between Open batch's hit area and Clear's: ${gap} (README measured 10)`).toBeGreaterThanOrEqual(9);
      for (const key of ['link', 'clear']) {
        expect(row[key].top, `${key}'s hit area reaches up to the row's top, no further`).toBeGreaterThanOrEqual(row.entry.top);
        expect(row[key].bottom, `${key}'s hit area reaches down to the row's bottom, no further`).toBeLessThanOrEqual(row.entry.bottom);
      }
    });
  }, 90_000);

  it('the meeting sweep can fail: widen the Word\'s hit area and it reports a control reached', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      expect(await sweepMeetings(page)).toEqual([]);
      await page.addStyleTag({ content: '.cp-page .sc-link--word::after { min-width: 160px !important; }' });
      await frames(page);
      expect((await sweepMeetings(page)).length, 'a hit area over a neighbour is reported').toBeGreaterThan(0);
    });
  }, 90_000);

  it('README decision 35: Inline and Sheet-look links keep their own box as the hit area', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      for (const [label, selector] of [
        ['inline', '[data-live="link-inline"] .sc-link'],
        ['sheet', '[data-live="link-sheet"]'],
      ]) {
        await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center', behavior: 'instant' }), selector);
        await frames(page);
        const seen = await page.evaluate((sel) => {
          const link = document.querySelector(sel);
          if (!link) return { missing: true };
          const r = link.getClientRects()[0];
          const x = r.left + r.width / 2;
          const above = document.elementFromPoint(x, r.top - 6);
          const inside = document.elementFromPoint(x, r.top + r.height / 2);
          return {
            above: above === link || link.contains(above),
            inside: inside === link || link.contains(inside),
            content: getComputedStyle(link, '::after').content,
          };
        }, selector);
        expect(seen.missing, `${label} link is on the page`).toBeUndefined();
        expect(seen.inside, `${label}: its own box takes the tap`).toBe(true);
        expect(seen.above, `${label}: 6px above its box is not the link`).toBe(false);
        expect(seen.content, `${label}: no ::after`).toBe('none');
      }
    });
  }, 90_000);

  it('README decision 35 draws nothing: with the hit areas stripped, every box, the page height and every stage screenshot are the same', async () => {
    await withContext({ hasTouch: true }, async (context) => {
      const page = await openComponents(context);
      const SECTIONS = ['Link', 'Button · Word, and Link · Standalone: one drawing', 'Entry row', 'State panel', 'Reading layout'];
      const measure = () =>
        page.evaluate(() => {
          const boxes = [];
          for (const el of document.querySelectorAll('.cp-page .sc-link, .cp-page .sc-entry, .cp-page [data-board-cell], .cp-page [data-live]')) {
            const r = el.getBoundingClientRect();
            boxes.push([r.left + scrollX, r.top + scrollY, r.width, r.height]);
          }
          return { boxes, scrollHeight: document.scrollingElement.scrollHeight };
        });
      const shoot = async () => {
        const stages = page.locator('.cp-page [data-board-sec]').filter({ has: page.locator('[data-board-cell]') });
        const out = [];
        const count = await stages.count();
        for (let i = 0; i < count; i += 1) {
          const section = stages.nth(i);
          const title = await section.getAttribute('data-board-sec');
          if (!SECTIONS.includes(title)) continue;
          const cells = section.locator('[data-board-cell]');
          for (let j = 0; j < (await cells.count()); j += 1) out.push(await cells.nth(j).screenshot({ animations: 'disabled' }));
        }
        return out;
      };
      const before = await measure();
      const shotsBefore = await shoot();
      expect(shotsBefore.length, 'the five sections hold stages').toBeGreaterThan(20);
      await page.addStyleTag({ content: '.cp-page .sc-link::after { content: none !important; } .cp-page .sc-link { position: static !important; }' });
      await frames(page);
      const after = await measure();
      const shotsAfter = await shoot();
      expect(after.scrollHeight, 'the page height').toBe(before.scrollHeight);
      expect(after.boxes.length, 'the same elements are measured').toBe(before.boxes.length);
      const moved = [];
      before.boxes.forEach((box, i) => {
        if (box.some((v, k) => Math.abs(v - after.boxes[i][k]) > 0.01)) moved.push(`#${i} ${box.join(',')} -> ${after.boxes[i].join(',')}`);
      });
      expect(moved, moved.slice(0, 5).join('; ')).toEqual([]);
      const different = shotsBefore.map((buf, i) => (buf.equals(shotsAfter[i]) ? null : i)).filter((i) => i !== null);
      expect(different, `stage screenshots that differ: ${different.join(', ')}`).toEqual([]);
    });
  }, 120_000);
});
