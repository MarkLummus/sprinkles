// 14-06: the local steps of the iPad row check-p14-ipad-sign-in (steps 3 to 6), walked in Playwright
// WebKit on a scratch build at 1366 by 1024 with touch. Steps 1 and 2 (the sign-in) exist only on the
// hosted address. A scratch static server stands in for the Worker: its SPA fallback is not the
// Worker's routing, which plan 14-03's walk proved against workerd. Playwright WebKit is not the iPad:
// every result here is device-unverified. The number of Tab presses printed here is the number written
// in the iPad row.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node .planning/phases/14-the-hosted-address-behind-the-login/14-ipad-walk.mjs
//
// Output: one PASS or FAIL line per step; the last line is WALK PASS <n> steps or WALK FAIL <m> lines,
// with exit 0 or 1 to match. The build is read from PROBE_DIST and never written; no Vite server is
// started; every request to another origin is aborted.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

const APP_CORE = path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const NPX_CACHE_CORE = '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? (existsSync(APP_CORE) ? APP_CORE : NPX_CACHE_CORE);
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL playwright-core not found at ${PLAYWRIGHT_CORE}`);
  console.log('WALK FAIL 1 lines');
  process.exit(1);
}

if (!process.env.PROBE_DIST) {
  console.log('FAIL PROBE_DIST is not set: point it at a scratch build, never app/dist');
  console.log('WALK FAIL 1 lines');
  process.exit(1);
}
// macOS's $TMPDIR ends in a slash; 08-walk-server.mjs answers every request 404 when its root holds a
// doubled slash, so the path is normalised once and only DIST is used from here on.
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
  console.log('FAIL PROBE_DIST resolves to app/dist: build to a scratch --outDir (Mark deploys app/dist by hand)');
  console.log('WALK FAIL 1 lines');
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.log(`FAIL index.html missing in PROBE_DIST ${DIST}`);
  console.log('WALK FAIL 1 lines');
  process.exit(1);
}

const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

const MAX_TABS = 6;
let failCount = 0;
let passCount = 0;
const pass = (line) => {
  passCount += 1;
  console.log(`PASS ${line}`);
};
const fail = (line) => {
  failCount += 1;
  console.log(`FAIL ${line}`);
};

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
const page = await context.newPage();

const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
// The app has opened its store and rendered: no boot line, and the given selector present.
const ready = async (selector) => {
  await page.waitForFunction(
    (sel) => !document.querySelector('p.app-boot') && document.querySelector(sel),
    selector,
    { timeout: 15000 },
  );
  await frames();
};
const homeReady = () => ready('li.home__row');

async function walk() {
  // Step 3: tap the last row's standing words, then Tab to the policy link.
  await page.goto(`${servers.appUrl}/`, { waitUntil: 'load' });
  await homeReady();
  const standing = page.locator('li.home__row').last().locator('.home__standing');
  const standingWords = ((await standing.textContent()) ?? '').trim();
  await standing.tap();
  await frames();
  let presses = 0;
  let onLink = false;
  const stops = [];
  while (presses < MAX_TABS && !onLink) {
    await page.keyboard.press('Tab');
    presses += 1;
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      const a = document.querySelector('p.home__foot a');
      return { onLink: Boolean(a) && el === a, text: (el?.textContent ?? '').trim().slice(0, 40) };
    });
    onLink = stop.onLink;
    stops.push(`"${stop.text}"`);
  }
  if (onLink) {
    pass(`tap the last row's standing "${standingWords}", then ${presses} Tab presses reach "Privacy and network policy" (TABS=${presses}; stops ${stops.join(', ')})`);
  }
  else {
    const where = await page.evaluate(() => {
      const el = document.activeElement;
      return el ? `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').trim().slice(0, 40)}"` : 'none';
    });
    fail(`after ${MAX_TABS} Tab presses from the last row's standing, focus is on ${where}, not p.home__foot a`);
  }

  // Step 4: Return opens the policy with its title focused.
  await page.keyboard.press('Enter');
  try {
    await page.waitForFunction(() => location.pathname === '/privacy', null, { timeout: 15000 });
    await ready('.sc-read .sc-h1');
  } catch {
    /* reported below */
  }
  const opened = await page.evaluate(() => {
    const h1 = document.querySelector('.sc-read .sc-h1');
    return location.pathname === '/privacy' && Boolean(h1) && document.activeElement === h1;
  });
  if (opened) pass('Return opens /privacy with the title focused');
  else fail(`Return did not open /privacy with .sc-read .sc-h1 focused (path ${await page.evaluate(() => location.pathname)})`);

  // Step 5: reload, and the policy comes back.
  await page.reload({ waitUntil: 'load' });
  let policyBack = null;
  try {
    await ready('.sc-read .sc-h1');
    policyBack = await page.evaluate(() => ({
      path: location.pathname,
      title: (document.querySelector('.sc-read .sc-h1')?.textContent ?? '').trim(),
    }));
  } catch {
    /* reported below */
  }
  if (policyBack && policyBack.path === '/privacy' && policyBack.title === 'Privacy and network policy') {
    pass('reload on /privacy brings back "Privacy and network policy"');
  } else fail(`reload on /privacy gave ${JSON.stringify(policyBack)}`);

  // Step 6: Home, open a recipe, reload, and the same page comes back.
  await page.goto(`${servers.appUrl}/`, { waitUntil: 'load' });
  await homeReady();
  await page.locator('li.home__row .home__name a').first().click();
  let recipePath = null;
  try {
    await page.waitForFunction(() => location.pathname !== '/', null, { timeout: 15000 });
    recipePath = await page.evaluate(() => location.pathname);
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(
      () => !document.querySelector('p.app-boot') && (document.querySelector('#root')?.children.length ?? 0) > 0,
      null,
      { timeout: 15000 },
    );
    await frames();
  } catch {
    /* reported below */
  }
  const after = await page.evaluate(() => ({
    path: location.pathname,
    home: Boolean(document.querySelector('.home__title')),
    heading: (document.querySelector('h1')?.textContent ?? '').trim().slice(0, 40),
  }));
  if (recipePath && after.path === recipePath && !after.home) {
    pass(`reload on ${recipePath} keeps the recipe page (h1 "${after.heading}")`);
  } else fail(`reload after opening a recipe: before ${recipePath}, after ${JSON.stringify(after)}`);
}

try {
  await walk();
} catch (error) {
  fail(`walk stopped: ${error?.message?.split('\n')[0] ?? error}`);
} finally {
  await browser.close().catch(() => {});
  await servers.close().catch(() => {});
}

if (failCount === 0) {
  console.log(`WALK PASS ${passCount} steps`);
  process.exit(0);
}
console.log(`WALK FAIL ${failCount} lines`);
process.exit(1);
