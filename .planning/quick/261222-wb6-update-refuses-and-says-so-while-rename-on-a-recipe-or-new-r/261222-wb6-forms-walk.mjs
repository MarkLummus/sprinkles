// quick 261222-wb6 (bug-update-discards-rename-and-new-recipe-text): Rename and New recipe across a press of
// Update, in Playwright WebKit at 1366 by 1024, with a new build really waiting. The scratch site, build B and
// the page helpers are the phase 15 offline walk's, which runs nothing on import.
//
// Playwright WebKit is not the iPad: these results are device-unverified.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> WRANGLER=<app/node_modules/.bin/wrangler> node <this file>
//
// Output lines: PASS ...; FAIL ...; the last line is WALK PASS <n> checks, else WALK FAIL <m> lines.
import { webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import {
  DIST,
  startServer,
  freePort,
  makeBuildB,
  openControlled,
  nudge,
  waitForUpdate,
  onBuildB,
  check,
  fail,
  tally,
} from '../../phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';

const RECIPE_PATH = '/notebook/pineapple/pineapple-v1';
const NEW_NAME = 'Pineapple, roasted';
const UPDATE = '.shell__tools > button.sc-barbtn';
const NAME = 'textarea[aria-label="Recipe name"]';
const DESCRIPTION = 'textarea[aria-label="Recipe description"]';
const ENTRY = 'textarea[aria-label="Name"]';

const mark = (page) =>
  page.evaluate(() => {
    window.__walkOld = true;
  });

const notices = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.page-status')].map((el) => el.textContent.trim()).filter(Boolean));

const pressUpdate = (page) => page.click(UPDATE);

const heading = (page) => page.evaluate(() => document.querySelector('.notebook-recipe__name')?.textContent ?? null);

async function intoB(page) {
  await page.waitForFunction(() => !window.__walkOld && document.querySelector('meta[name="sprinkles-walk-build"]')?.content === 'B', null, { timeout: 20000 });
  await page.waitForSelector('.shell', { timeout: 20000 });
}

// The four things a refused press leaves behind.
async function refusal(part, page, selector, typed, sentence, press) {
  // A notice from an earlier press must be gone, so the one read below is this press's.
  await page.waitForFunction(() => [...document.querySelectorAll('.page-status')].every((el) => !el.textContent.trim()));
  await mark(page);
  await press(page);
  // A page that reloads under this call loses the value, and the focus check below then fails.
  await page
    .evaluate(() => {
      window.__walkActive = document.activeElement;
    })
    .catch(() => {});
  await page.waitForTimeout(1500);
  await page.waitForSelector('.shell', { timeout: 20000 });
  const got = await page.evaluate(
    ([field, button]) => ({
      marker: window.__walkOld === true,
      value: document.querySelector(field)?.value ?? null,
      button: document.querySelector(button)?.textContent.trim() ?? null,
      busy: document.querySelector(button)?.hasAttribute('aria-busy') ?? null,
      focusHeld: window.__walkActive !== undefined && document.activeElement === window.__walkActive,
    }),
    [selector, UPDATE],
  );
  const said = await notices(page);
  check(got.marker && got.value === typed, `${part}: the page and the typed text stay`, `marker ${got.marker}, field ${JSON.stringify(got.value)}`);
  check(said.length === 1 && said[0] === sentence, `${part}: the notice says why`, `got ${JSON.stringify(said)}`);
  check(got.button === 'Update' && got.busy === false, `${part}: Update is back at rest`, `got ${JSON.stringify(got.button)}, busy ${got.busy}`);
  check(got.focusHeld, `${part}: no code moved focus`);
}

async function part(name, run) {
  try {
    await run();
  } catch (error) {
    fail(`${name}: ${String(error.message).split('\n')[0]}`);
  }
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
let server = null;
let browser = null;
try {
  server = await startServer('wb6-a', DIST, port);
  browser = await webkit.launch();

  const open = async (path) => {
    const one = await openControlled(browser, base);
    one.context.setDefaultTimeout(8000);
    await one.page.goto(base + path, { waitUntil: 'load' });
    await one.page.waitForSelector('.shell');
    return one;
  };
  const openRename = async (page) => {
    await page.click('button:text-is("Rename")');
  };

  const first = await open(RECIPE_PATH);
  const second = await open('/notebook');
  const third = await open(RECIPE_PATH);
  const otherTab = await first.context.newPage();
  await otherTab.goto(`${base}/`, { waitUntil: 'load' });
  await otherTab.waitForSelector('.shell');
  await otherTab.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });

  await openRename(first.page);
  await first.page.fill(NAME, NEW_NAME);
  await openRename(third.page);
  const changedDescription = 'Walk description.';
  await third.page.fill(DESCRIPTION, changedDescription);
  const savedName = await third.page.inputValue(NAME);
  await second.page.click('button:text-is("New recipe")');
  await second.page.fill(ENTRY, 'Pistachio');

  await server.stop();
  server = null;
  server = await startServer('wb6-b', makeBuildB('wb6'), port);

  // Each context finds build B through the visibility check.
  for (const page of [first.page, second.page, third.page]) {
    await part('a waiting build is offered', async () => {
      await nudge(page);
      await waitForUpdate(page);
    });
  }

  const renameLine = `Save or cancel your changes to ${savedName} before updating.`;

  await part('Rename, mouse', () => refusal('Rename, mouse', first.page, NAME, NEW_NAME, renameLine, pressUpdate));

  await part('Rename, keyboard', async () => {
    // The second tab takes the build over; the first keeps its page and its offer.
    await mark(first.page);
    await mark(otherTab);
    await waitForUpdate(otherTab);
    await pressUpdate(otherTab);
    await intoB(otherTab);
    await first.page.waitForTimeout(1500);
    check(await first.page.evaluate(() => window.__walkOld === true), 'Rename, keyboard: the other tab\'s Update does not reload this one');
    await refusal('Rename, keyboard', first.page, NAME, NEW_NAME, renameLine, async (page) => {
      await page.focus(UPDATE);
      await page.keyboard.press('Enter');
    });
  });

  await part('Rename, saved', async () => {
    await first.page.click('.notebook-recipe__form-actions button:text-is("Save")');
    await first.page.waitForSelector(`.notebook-recipe__name:text-is("${NEW_NAME}")`);
    await mark(first.page);
    await pressUpdate(first.page);
    await intoB(first.page);
    await first.page.waitForSelector('.notebook-recipe__name');
    check((await onBuildB(first.page)) && (await heading(first.page)) === NEW_NAME, 'Rename, saved: build B opens with the new name', `heading ${JSON.stringify(await heading(first.page))}`);
  });

  await part('New recipe, mouse', () =>
    refusal('New recipe, mouse', second.page, ENTRY, 'Pistachio', 'Start or cancel the new recipe before updating.', pressUpdate),
  );

  await part('New recipe, started', async () => {
    await second.page.click('.nb__new-actions button:text-is("Start")');
    await second.page.waitForSelector(NAME);
    await mark(second.page);
    await pressUpdate(second.page);
    await intoB(second.page);
    await second.page.waitForSelector(NAME);
    await second.page.waitForSelector('text=Draft kept. Cancel discards it.');
    const at = await second.page.evaluate(() => location.pathname);
    const value = await second.page.inputValue(NAME);
    check((await onBuildB(second.page)) && at === '/notebook/new' && value === 'Pistachio', 'New recipe, started: build B opens on the kept draft', `at ${at}, name ${JSON.stringify(value)}`);
  });

  await part('This device', async () => {
    const page = third.page;
    await mark(page);
    // This build has no link to This device: go there inside the app.
    await page.evaluate(() => {
      history.pushState(null, '', '/this-device');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForSelector(DESCRIPTION, { state: 'detached' });
    check(await page.evaluate(() => window.__walkOld === true && location.pathname === '/this-device'), 'This device: the form is left with no reload');
    await pressUpdate(page);
    await intoB(page);
    check(await onBuildB(page), 'This device: Update in the bar reloads into build B');
  });
} catch (error) {
  fail(`walk threw: ${String(error.message).split('\n')[0]}`);
} finally {
  await browser?.close().catch(() => {});
  if (server) await server.stop().catch((error) => fail(error.message));
}

const { passes, failures } = tally();
console.log(failures === 0 ? `WALK PASS ${passes} checks` : `WALK FAIL ${failures} lines`);
process.exit(failures === 0 ? 0 : 1);
