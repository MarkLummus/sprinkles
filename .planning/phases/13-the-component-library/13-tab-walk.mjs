// 13-10: the steps of the iPad check rows (13-ipad-rows.md, D-03) walked in Playwright WebKit at 1366 by
// 1024 with a coarse pointer (hasTouch: the iPad's pointer; desktop WebKit, like the iPad with Full
// Keyboard Access off, Tabs only to controls with an explicit tabindex), on a scratch production build,
// so each step is proven reachable before Mark is handed it (verify-device-check-steps-before-handing-over).
// Every line is device-unverified: Playwright WebKit on a Mac is not Mark's iPad, a finger's pressed look
// and the iPad's own Tab behaviour are his rows.
//
// Usage from the repo root, after building to a scratch folder:
//   S="${TMPDIR:-/tmp}/sprinkles-13"
//   npm --prefix app run build -- --outDir "$S/dist-13-10" --emptyOutDir
//   PROBE_DIST="$S/dist-13-10" node .planning/phases/13-the-component-library/13-tab-walk.mjs
//
// Steps, each printing "PASS <step>: <what was seen>" or "FAIL <step>: <what was seen>": arrival, tab,
// choice, clear, state, notice, announcer. The last line is "WALK PASS <n> steps"; any FAIL exits 1.
// The build is read from PROBE_DIST (resolved with path.resolve; app/dist is refused) and never written;
// the app is served on an ephemeral 127.0.0.1 port by 08-walk-server.mjs and every request to another
// origin is aborted. No Vite process is started. playwright-core comes from app/node_modules (or
// PLAYWRIGHT_CORE). The ready barrier: wait until .cp-page is in the page and no .app-boot line is, then
// document.fonts.ready and two animation frames.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

if (!process.env.PROBE_DIST) {
  console.log('FAIL setup: PROBE_DIST is not set; build to a scratch folder and pass it (this walk never serves app/dist)');
  process.exit(1);
}
// path.resolve drops the doubled slash a TMPDIR with a trailing slash leaves in the build path;
// 08-walk-server.mjs compares an unnormalised root with startsWith and answers 404 otherwise.
const DIST = path.resolve(process.env.PROBE_DIST);
const APP_DIST = path.join(REPO_ROOT, 'app', 'dist');
const realOf = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
if (DIST === APP_DIST || realOf(DIST) === realOf(APP_DIST)) {
  console.log(`FAIL setup: PROBE_DIST resolves to app/dist (${DIST}); build to a scratch folder instead`);
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.log(`FAIL setup: no index.html in PROBE_DIST ${DIST}`);
  process.exit(1);
}
const APP_CORE = path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? APP_CORE;
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL setup: playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}
const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

console.log('NOTE device-unverified: Playwright WebKit with a coarse pointer on a Mac; no line here is an iPad result');

const servers = await startServers({ appRoot: DIST });
const browser = await webkit.launch();
const context = await browser.newContext({
  viewport: { width: 1366, height: 1024 },
  hasTouch: true,
  deviceScaleFactor: 1,
  serviceWorkers: 'block',
});
await context.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  return route.abort();
});

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function openComponents() {
  const page = await context.newPage();
  await page.goto(`${servers.appUrl}/components`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await frames(page);
  // The page's own helpers: what the active element is, and the ring it draws. Plain functions on window.
  await page.evaluate(() => {
    const ringOf = (el) => {
      const s = getComputedStyle(el);
      if (!(s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2)) return null;
      return {
        width: parseFloat(s.outlineWidth),
        color: s.outlineColor,
        corners: ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'].map((n) =>
          parseFloat(s.getPropertyValue(n)),
        ),
      };
    };
    const label = (el) => {
      if (!el) return 'nothing';
      const live = el.closest('[data-live]')?.getAttribute('data-live');
      return `${el.tagName.toLowerCase()}${live ? `[${live}]` : ''} "${el.textContent.trim().slice(0, 30)}"`;
    };
    window.__walk = { ringOf, label };
  });
  return page;
}

const active = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return { label: window.__walk.label(el), text: el?.textContent.trim() ?? '', tag: el?.tagName.toLowerCase() ?? '', ring: el ? window.__walk.ringOf(el) : null };
  });

let passed = 0;
let failed = 0;
const pass = (step, text) => {
  passed += 1;
  console.log(`PASS ${step}: ${text}`);
};
const fail = (step, text) => {
  failed += 1;
  console.log(`FAIL ${step}: ${text}`);
};
const rounded = (ring) => ring && ring.corners.every((c) => c >= 4);

// Runs one step; any throw is a FAIL line, never a crash.
async function step(name, body) {
  try {
    await body();
  } catch (error) {
    fail(name, error.message);
  }
}

async function tab(page, times = 1, shift = false) {
  for (let i = 0; i < times; i += 1) await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
  await frames(page);
}

// Puts focus on a live control by script (the walk's own set-up, not a step the rows ask Mark for), then
// returns once it is the active element.
async function focusOn(page, selector) {
  await page.evaluate((s) => document.querySelector(s).focus(), selector);
  await frames(page);
}

let page = await openComponents();

// --- arrival ---------------------------------------------------------------------------------------
await step('arrival', async () => {
  const a = await active(page);
  const inkMatch = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--app-text)';
    document.body.append(probe);
    const ink = getComputedStyle(probe).color;
    probe.remove();
    return { ink, outline: getComputedStyle(document.activeElement).outlineColor };
  });
  if (a.tag !== 'h1' || a.text !== 'Components') return fail('arrival', `active element is ${a.label}, not the h1 "Components"`);
  if (!a.ring || a.ring.width !== 2) return fail('arrival', `the Page title draws no solid 2px ring (${JSON.stringify(a.ring)})`);
  if (inkMatch.ink !== inkMatch.outline) return fail('arrival', `the ring is ${inkMatch.outline}, not ink ${inkMatch.ink}`);
  if (!rounded(a.ring)) return fail('arrival', `the Page title's ring corners are ${a.ring.corners.join(' ')}, expected 4px or more`);
  pass('arrival', `the h1 "Components" has focus with a solid 2px ink ring, corners ${a.ring.corners.join(' ')}`);
});

// --- tab -------------------------------------------------------------------------------------------
await step('tab', async () => {
  const expected = await page.evaluate(() =>
    [...document.querySelectorAll('.cp-page *')]
      .map((el, index) => ({ el, index }))
      .filter(({ el }) => {
        const box = el.getBoundingClientRect();
        return el.tabIndex >= 0 && box.width > 0 && box.height > 0 && !el.closest('[inert]') && el.closest('[data-live]') !== null;
      })
      .map(({ index }) => index),
  );
  const order = [];
  const reached = [];
  const problems = [];
  let last = null;
  for (let presses = 0; presses < 300; presses += 1) {
    await page.keyboard.press('Tab');
    await frames(page);
    const seen = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || !el.closest('.cp-page')) return { out: true };
      return {
        index: [...document.querySelectorAll('.cp-page *')].indexOf(el),
        label: window.__walk.label(el),
        sheet: !!el.closest('[data-look="sheet"]'),
        ring: window.__walk.ringOf(el),
        inert: !!el.closest('[inert]'),
      };
    });
    if (seen.out) break;
    reached.push(seen.index);
    last = seen;
    order.push(seen.label);
    if (seen.inert) problems.push(`${seen.label} is inside an inert still`);
    if (!seen.ring) problems.push(`${seen.label}: no solid ring`);
    else if (seen.sheet) {
      if (seen.ring.corners.some((c) => c !== 0)) problems.push(`${seen.label}: Sheet-look ring corners ${seen.ring.corners.join(' ')}, expected 0`);
    } else if (!rounded(seen.ring)) problems.push(`${seen.label}: corners ${seen.ring.corners.join(' ')}, expected 4px or more`);
  }
  if (JSON.stringify(reached) !== JSON.stringify(expected)) {
    problems.push(`reached ${reached.length} stops, expected ${expected.length} (the live controls in page order)`);
  }
  if (!last || !last.sheet) problems.push('the last stop is not the Sheet-look link');
  if (problems.length) return fail('tab', problems.join('; '));
  console.log(`NOTE tab order (${order.length}): ${order.join(' > ')}`);
  pass(
    'tab',
    `${order.length} live stops in page order, none missing, none extra, each App-look ring rounded; the last, ${last.label}, has the Sheet look's square ring (corners ${last.ring.corners.join(' ')})`,
  );

  // The live State panel's and Reading layout's Page titles, focused by script after a key press (13-09's
  // note): each keeps CONTRACT section 4's focus room, its inline margin minus and its inline padding equal
  // to --app-pad-word, and draws a rounded ring.
  for (const live of ['panel-live', 'reading-live']) {
    await page.keyboard.press('Shift');
    const seen = await page.evaluate((id) => {
      const title = document.querySelector(`[data-live="${id}"] .sc-h1`);
      title.focus();
      const cs = getComputedStyle(title);
      const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-pad-word'));
      return {
        focused: document.activeElement === title,
        ring: window.__walk.ringOf(title),
        pad,
        margin: [parseFloat(cs.marginLeft), parseFloat(cs.marginRight)],
        padding: [parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)],
      };
    }, live);
    const room = seen.margin.every((m) => m === -seen.pad) && seen.padding.every((p) => p === seen.pad);
    if (!seen.focused || !rounded(seen.ring) || !room) {
      return fail('tab', `${live}'s title: focused ${seen.focused}, ring ${JSON.stringify(seen.ring)}, margin ${seen.margin}, padding ${seen.padding}, pad ${seen.pad}`);
    }
  }
  console.log('NOTE tab: the live State panel and Reading layout titles take focus by script with a rounded ring and their focus room');

  // The pressed look while the pointer is held down (the second row's finger steps, A12): Playwright cannot
  // hold a finger, so the mouse held down stands in for it; a pressed look that shows under it is the CSS
  // being there, and whether :active shows under a finger on the iPad is Mark's row.
  const held = async (selector) => {
    const target = page.locator(selector).first();
    await target.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const read = () =>
      target.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { background: cs.backgroundColor, underline: cs.textDecorationThickness, weight: cs.fontWeight };
      });
    const rest = await read();
    await target.hover();
    await page.mouse.down();
    await frames(page);
    const down = await read();
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await frames(page);
    return { rest, down };
  };
  const filled = await held('[data-live="btn-filled"]');
  const outline = await held('[data-live="btn-outline"]');
  const word = await held('[data-live="word-clear"]');
  const status = await held('[data-live="status-waiting"]');
  const pressedProblems = [];
  if (filled.down.background !== 'rgb(17, 99, 188)') pressedProblems.push(`Filled pressed is ${filled.down.background}, expected rgb(17, 99, 188)`);
  if (outline.down.background === outline.rest.background) pressedProblems.push(`Outline pressed keeps ${outline.rest.background}`);
  if (parseFloat(word.down.underline) !== 2) pressedProblems.push(`the Word's pressed underline is ${word.down.underline}, expected 2px (rest ${word.rest.underline})`);
  if (status.down.background === status.rest.background) pressedProblems.push(`the Bar status item pressed keeps ${status.rest.background}`);
  if (pressedProblems.length) return fail('tab', pressedProblems.join('; '));
  console.log(
    `NOTE pressed (mouse held, no finger): Filled ${filled.rest.background} -> ${filled.down.background}; Outline ${outline.rest.background} -> ${outline.down.background}; Word underline ${word.rest.underline} -> ${word.down.underline}; Bar status item ${status.rest.background} -> ${status.down.background}`,
  );
});

// --- choice ----------------------------------------------------------------------------------------
// Rows check-p13-components-tab-walk, steps 2 to 6: the route Mark takes from the title to the live choice,
// on one page that the clear step carries on from.
const BEFORE_SIGN_OUT = [
  'btn-filled', 'btn-filled-busy', 'btn-outline', 'btn-outline-busy', 'word-clear', 'link-standalone', 'link-inline',
  'link-inline-wrapped', 'link-back', 'status-waiting', 'status-attention', 'status-current', 'heading-mover', 'state-live', 'choice-live',
];
// Presses Tab until the active element matches the selector (at most `max` presses); returns the live ids
// it passed, the last included, and fails the step when it is not reached.
async function tabUntil(page, selector, max = 60) {
  const passed = [];
  for (let presses = 0; presses < max; presses += 1) {
    await page.keyboard.press('Tab');
    await frames(page);
    const seen = await page.evaluate((s) => {
      const el = document.activeElement;
      return { hit: !!el && el.matches(s), id: el?.closest('[data-live]')?.getAttribute('data-live') ?? null, ring: el ? window.__walk.ringOf(el) : null, sheet: !!el?.closest('[data-look="sheet"]'), out: !el || !el.closest('.cp-page') };
    }, selector);
    if (seen.out) throw new Error(`Tab left the page before reaching ${selector}`);
    passed.push({ id: seen.id, ring: seen.ring, sheet: seen.sheet });
    if (seen.hit) return passed;
  }
  throw new Error(`${selector} was not reached in ${max} Tab presses`);
}

let route = null;
await step('choice', async () => {
  route = await openComponents();
  const title = await active(route);
  if (title.tag !== 'h1') return fail('choice', `the page does not start with the title focused (${title.label})`);
  // Row 1 step 2: tap the title once, then Tab (the iPad keeps the keyboard in Safari's toolbar until the page is tapped).
  await route.locator('.cp-page > .sc-h1').tap();
  await frames(route);
  const tapped = await active(route);
  if (tapped.tag !== 'h1') return fail('choice', `after a tap on the title, focus is ${tapped.label}`);
  const stops = await tabUntil(route, '[data-live="choice-live"] button');
  const ids = stops.map((s) => s.id);
  if (JSON.stringify(ids) !== JSON.stringify(BEFORE_SIGN_OUT)) return fail('choice', `Tab from the title visited ${ids.join(', ')}; expected ${BEFORE_SIGN_OUT.join(', ')}`);
  const flat = stops.filter((s) => !rounded(s.ring));
  if (flat.length) return fail('choice', `${flat.map((s) => s.id).join(', ')} have no rounded ring`);
  await route.keyboard.press('Enter');
  await frames(route);
  let a = await active(route);
  if (a.tag !== 'h3' || !a.text.startsWith("Keep this device's copy?")) return fail('choice', `after Enter on Sign out, focus is ${a.label}, not the question`);
  if (!rounded(a.ring)) return fail('choice', `the question's ring is ${JSON.stringify(a.ring)}`);
  await tab(route);
  a = await active(route);
  if (a.text !== 'Cancel' || !rounded(a.ring)) return fail('choice', `Tab from the question reached "${a.text}" (ring ${JSON.stringify(a.ring)}), not a ringed Cancel`);
  await tab(route, 2);
  a = await active(route);
  if (a.text !== 'Remove copy and 3 unsent changes') return fail('choice', `two more Tabs reached "${a.text}", not the third Button`);
  await tab(route, 2, true);
  await route.keyboard.press('Enter');
  await frames(route);
  a = await active(route);
  const open = await route.evaluate(() => document.querySelectorAll('[data-live="choice-live"] h3').length);
  if (open !== 0 || a.text !== 'Sign out' || !rounded(a.ring)) return fail('choice', `after Enter on Cancel: ${open} questions open, focus ${a.label}, ring ${JSON.stringify(a.ring)}`);
  pass('choice', `Tab from the title visited ${ids.length} stops in page order (${ids.join(', ')}), each with a rounded ring; Enter on Sign out opened the choice with focus on its question; Tab reached Cancel and the other two Buttons; Enter on Cancel closed it and the rounded ring is back on Sign out`);
});

// --- clear -----------------------------------------------------------------------------------------
// Rows check-p13-components-tab-walk, steps 7 to 10, on the same page: Clear on the first row, on the last row
// and on every row, then the last stop on the page.
await step('clear', async () => {
  if (!route) return fail('clear', 'the choice step left no page to carry on from');
  const rows = () => route.evaluate(() => document.querySelectorAll('[data-live="entries-live"] li').length);
  const whatOf = () =>
    route.evaluate(() => {
      const el = document.activeElement;
      return { tag: el.tagName.toLowerCase(), text: el.textContent.trim(), what: el.closest('li')?.querySelector('.sc-entry__what')?.textContent.trim() ?? null, ring: window.__walk.ringOf(el) };
    });
  if ((await rows()) !== 5) return fail('clear', `expected five sample rows, found ${await rows()}`);
  const log = [];
  // Tab twice from Sign out: the first row's link, then its Clear. Enter: four rows, the ring on the next row's link.
  await tab(route, 2);
  let a = await whatOf();
  if (a.tag !== 'button' || a.text !== 'Clear' || a.what !== 'Batch 12 Nov, Pineapple') return fail('clear', `two Tabs from Sign out reached ${a.tag} "${a.text}" in "${a.what}", not the first row's Clear`);
  await route.keyboard.press('Enter');
  await frames(route);
  a = await whatOf();
  if ((await rows()) !== 4 || a.tag !== 'a' || a.what !== 'Pineapple, version 2' || !rounded(a.ring)) {
    return fail('clear', `Clear on the first row: ${await rows()} rows, focus on ${a.tag} in "${a.what}" (ring ${JSON.stringify(a.ring)}), expected 4 rows and the second row's ringed link`);
  }
  log.push('first row: 4 left, ringed link of the next row');
  // Tab until the last row's Clear; Enter: three rows, the ring on the link of the row above.
  const toLast = await tabUntil(route, '[data-live="entries-live"] li:last-child button', 12);
  await route.keyboard.press('Enter');
  await frames(route);
  a = await whatOf();
  if ((await rows()) !== 3 || a.tag !== 'a' || a.what !== 'Batch 2 Nov, Olive Oil Ice Cream, circulator' || !rounded(a.ring)) {
    return fail('clear', `Clear on the last row: ${await rows()} rows, focus on ${a.tag} in "${a.what}" (ring ${JSON.stringify(a.ring)}), expected 3 rows and the ringed link above`);
  }
  log.push(`last row (${toLast.length} Tabs): 3 left, ringed link of the row above`);
  // Tab then Enter again and again until no row is left: the ring ends on the section's block heading.
  for (let guard = 0; guard < 6 && (await rows()) > 0; guard += 1) {
    await tab(route);
    a = await whatOf();
    if (a.tag !== 'button' || a.text !== 'Clear') return fail('clear', `Tab from a row's link reached ${a.tag} "${a.text}", not that row's Clear`);
    await route.keyboard.press('Enter');
    await frames(route);
  }
  a = await whatOf();
  if ((await rows()) !== 0 || a.tag !== 'h3' || a.text !== 'Entry row' || !rounded(a.ring)) {
    return fail('clear', `after clearing every row: ${await rows()} rows, focus on ${a.tag} "${a.text}" (ring ${JSON.stringify(a.ring)}), expected the ringed block heading "Entry row"`);
  }
  log.push('every row cleared: the ringed "Entry row" heading');
  // Tab to the last stop on the page: the Sheet-look link, whose ring is square.
  let last = null;
  for (let presses = 0; presses < 40; presses += 1) {
    await tab(route);
    const seen = await route.evaluate(() => {
      const el = document.activeElement;
      if (!el || !el.closest('.cp-page')) return null;
      return { id: el.closest('[data-live]')?.getAttribute('data-live') ?? null, sheet: !!el.closest('[data-look="sheet"]'), ring: window.__walk.ringOf(el) };
    });
    if (!seen) break;
    last = seen;
  }
  if (!last || last.id !== 'link-sheet' || !last.sheet || !last.ring || last.ring.corners.some((c) => c !== 0)) {
    return fail('clear', `the last stop on the page is ${JSON.stringify(last)}, expected the Sheet-look link with a square ring`);
  }
  log.push('last stop "Back to the recipe list": square ring');
  pass('clear', log.join('; '));
});

// --- state -----------------------------------------------------------------------------------------
await step('state', async () => {
  page = await openComponents();
  await focusOn(page, '[data-live="state-live"] button');
  await page.keyboard.press('Enter');
  await frames(page);
  const seen = await page.evaluate(() => {
    const block = document.querySelector('[data-live="state-live"]');
    const el = document.activeElement;
    return {
      lead: el.closest('[data-live="state-live"]') ? el.textContent.trim() : `outside: ${window.__walk.label(el)}`,
      tag: el.tagName.toLowerCase(),
      ring: window.__walk.ringOf(el),
      result: block.querySelector('.sc-result')?.textContent.trim() ?? block.textContent,
    };
  });
  if (seen.tag !== 'h2' || seen.lead !== 'Offline') return fail('state', `after Send now, focus is ${seen.tag} "${seen.lead}", not the Lead "Offline"`);
  if (!rounded(seen.ring)) return fail('state', `the Lead's ring is ${JSON.stringify(seen.ring)}`);
  if (!seen.result.includes('No connection. Changes stay on this device.')) return fail('state', `the Result line reads "${seen.result}"`);
  pass('state', `Enter on Send now showed "${seen.result}" and put focus on the Lead "Offline" with a rounded ring`);
});

// --- notice ----------------------------------------------------------------------------------------
// Rows check-p13-components-taps, steps 5 to 7, with a touch tap: a tap just above and a tap just below a
// Word inside its 44px hit area clear the row; the notice appears at the window's foot and goes by itself.
await step('notice', async () => {
  page = await openComponents();
  const rows = () => page.evaluate(() => document.querySelectorAll('[data-live="entries-live"] li').length);
  const clearBox = async (n) => {
    const sel = `[data-live="entries-live"] li:nth-child(${n}) button`;
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
    await frames(page);
    return page.locator(sel).boundingBox();
  };
  let box = await clearBox(1);
  await page.touchscreen.tap(box.x + box.width / 2, box.y - 12);
  await frames(page);
  if ((await rows()) !== 4) return fail('notice', `a tap 12px above the first Clear left ${await rows()} rows, expected 4`);
  // The two taps are two single presses, made one step at a time on the iPad; back to back they fall inside the
  // Entry list's 500 ms double-press window (app/src/ui/library/EntryRow.jsx, quick 261130-l60), and the second would be held.
  await new Promise((r) => setTimeout(r, 600));
  box = await clearBox(1);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height + 12);
  await frames(page);
  if ((await rows()) !== 3) return fail('notice', `a tap 12px below the Clear of the first row left ${await rows()} rows, expected 3`);
  await page.evaluate(() => document.querySelector('[data-live="notice-live"]').scrollIntoView({ block: 'center' }));
  await frames(page);
  await page.locator('[data-live="notice-live"]').tap();
  await frames(page);
  const seen = await page.evaluate(() => {
    const note = document.querySelector('.page-status');
    const r = note?.getBoundingClientRect();
    return note ? { text: note.textContent.trim(), top: r.top, bottom: r.bottom, height: window.innerHeight, live: note.getAttribute('aria-live') } : null;
  });
  if (!seen || seen.text !== 'Batch saved.') return fail('notice', `the page notice reads "${seen?.text}", expected "Batch saved."`);
  if (seen.bottom > seen.height || seen.top < seen.height / 2) return fail('notice', `the notice is at ${seen.top} to ${seen.bottom} in a ${seen.height} window, not at the foot`);
  if (seen.live !== 'polite') return fail('notice', `the notice's aria-live is "${seen.live}"`);
  const gone = await page
    .waitForFunction(() => !document.querySelector('.page-status')?.textContent.trim(), null, { timeout: 8000 })
    .then(() => true, () => false);
  if (!gone) return fail('notice', 'the notice did not go by itself within eight seconds');
  pass('notice', `a tap 12px above and a tap 12px below the Clear of the first row each removed a row; a tap on "Show the notice" put "Batch saved." in the polite page notice at the window's foot (${Math.round(seen.top)} to ${Math.round(seen.bottom)} of ${seen.height}) and it went by itself`);
});

// --- announcer -------------------------------------------------------------------------------------
await step('announcer', async () => {
  page = await openComponents();
  await focusOn(page, '[data-live="announcer-live"]');
  await page.keyboard.press('Enter');
  await frames(page);
  const seen = await page.evaluate(() => {
    const region = document.querySelector('[data-live="announcer-live"]').closest('.cp-stage').querySelector('[role="status"]');
    return { text: region.textContent.trim(), live: region.getAttribute('aria-live') };
  });
  if (seen.text !== '3 changes waiting' || seen.live !== 'polite') return fail('announcer', `the polite region reads "${seen.text}" (${seen.live})`);
  pass('announcer', 'Enter on "Say a change" put "3 changes waiting" in the polite region');
});

await browser.close().catch(() => {});
await servers.close().catch(() => {});

if (failed > 0) {
  console.log(`WALK FAIL ${failed} of ${passed + failed} steps`);
  process.exit(1);
}
console.log(`WALK PASS ${passed} steps`);
