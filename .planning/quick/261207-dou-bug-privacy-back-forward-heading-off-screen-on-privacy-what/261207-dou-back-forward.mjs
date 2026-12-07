// 261207-dou: Back then Forward at /privacy#what-stays (bug-privacy-back-forward-heading-off-screen).
// Sketch 018 decision 43: arriving at /privacy#what-stays scrolls to the "What stays on this device" heading
// and focuses it; Forward is an arrival. The browser restores the entry's old scroll position after the page's
// effect has scrolled, so without the fix the focused heading ends off screen.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> WRANGLER=<path to wrangler> node <this file>
// The scratch build is served by `wrangler dev` (through 15-offline-walk.mjs's startServer) on an ephemeral
// 127.0.0.1 port, once per engine run: Playwright WebKit, then desktop Chrome (the installed Google Chrome),
// both at 1366 by 1024. Never point PROBE_DIST at app/dist.
//
// Output: `READ <case> (<engine>) <json>`, then `PASS <case> (<engine>)` or `FAIL <case> (<engine>) <reason>`.
// The last line is `PROBE PASS <n> checks`, else `PROBE FAIL <m> lines`; exit 0 or 1 to match.
// No reading here is from a device: neither engine is the iPad's Safari.
import { startServer, freePort, sleep } from '../../phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { webkit, chromium } from '../../../app/node_modules/playwright-core/index.mjs';

const IPAD_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15';
const VIEWPORT = { width: 1366, height: 1024 };

let passes = 0;
let failures = 0;
const read = (name, engine, value) => console.log(`READ ${name} (${engine}) ${JSON.stringify(value)}`);
const pass = (name, engine) => {
  passes += 1;
  console.log(`PASS ${name} (${engine})`);
};
const fail = (name, engine, reason) => {
  failures += 1;
  console.log(`FAIL ${name} (${engine}) ${reason}`);
};

const where = (page) =>
  page.evaluate(() => {
    const heading = document.getElementById('what-stays');
    const active = document.activeElement;
    const bar = document.querySelector('.shell__head');
    return {
      path: location.pathname + location.hash,
      mode: history.scrollRestoration,
      focus: heading && active === heading ? 'heading' : (active?.tagName ?? null),
      headingTop: heading ? Math.round(heading.getBoundingClientRect().top) : null,
      bar: bar ? Math.round(bar.getBoundingClientRect().bottom) : null,
      scrollY: Math.round(scrollY),
    };
  });

// A router push, as Bishop's privacy2.mjs: pushState, then a popstate the router listens to.
const go = (page, to) =>
  page.evaluate((to) => {
    history.pushState({ idx: history.length }, '', to);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, to);
const toBottom = (page) =>
  page.evaluate(() => {
    scrollTo(0, document.body.scrollHeight);
    document.activeElement?.blur();
  });

// The decision 43 check: the heading holds focus and its top is the bar's bottom, within 1px.
function checkArrival(name, engine, w) {
  read(name, engine, w);
  if (w.focus !== 'heading') return fail(name, engine, `focus is on ${w.focus}, not the heading`);
  if (w.headingTop === null || w.bar === null || Math.abs(w.headingTop - w.bar) > 1)
    return fail(name, engine, `heading top ${w.headingTop}, bar bottom ${w.bar}`);
  return pass(name, engine);
}

async function newPage(browser, options = {}) {
  const context = await browser.newContext({ viewport: VIEWPORT, ...options });
  const page = await context.newPage();
  return { context, page };
}
async function openHome(page, base) {
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForSelector('.home__foot');
}

const CASES = [
  // "/" then a router push to /privacy#what-stays, scroll to the bottom, Back, Forward.
  async function backForwardPush({ browser, base, engine }) {
    const name = 'back-forward push';
    const { context, page } = await newPage(browser);
    await openHome(page, base);
    await go(page, '/privacy#what-stays');
    await sleep(600);
    await toBottom(page);
    await sleep(200);
    await page.goBack();
    await sleep(600);
    await page.goForward();
    await sleep(900);
    checkArrival(name, engine, await where(page));
    await context.close();
  },

  // The iPad Safari tab's path: Home's "Add Sprinkles to Home Screen" link, then Back and Forward.
  async function backForwardAdviceLink({ browser, base, engine }) {
    const name = 'back-forward advice link';
    const { context, page } = await newPage(browser, { userAgent: IPAD_UA, hasTouch: true });
    // Chrome reports Google's vendor, and Home draws the advice link only for Apple's.
    await context.addInitScript(() => {
      if (navigator.maxTouchPoints < 2) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 });
      if (navigator.vendor !== 'Apple Computer, Inc.')
        Object.defineProperty(Navigator.prototype, 'vendor', { get: () => 'Apple Computer, Inc.' });
    });
    await openHome(page, base);
    const link = page.getByRole('link', { name: 'Add Sprinkles to Home Screen' });
    if ((await link.count()) === 0) {
      fail(name, engine, 'link missing');
      await context.close();
      return;
    }
    await link.click();
    await sleep(600);
    await toBottom(page);
    await sleep(200);
    await page.goBack();
    await sleep(600);
    await page.goForward();
    await sleep(900);
    checkArrival(name, engine, await where(page));
    await context.close();
  },

  // The hash is added while /privacy is open (the same page instance), then Back to /privacy and Forward.
  async function backForwardHashChange({ browser, base, engine }) {
    const name = 'back-forward hash change';
    const { context, page } = await newPage(browser);
    await openHome(page, base);
    await go(page, '/privacy');
    await sleep(600);
    await go(page, '/privacy#what-stays');
    await sleep(600);
    await toBottom(page);
    await sleep(200);
    await page.goBack();
    await sleep(600);
    await page.goForward();
    await sleep(900);
    checkArrival(name, engine, await where(page));
    await context.close();
  },

  // First load (decision 43): a reload at /privacy#what-stays scrolled to the bottom.
  async function reload({ browser, base, engine }) {
    const name = 'reload';
    const { context, page } = await newPage(browser);
    await openHome(page, base);
    await go(page, '/privacy#what-stays');
    await sleep(600);
    await toBottom(page);
    await sleep(200);
    await page.reload();
    await page.waitForSelector('#what-stays');
    await sleep(600);
    checkArrival(name, engine, await where(page));
    await context.close();
  },

  // Back keeps restoring scroll elsewhere: scrolled to 700, out to /privacy#what-stays, Back lands at 700.
  // Not /ingredients: its list loads after the restore, so it lands at 0 even on the unchanged build.
  ...['/components', '/privacy'].map((route) => async function restore({ browser, base, engine }) {
    const name = `restore ${route}`;
    const { context, page } = await newPage(browser);
    await openHome(page, base);
    await go(page, route);
    await sleep(900);
    await page.evaluate(() => scrollTo(0, 700));
    await sleep(300);
    await go(page, '/privacy#what-stays');
    await sleep(600);
    await page.goBack();
    await sleep(900);
    const w = await where(page);
    read(name, engine, w);
    if (w.path !== route) fail(name, engine, `path is ${w.path}`);
    else if (Math.abs(w.scrollY - 700) > 1) fail(name, engine, `scrollY is ${w.scrollY}, not 700`);
    else if (w.mode !== 'auto') fail(name, engine, `mode is ${w.mode}, not auto`);
    else pass(name, engine);
    await context.close();
  }),

  // A push from the marked entry copies 'manual' onto the next entry; the cleanup must have written 'auto'.
  async function modeAfterHomeLink({ browser, base, engine }) {
    const name = 'mode after Home link';
    const { context, page } = await newPage(browser);
    await openHome(page, base);
    await go(page, '/privacy#what-stays');
    await sleep(600);
    await page.getByRole('link', { name: 'Home' }).first().click();
    await sleep(500);
    const w = await where(page);
    read(name, engine, w);
    if (w.path !== '/') fail(name, engine, `path is ${w.path}`);
    else if (w.mode !== 'auto') fail(name, engine, `mode is ${w.mode}, not auto`);
    else pass(name, engine);
    await context.close();
  },
];

const dist = process.env.PROBE_DIST;
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const server = await startServer('dou', dist, port);
try {
  for (const [engine, launcher, options] of [
    ['webkit', webkit, {}],
    ['chrome', chromium, { channel: 'chrome' }],
  ]) {
    let browser;
    try {
      browser = await launcher.launch(options);
      for (const run of CASES) {
        try {
          await run({ browser, base, engine });
        } catch (error) {
          fail('threw', engine, `${run.name}: ${error.message}`);
        }
      }
    } catch (error) {
      fail('threw', engine, error.message);
    } finally {
      await browser?.close().catch(() => {});
    }
  }
} finally {
  await server.stop().catch(() => {});
}

if (failures === 0) console.log(`PROBE PASS ${passes} checks`);
else console.log(`PROBE FAIL ${failures} lines`);
process.exitCode = failures === 0 ? 0 : 1;
