// 261214-dy6: the Tools list drops focus from 724 to 1099 wide (bug-tools-list-drops-focus;
// 16-UI-REVIEW.md finding 3; .planning/state-machines/2026-12-14-audit.md probe 37).
// Sketch 018 decision 45 (round-4-bar-list.html): "A tap outside: closed. Focus goes where the tap puts it.
// If it was in the list and the tap lands on nothing that takes focus, it goes to Tools, so it is never
// lost with the list." For Search the board says it "Goes to Search ... The Search page's own arrival focus,
// as today"; on the Search page there is no arrival, so focus stays with Tools, as it does for Import and Export.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node .planning/quick/261214-dy6-.../261214-dy6-tools-focus.mjs
// The scratch build (npm --prefix app run build -- --outDir <dir> --emptyOutDir) is served by this probe's own
// `vite preview` on a free 127.0.0.1 port, stopped when the probe ends. A PROBE_DIST that is app/dist is
// refused. WebKit runs first, then the installed Google Chrome, both at 1024 by 768, by mouse, by touch and
// by keys.
//
// Output: `READ <case> (<engine>/<input>) <json>`; for the outside blank and search here cases an
// `ORDER <case> (<engine>/<input>) <events>` line; then `PASS <case> (<engine>/<input>)` or
// `FAIL <case> (<engine>/<input>) <reason>`. The last line is `PROBE PASS <n> checks`, else
// `PROBE FAIL <m> lines`; exit 0 or 1 to match.
//
// No reading here is from a device: neither engine is the iPad's Safari. Focus is judged by
// document.activeElement, never by a visible ring (a script focus after a mouse press shows no ring).
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, chromium } from '../../../app/node_modules/playwright-core/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '../../../app');
const VITE = path.join(APP, 'node_modules/vite/bin/vite.js');
const VIEWPORT = { width: 1024, height: 768 };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let passes = 0;
let failures = 0;
const label = (name, engine, input) => `${name} (${engine}/${input})`;
const read = (name, engine, input, value) => console.log(`READ ${label(name, engine, input)} ${JSON.stringify(value)}`);
const order = (name, engine, input, events) => console.log(`ORDER ${label(name, engine, input)} ${events.join(' | ')}`);
const pass = (name, engine, input) => {
  passes += 1;
  console.log(`PASS ${label(name, engine, input)}`);
};
const fail = (name, engine, input, reason) => {
  failures += 1;
  console.log(`FAIL ${label(name, engine, input)} ${reason}`);
};

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(url) {
  const until = Date.now() + 15000;
  while (Date.now() < until) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error(`preview did not answer 200 at ${url} within 15 s`);
}

// Page-side helpers, installed as strings so they run in the page.
const FOCUS_FN = `(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'BODY';
  if (a.matches('.sc-barlist > button')) return 'Tools';
  return a.tagName + ' ' + (a.className || '') + ' ' + (a.textContent || '').trim().slice(0, 20);
})()`;

const focusOf = (page) => page.evaluate(FOCUS_FN);
const state = (page) =>
  page.evaluate(
    (fnSource) => ({
      path: location.pathname,
      list: !!document.querySelector('.sc-barlist__list'),
      focus: eval(fnSource),
    }),
    FOCUS_FN,
  );

async function installRecorder(page) {
  await page.evaluate(() => {
    window.__ev = [];
    const describe = (node) => {
      if (!node || node === document) return String(node === document ? 'document' : node);
      if (node === document.body) return 'BODY';
      if (node.matches?.('.sc-barlist > button')) return 'Tools';
      const cls = typeof node.className === 'string' ? node.className.split(' ')[0] : '';
      return (node.tagName || '?') + (cls ? '.' + cls : '');
    };
    for (const type of [
      'pointerdown',
      'pointerup',
      'pointercancel',
      'touchstart',
      'touchend',
      'mousedown',
      'mouseup',
      'click',
      'focusin',
      'focusout',
    ]) {
      document.addEventListener(
        type,
        (event) => {
          const a = document.activeElement;
          const active = !a || a === document.body ? 'BODY' : describe(a);
          let line = type + '@' + describe(event.target) + '(active=' + active + ')';
          if (type === 'focusout') line = type + '@' + describe(event.target) + '->' + describe(event.relatedTarget) + '(active=' + active + ')';
          window.__ev.push(line);
        },
        true,
      );
    }
  });
}
const clearEvents = (page) => page.evaluate(() => (window.__ev = []));
const events = (page) => page.evaluate(() => window.__ev);

async function newCase(browser, input) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    hasTouch: input === 'touch',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  return { context, page };
}

async function toolsLoaded(page, base, route) {
  await page.goto(base + route);
  try {
    await page.waitForSelector('.sc-barlist', { timeout: 8000 });
  } catch {
    return false;
  }
  // The seeded pages fill in after the first paint; a point read before that can move under the press.
  await sleep(600);
  await installRecorder(page);
  return true;
}

// A press on a locator by mouse or by touch.
const pressLocator = (locator, input) => (input === 'touch' ? locator.tap() : locator.click());
const pressPoint = (page, input, x, y) => (input === 'touch' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

// The first point in main, outside the Tools piece, with nothing focusable in its ancestry or close beside it.
function blankPoint(page) {
  return page.evaluate(() => {
    const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
    const main = document.querySelector('main');
    for (let y = 740; y >= 300; y -= 20) {
      for (let x = 300; x <= 980; x += 40) {
        const el = document.elementFromPoint(x, y);
        if (!el || !main || !main.contains(el)) continue;
        if (el.closest('.sc-barlist')) continue;
        if (el.closest(FOCUSABLE)) continue;
        // Chrome's touch adjustment snaps a tap to a link or button near it, so keep 28 px clear of any.
        let near = false;
        for (const [dx, dy] of [[28, 0], [-28, 0], [0, 28], [0, -28], [20, 20], [-20, 20], [20, -20], [-20, -20]]) {
          const other = document.elementFromPoint(x + dx, y + dy);
          if (other && other.closest(FOCUSABLE)) near = true;
        }
        if (near) continue;
        return { x, y };
      }
    }
    return null;
  });
}

const toolsButton = (page) => page.locator('.sc-barlist > button');
const searchRow = (page) => page.locator('.sc-baritem', { hasText: 'Search' });

async function openByPress(page, input) {
  await pressLocator(toolsButton(page), input);
  await sleep(150);
}

async function run(engineName, launch) {
  const browser = await launch();
  try {
    await runEngine(engineName, browser);
  } finally {
    await browser.close();
  }
}

let BASE = '';

async function runEngine(engine, browser) {
  for (const input of ['mouse', 'touch']) {
    // outside blank, on /search and on /
    for (const route of ['/search', '/']) {
      const name = `outside blank ${route}`;
      const { context, page } = await newCase(browser, input);
      try {
        if (!(await toolsLoaded(page, BASE, route))) {
          fail(name, engine, input, 'no Tools');
          continue;
        }
        await openByPress(page, input);
        const afterOpen = await state(page);
        const point = await blankPoint(page);
        if (!point) {
          fail(name, engine, input, 'no blank point');
          continue;
        }
        await clearEvents(page);
        await pressPoint(page, input, point.x, point.y);
        await sleep(300);
        const after = await state(page);
        read(name, engine, input, { afterOpen, point, after });
        order(name, engine, input, await events(page));
        if (!afterOpen.list) fail(name, engine, input, 'the list did not open');
        else if (after.list) fail(name, engine, input, 'the list is still open');
        else if (after.focus !== 'Tools') fail(name, engine, input, `focus is ${after.focus}, not Tools`);
        else pass(name, engine, input);
      } finally {
        await context.close();
      }
    }

    // search here: on /search, choose Search
    {
      const name = 'search here';
      const { context, page } = await newCase(browser, input);
      try {
        if (!(await toolsLoaded(page, BASE, '/search'))) fail(name, engine, input, 'no Tools');
        else {
          await openByPress(page, input);
          await clearEvents(page);
          await pressLocator(searchRow(page), input);
          await sleep(300);
          const after = await state(page);
          read(name, engine, input, after);
          order(name, engine, input, await events(page));
          if (after.path !== '/search') fail(name, engine, input, `path is ${after.path}`);
          else if (after.list) fail(name, engine, input, 'the list is still open');
          else if (after.focus !== 'Tools') fail(name, engine, input, `focus is ${after.focus}, not Tools`);
          else pass(name, engine, input);
        }
      } finally {
        await context.close();
      }
    }

    // search elsewhere: from /, choose Search
    {
      const name = 'search elsewhere';
      const { context, page } = await newCase(browser, input);
      try {
        if (!(await toolsLoaded(page, BASE, '/'))) fail(name, engine, input, 'no Tools');
        else {
          await openByPress(page, input);
          await pressLocator(searchRow(page), input);
          await sleep(300);
          const after = await state(page);
          read(name, engine, input, after);
          if (after.path !== '/search') fail(name, engine, input, `path is ${after.path}`);
          else if (after.list) fail(name, engine, input, 'the list is still open');
          else if (after.focus === 'Tools') fail(name, engine, input, 'focus is on Tools');
          else pass(name, engine, input);
        }
      } finally {
        await context.close();
      }
    }

    // other control: on /search, press the Sheet code field
    {
      const name = 'other control';
      const { context, page } = await newCase(browser, input);
      try {
        if (!(await toolsLoaded(page, BASE, '/search'))) fail(name, engine, input, 'no Tools');
        else {
          await openByPress(page, input);
          await pressLocator(page.locator('main textarea').first(), input);
          await sleep(300);
          const after = await state(page);
          read(name, engine, input, after);
          if (after.list) fail(name, engine, input, 'the list is still open');
          else if (!after.focus.startsWith('TEXTAREA')) fail(name, engine, input, `focus is ${after.focus}, not the TEXTAREA`);
          else pass(name, engine, input);
        }
      } finally {
        await context.close();
      }
    }

    // route link: on /, press the first recipe link in main
    {
      const name = 'route link';
      const { context, page } = await newCase(browser, input);
      try {
        if (!(await toolsLoaded(page, BASE, '/'))) fail(name, engine, input, 'no Tools');
        else {
          await openByPress(page, input);
          await pressLocator(page.locator('main a[href^="/notebook/"]').first(), input);
          await sleep(600);
          const after = await state(page);
          read(name, engine, input, after);
          if (!after.path.startsWith('/notebook/')) fail(name, engine, input, `path is ${after.path}`);
          else if (after.list) fail(name, engine, input, 'the list is still open');
          else if (after.focus === 'Tools') fail(name, engine, input, 'focus is on Tools');
          else pass(name, engine, input);
        }
      } finally {
        await context.close();
      }
    }

    if (input !== 'mouse') continue;

    // search here keys
    {
      const name = 'search here keys';
      const { context, page } = await newCase(browser, 'mouse');
      try {
        if (!(await toolsLoaded(page, BASE, '/search'))) fail(name, engine, 'keys', 'no Tools');
        else {
          await toolsButton(page).focus();
          await page.keyboard.press('Enter');
          await sleep(150);
          await page.keyboard.press('Tab');
          await sleep(100);
          const onTab = await focusOf(page);
          await page.keyboard.press('Enter');
          await sleep(300);
          const after = await state(page);
          read(name, engine, 'keys', { afterTab: onTab, after });
          if (!onTab.startsWith('A') || !onTab.includes('Search')) fail(name, engine, 'keys', `Tab reached ${onTab}, not the Search row`);
          else if (after.path !== '/search') fail(name, engine, 'keys', `path is ${after.path}`);
          else if (after.list) fail(name, engine, 'keys', 'the list is still open');
          else if (after.focus !== 'Tools') fail(name, engine, 'keys', `focus is ${after.focus}, not Tools`);
          else pass(name, engine, 'keys');
        }
      } finally {
        await context.close();
      }
    }

    // escape
    {
      const name = 'escape';
      const { context, page } = await newCase(browser, 'mouse');
      try {
        if (!(await toolsLoaded(page, BASE, '/'))) fail(name, engine, 'keys', 'no Tools');
        else {
          await toolsButton(page).click();
          await sleep(150);
          await page.keyboard.press('Escape');
          await sleep(300);
          const after = await state(page);
          read(name, engine, 'keys', after);
          if (after.list) fail(name, engine, 'keys', 'the list is still open');
          else if (after.focus !== 'Tools') fail(name, engine, 'keys', `focus is ${after.focus}, not Tools`);
          else pass(name, engine, 'keys');
        }
      } finally {
        await context.close();
      }
    }
  }
}

async function main() {
  const dist = process.env.PROBE_DIST ? path.resolve(process.env.PROBE_DIST) : '';
  if (!dist) {
    console.error('PROBE_DIST is not set');
    process.exit(1);
  }
  if (dist === path.join(APP, 'dist')) {
    console.error('PROBE_DIST is app/dist: refused. Build into a scratch folder.');
    process.exit(1);
  }
  const port = await freePort();
  const child = spawn(
    process.execPath,
    [VITE, 'preview', '--outDir', dist, '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: APP, stdio: 'ignore' },
  );
  BASE = `http://127.0.0.1:${port}`;
  try {
    await waitFor(BASE + '/');
    await run('webkit', () => webkit.launch());
    await run('chrome', () => chromium.launch({ channel: 'chrome' }));
  } finally {
    child.kill();
  }
  if (failures === 0) {
    console.log(`PROBE PASS ${passes} checks`);
    process.exit(0);
  }
  console.log(`PROBE FAIL ${failures} lines`);
  process.exit(1);
}

main().catch((error) => {
  console.log(`FAIL probe crashed ${error?.stack ?? error}`);
  console.log('PROBE FAIL 1 lines');
  process.exit(1);
});
