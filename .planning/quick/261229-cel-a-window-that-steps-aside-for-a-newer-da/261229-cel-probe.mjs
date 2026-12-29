// Two real windows, the old build and one with a higher DB_VERSION: no typed text may be lost and no second draft
// left, and with nothing typed the newer window opens at once. WebKit and Chrome; device-unverified.

// Not on the release list: it needs a second build, and Vitest holds the rules on every run. A release that raises
// DB_VERSION runs it against the live build and against its own.

// PROBE_DIST=/abs/build [PROBE_NEWER=/abs/newer-build] node <this file>, from the repo root; plain builds.
// Without PROBE_NEWER one is made from a copy of app/. Ends "PROBE PASS n checks" or "PROBE FAIL m lines".

// PROBE_BEFORE=/abs/build, an earlier build, has an ordinary Save timed on it and on the one under test.

import { spawn, spawnSync } from 'node:child_process';
import { cpSync, createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'app');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const VERSION = '/notebook/coconut/coconut-v2';
const OTHER_TABS = 'Close other Sprinkles tabs to finish updating.';
const TAKEN = 'Sprinkles is now being used in another window. Your draft is kept.';
// How soon the newer window opens when nothing holds it.
const AT_ONCE = 1500;

const scratch = mkdtempSync(path.join(os.tmpdir(), 'cel-probe-'));

function named(variable) {
  const dist = process.env[variable];
  if (!dist || !path.isAbsolute(dist) || path.resolve(dist) === path.join(APP, 'dist') || !existsSync(path.join(dist, 'index.html'))) {
    throw new Error(`${variable} must name a scratch build by its absolute path, never app/dist`);
  }
  return dist;
}

function buildNewer() {
  const copy = path.join(scratch, 'app');
  const out = path.join(scratch, 'newer');
  cpSync(APP, copy, { recursive: true, filter: (src) => !['node_modules', 'dist', '.vite'].includes(path.basename(src)) });
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const dbPath = path.join(copy, 'src', 'store', 'db.js');
  const source = readFileSync(dbPath, 'utf8');
  const declaration = source.match(/export const DB_VERSION = (\d+);/);
  if (!declaration) throw new Error('no DB_VERSION declaration found in the copy of db.js');
  writeFileSync(dbPath, source.replace(declaration[0], `export const DB_VERSION = ${Number(declaration[1]) + 1};`));
  const mainPath = path.join(copy, 'src', 'main.jsx');
  writeFileSync(mainPath, `${readFileSync(mainPath, 'utf8')}\nglobalThis.__celNewer = true;\n`);
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the newer build did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  return out;
}

const OLD = named('PROBE_DIST');
const BEFORE = process.env.PROBE_BEFORE ? named('PROBE_BEFORE') : null;
// What a Save may cost over the build before it without anyone noticing.
const NOTICED = 50;
const SAVES = 15;
const NEW = process.env.PROBE_NEWER ? named('PROBE_NEWER') : buildNewer();
const entryOf = (dist) => readFileSync(path.join(dist, 'index.html'), 'utf8').match(/<script type="module"[^>]*src="([^"]+)"/)[1];
const NEWER_ENTRY = entryOf(NEW);
if (entryOf(OLD) === NEWER_ENTRY) throw new Error('the two builds are the same');

let current = OLD;
const server = http.createServer((request, response) => {
  const asked = path.normalize(new URL(request.url, 'http://x').pathname);
  // No service worker: what is under test is the store's step aside, and a worker would answer for the other build.
  if (asked === '/__blank') {
    response.setHeader('content-type', 'text/html');
    response.end('<p>blank</p>');
    return;
  }
  if (asked === '/sw.js') {
    response.statusCode = 404;
    response.end();
    return;
  }
  const found = [current, OLD, NEW, ...(BEFORE ? [BEFORE] : [])].map((dist) => path.join(dist, asked)).find((file) => existsSync(file) && statSync(file).isFile()) ?? path.join(current, 'index.html');
  response.setHeader('content-type', TYPES[path.extname(found)] ?? 'application/octet-stream');
  response.setHeader('cache-control', 'no-store');
  createReadStream(found).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
// The same server under its other name, so that going there is leaving the site.
const elsewhere = `http://localhost:${server.address().port}`;

let passes = 0;
let failures = 0;
function check(ok, line, seen) {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}${ok ? '' : ` | ${JSON.stringify(seen)}`}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(done, ms = 5000) {
  const from = Date.now();
  while (Date.now() - from < ms) {
    if (await done()) return Date.now() - from;
    await sleep(25);
  }
  return null;
}

const btn = (page, name) => page.getByRole('button', { name, exact: true }).first();
const nameField = (page) => page.locator('textarea[aria-label="Recipe name"]').first();
const atTheMachine = (page) => page.locator('textarea[aria-label="At the machine"]');
const valueOf = (locator) => locator.inputValue({ timeout: 1000 }).catch(() => null);
const isNewer = (page) =>
  page
    .evaluate((entry) => [...document.scripts].some((script) => script.getAttribute('src') === entry) && document.querySelector('.shell') !== null, NEWER_ENTRY)
    .catch(() => false);
const boot = (page) => page.evaluate(() => document.querySelector('.app-boot')?.textContent ?? null).catch(() => null);
const notice = (page) => page.evaluate(() => document.querySelector('.sc-ask__words')?.textContent ?? null).catch(() => null);
const stood = (page) => page.evaluate(() => globalThis.__same === 1).catch(() => false);
const rows = (page, name) =>
  page.evaluate(
    (store) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction(store).objectStore(store).getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result);
          };
        };
      }),
    name,
  );

// Runs in every document before the app's own code, so that it hears the ask before the store does.
function hearTheAsk() {
  const open = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function heard(...args) {
    const request = open.apply(this, args);
    request.addEventListener('success', () => request.result.addEventListener('versionchange', () => globalThis.__onAsk?.()));
    return request;
  };
}

async function windowOn(context, at) {
  const page = await context.newPage();
  await page.goto(base + at);
  await page.waitForSelector('.shell');
  return page;
}

async function oldWindow(browser, at = VERSION) {
  current = OLD;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 1024 } });
  await context.addInitScript(hearTheAsk);
  const a = await windowOn(context, at);
  await sleep(700);
  await a.evaluate(() => {
    globalThis.__same = 1;
  });
  return { context, a };
}

async function newerWindow(context) {
  current = NEW;
  const b = await context.newPage();
  await b.goto(`${base}/notebook`, { waitUntil: 'commit' });
  return b;
}

async function typeRename(page, text) {
  await btn(page, 'Rename').click();
  await nameField(page).click();
  await page.keyboard.press('End');
  await page.keyboard.type(text);
}

async function openBatch(page, text) {
  await btn(page, 'Record another').click();
  await page.locator('input[type="date"]').first().fill('2026-12-29');
  await atTheMachine(page).click();
  await page.keyboard.type(text);
}

const press = (page, name) =>
  page.evaluate((words) => [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === words).click(), name);

// The ways a window holds nobody.
const IDLE = [
  ['no form', async () => {}],
  ['an untouched Rename', (page) => btn(page, 'Rename').click()],
  [
    'a closed Rename',
    async (page) => {
      await typeRename(page, ' x');
      await btn(page, 'Cancel').click();
    },
  ],
];

async function run(engine, launcher, options) {
  const said = (line) => `${line} [${engine}]`;
  const browser = await launcher.launch(options);
  async function scene(name, body, at) {
    let opened = null;
    try {
      opened = await oldWindow(browser, at);
      await body(opened);
    } catch (error) {
      check(false, said(`${name} ran`), error.message.split('\n').slice(0, 3).join(' | '));
    } finally {
      await opened?.context.close().catch(() => {});
    }
  }

  for (const end of ['Save', 'Cancel', 'clearing']) {
    await scene(`Rename, then ${end}`, async ({ context, a }) => {
      const was = await a.locator('.notebook-recipe__name').textContent();
      await typeRename(a, ' xyz');
      const b = await newerWindow(context);
      await sleep(3500);
      const value = await valueOf(nameField(a));
      check((await stood(a)) && value === `${was} xyz`, said(`${end}: a typed Rename still has its words 3.5 s after the newer window opened`), value);
      check((await boot(b)) === OTHER_TABS, said(`${end}: the newer window says to close other tabs`), await boot(b));
      if (end === 'clearing') await nameField(a).fill(was, { timeout: 2000 });
      else await btn(a, end).click({ timeout: 2000 });
      const ms = await until(() => isNewer(b));
      check(ms !== null && ms < AT_ONCE, said(`${end}: the newer window opens at once`), ms);
      check((await until(() => isNewer(a))) !== null, said(`${end}: the old window is on the newer build`));
      const stored = (await rows(b, 'recipes')).find((recipe) => recipe.id === 'coconut').name;
      check(stored === (end === 'Save' ? `${was} xyz` : was), said(`${end}: the stored name is right`), stored);
    });
  }

  await scene('Rename, then another address', async ({ context, a }) => {
    await typeRename(a, ' xyz');
    await newerWindow(context);
    await sleep(800);
    await a.evaluate(() => document.querySelector('a[href*="/batch/"]')?.click());
    await sleep(1500);
    const value = await valueOf(nameField(a));
    check((await stood(a)) && a.url().includes('/batch/') && /xyz$/.test(value ?? ''), said('a typed Rename goes to a batch’s address and still holds, with its words'), [a.url(), value]);
  });

  await scene('New recipe', async ({ context, a }) => {
    await btn(a, 'New recipe').click();
    await a.keyboard.type('Pandan');
    const b = await newerWindow(context);
    await sleep(2800);
    const value = await valueOf(a.locator('textarea[aria-label="Name"]'));
    check((await stood(a)) && value === 'Pandan', said('New recipe with a typed name holds'), value);
    await btn(a, 'Start').click({ timeout: 2000 });
    check((await until(() => isNewer(b))) !== null, said('Start: the newer window opens'));
    await until(() => isNewer(a));
    await sleep(500);
    check((await rows(b, 'drafts')).some((draft) => draft.kind === 'create' && draft.payload.name === 'Pandan'), said('Start: its draft is stored'), a.url());
    const drawn = await valueOf(nameField(a));
    check(a.url().endsWith('/notebook/new') && drawn === 'Pandan', said('Start: the editor opens on it'), [a.url(), drawn]);
  }, '/notebook');

  for (const [what, make] of IDLE) {
    await scene(what, async ({ context, a }) => {
      await make(a);
      const b = await newerWindow(context);
      const ms = await until(() => isNewer(b));
      check(ms !== null && ms < AT_ONCE, said(`${what} holds nobody`), ms);
    });
  }

  for (const [save, open, table] of [
    ['Save batch', (page) => openBatch(page, 'once only'), 'batches'],
    [
      'Save as new version',
      async (page) => {
        await btn(page, 'Next version').click();
        await page.locator('textarea[aria-label="Version name"]').click();
        await page.keyboard.press('End');
        await page.keyboard.type(' once only');
      },
      'versions',
    ],
  ]) {
    await scene(`${save} as the newer window asks`, async ({ context, a }) => {
      const before = (await rows(a, table)).length;
      await open(a);
      await sleep(700);
      check((await rows(a, 'drafts')).length === 1, said(`${save}: a draft is kept before the press`), await rows(a, 'drafts'));
      await a.evaluate((words) => {
        globalThis.__onAsk = () => [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === words).click();
      }, save);
      const b = await newerWindow(context);
      await until(() => isNewer(b));
      await until(() => isNewer(a));
      await sleep(600);
      const more = (await rows(b, table)).length - before;
      check(more === 1, said(`${save}: one record more`), more);
      const left = await rows(b, 'drafts');
      check(left.length === 0, said(`${save}: no draft is left`), left.length);
      const pens = (await a.locator('form[aria-label="Next version"]').count()) + (await atTheMachine(a).count());
      check(pens === 0, said(`${save}: no pen opens by itself`), pens);
    });
  }

  // Words typed after the press: the store is busy, this window hangs, and Use it here is pressed in another one.
  await scene('words typed after Save batch', async ({ context, a }) => {
    const before = (await rows(a, 'batches')).length;
    const c = await windowOn(context, VERSION);
    const d = await windowOn(context, '/notebook');
    await sleep(500);
    await openBatch(a, 'first');
    await sleep(700);
    await btn(c, 'Next version').click();
    await sleep(400);
    await d.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const open = indexedDB.open('sprinkles');
          open.onsuccess = () => {
            const db = open.result;
            const store = db.transaction(['batches', 'versions'], 'readwrite').objectStore('batches');
            const end = Date.now() + ms;
            const spin = () => {
              if (Date.now() < end) store.count().onsuccess = spin;
              else db.close();
            };
            spin();
            resolve();
          };
        }),
      5000,
    );
    await press(a, 'Save batch');
    await sleep(50);
    await atTheMachine(a).fill('first and words typed since');
    await sleep(400);
    a.evaluate(() => {
      const end = Date.now() + 3500;
      while (Date.now() < end);
    }).catch(() => {});
    await sleep(100);
    await btn(c, 'Use it here').click({ timeout: 3000 });
    await sleep(9000);
    const more = (await rows(d, 'batches')).length - before;
    check(more === 1, said('typed after the press, then taken: one batch more'), more);
    const line = await notice(a);
    check(line === TAKEN && (await atTheMachine(a).count()) === 0, said('typed after the press, then taken: the notice says the draft is kept'), line);
    const words = (await rows(d, 'drafts')).map((draft) => draft.payload.atTheMachine);
    check(words.length === 1 && words[0] === 'first and words typed since', said('typed after the press, then taken: those words are the draft'), words);
  });

  // A window that hung is pressed on while it cannot answer: it wakes to a key and a Save already queued, and has
  // not yet heard that its place is gone. Chrome gets real input; WebKit has both put into the task that wakes.
  await scene('a window that hung', async ({ context, a }) => {
    const b = await windowOn(context, VERSION);
    const noted = async () => (await rows(b, 'batches')).find((batch) => batch.id === 'coconut-v2-batch-01').churn.atTheMachine;
    const was = await noted();
    for (const page of [a, b]) await page.setViewportSize({ width: 1366, height: 3200 });
    await a.bringToFront();
    await btn(a, 'Correct').click();
    await atTheMachine(a).click();
    await sleep(400);
    await btn(b, 'Next version').click();
    await sleep(400);
    await a.bringToFront();
    await atTheMachine(a).click();
    await a.keyboard.press('End');
    await sleep(200);
    const save = await btn(a, 'Save batch').boundingBox();
    const scripted = engine === 'webkit';
    a.evaluate((wakes) => {
      const end = Date.now() + 5000;
      while (Date.now() < end);
      if (!wakes) return;
      const field = document.querySelector('textarea[aria-label="At the machine"]');
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(field, `${field.value}Z`);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Save batch').click();
    }, scripted).catch(() => {});
    await sleep(100);
    if (!scripted) {
      a.keyboard.type('Z').catch(() => {});
      a.mouse.click(save.x + 10, save.y + 10).catch(() => {});
    }
    await btn(b, 'Use it here').click();
    await b.locator('textarea[aria-label="Version name"]').fill('typed in the other window');
    await sleep(700);
    const held = async () => (await rows(b, 'drafts')).map((draft) => [draft.kind, draft.payload.versionLabel ?? draft.payload.atTheMachine]);
    const theirs = JSON.stringify([['plan', 'typed in the other window']]);
    const before = await held();
    check(JSON.stringify(before) === theirs, said('a window that hung: the other window has the place and its draft'), before);
    await sleep(5000);
    const saved = await noted();
    // Where the caret stood decides where the key went, so only that it is there.
    check(saved.length === was.length + 1 && saved.includes('Z'), said('woken: its queued key and Save reach the batch'), saved);
    const after = await held();
    check(JSON.stringify(after) === theirs, said('woken: the other window’s draft stands'), after);
  }, `${VERSION}/batch/coconut-v2-batch-01`);

  await scene('gone before the newer opens', async ({ context, a }) => {
    await typeRename(a, ' xyz');
    await a.goto(`${elsewhere}/privacy`);
    const b = await newerWindow(context);
    const ms = await until(() => isNewer(b));
    check(ms !== null && ms < AT_ONCE, said('typed, then gone to another site: the newer window opens'), [ms, await boot(b)]);
  });
  await scene('gone while the newer waits', async ({ context, a }) => {
    await typeRename(a, ' xyz');
    const b = await newerWindow(context);
    await sleep(600);
    await a.goto(`${elsewhere}/privacy`);
    const ms = await until(() => isNewer(b));
    check(ms !== null && ms < AT_ONCE, said('gone to another site while the newer waits: the newer window opens'), [ms, await boot(b)]);
  });
  await browser.close();
}

// Press to stored, in the page's own clock: from the click on Save batch to the end of the write that holds the batch.
async function timedSaves(browser, dist, typedJustNow) {
  current = dist;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 1024 } });
  const page = await windowOn(context, VERSION);
  await page.evaluate(() => {
    const real = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function timed(...args) {
      const transaction = real.apply(this, args);
      if (args[1] === 'readwrite' && [args[0]].flat().includes('batches')) {
        transaction.addEventListener('complete', () => globalThis.__stored?.(performance.now()));
      }
      return transaction;
    };
  });
  const took = [];
  for (let round = 0; round < SAVES; round += 1) {
    await openBatch(page, 'timed');
    await sleep(500);
    if (typedJustNow) await page.keyboard.type('!');
    took.push(
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const save = [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Save batch');
            let from = 0;
            globalThis.__stored = (at) => {
              globalThis.__stored = null;
              resolve(at - from);
            };
            from = performance.now();
            save.click();
          }),
      ),
    );
    await atTheMachine(page).waitFor({ state: 'detached' });
  }
  await context.close();
  return Math.round(took.sort((x, y) => x - y)[Math.floor(SAVES / 2)] * 10) / 10;
}

async function timing(engine, launcher, options) {
  const browser = await launcher.launch(options);
  for (const [what, typedJustNow] of [
    ['the draft already written', false],
    ['typed just before the press', true],
  ]) {
    const before = await timedSaves(browser, BEFORE, typedJustNow);
    const after = await timedSaves(browser, OLD, typedJustNow);
    console.log(`NOTE press to stored, ${what}, median of ${SAVES}: ${before} ms before, ${after} ms now [${engine}]`);
    check(after <= before + NOTICED, `an ordinary Save is not noticeably slower, ${what} [${engine}]`, [before, after]);
  }
  await browser.close();
}

// A hidden old window. Playwright keeps every tab it drives looking visible, so this Chrome is started by hand and
// joined without those overrides; the newer window is then a tab in front of the old one.
async function hidden() {
  const profile = path.join(scratch, 'chrome-profile');
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  const gone = new Promise((resolve) => chrome.on('exit', resolve));
  try {
    const port = path.join(profile, 'DevToolsActivePort');
    if ((await until(() => existsSync(port), 20000)) === null) throw new Error('Chrome did not start');
    await sleep(200);
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${readFileSync(port, 'utf8').split('\n')[0]}`, { noDefaults: true });
    const context = browser.contexts()[0];
    for (const [what, make] of IDLE) {
      current = OLD;
      const a = await windowOn(context, VERSION);
      await a.bringToFront();
      await sleep(700);
      await make(a);
      const b = await newerWindow(context);
      await b.bringToFront();
      const seen = await a.evaluate(() => document.visibilityState).catch(() => 'reloading');
      const ms = await until(() => isNewer(b));
      check(seen !== 'visible' && ms !== null && ms < AT_ONCE, `${what}, hidden behind the newer window, holds nobody [chrome]`, [seen, ms]);
      await a.close();
      await b.close();
      // The next one starts on the old build again, which a newer store would refuse.
      const clear = await context.newPage();
      await clear.goto(`${base}/__blank`);
      await clear.evaluate(
        () =>
          new Promise((resolve) => {
            const request = indexedDB.deleteDatabase('sprinkles');
            request.onsuccess = resolve;
            request.onerror = resolve;
          }),
      );
      await clear.close();
    }
    await browser.close();
  } finally {
    chrome.kill();
    await gone;
  }
}

try {
  for (const [engine, launcher, options] of [
    ['webkit', webkit, {}],
    ['chrome', chromium, { channel: 'chrome' }],
  ]) {
    await run(engine, launcher, options);
    if (BEFORE) await timing(engine, launcher, options);
  }
  await hidden();
} catch (error) {
  check(false, 'the probe ran to its end', error.stack.split('\n').slice(0, 4).join(' | '));
}
server.close();
server.closeAllConnections();
rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
console.log(failures === 0 ? `PROBE PASS ${passes} checks` : `PROBE FAIL ${failures} lines, ${passes} passed`);
process.exit(failures === 0 ? 0 : 1);
