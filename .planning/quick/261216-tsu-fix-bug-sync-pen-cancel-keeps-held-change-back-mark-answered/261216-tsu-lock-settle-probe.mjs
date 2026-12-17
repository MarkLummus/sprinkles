// Quick task 261216-tsu: does a let-go Web Lock stay on navigator.locks.query()'s held list after its request has settled?
//
// The fix in app/src/ui/openPens.js waits for this tab's let-go lock requests to settle before it asks for the
// lock list. That is only sound if a lock is off the list once its request's promise has settled, so this probe
// measures it in the walk's two engines. Each engine runs 200 rounds: ask for the lock `sprinkles-pen:probe` in
// shared mode, wait for the grant, let go, then read the list in the same step (the same-step reading) and again
// after the request's promise has settled (the after-settle reading).
//
// Usage: node 261216-tsu-lock-settle-probe.mjs [--engine=webkit|chrome]   (no flag runs both)
// Prints one LOCKS line per engine and then LOCKS PASS (every after-settle count is 0) or LOCKS FAIL.
// It opens a page at a faked https://probe.test/ (navigator.locks needs a secure origin) and reaches no network.
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

const ENGINES = {
  webkit: () => webkit.launch(),
  chrome: () => chromium.launch({ channel: 'chrome' }),
};

const picked = process.argv.find((arg) => arg.startsWith('--engine='))?.slice('--engine='.length);
const names = picked ? [picked] : Object.keys(ENGINES);
for (const name of names) {
  if (!ENGINES[name]) {
    console.log(`LOCKS THREW unknown engine ${name}`);
    process.exit(1);
  }
}

async function measure(name) {
  const browser = await ENGINES[name]();
  try {
    const page = await browser.newPage();
    await page.route('https://probe.test/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>probe</title>' }),
    );
    await page.goto('https://probe.test/');
    return await page.evaluate(async () => {
      const LOCK = 'sprinkles-pen:probe';
      const isListed = (snapshot) => snapshot.held.some((lock) => lock.name === LOCK);
      let sameStep = 0;
      let afterSettle = 0;
      for (let round = 0; round < 200; round += 1) {
        let letGo;
        const held = new Promise((resolve) => {
          letGo = resolve;
        });
        let granted;
        const gotIt = new Promise((resolve) => {
          granted = resolve;
        });
        const request = navigator.locks.request(LOCK, { mode: 'shared' }, () => {
          granted();
          return held;
        });
        await gotIt;
        letGo();
        const sameStepQuery = navigator.locks.query();
        await request;
        const afterQuery = navigator.locks.query();
        if (isListed(await sameStepQuery)) sameStep += 1;
        if (isListed(await afterQuery)) afterSettle += 1;
      }
      return { sameStep, afterSettle, ua: navigator.userAgent };
    });
  } finally {
    await browser.close();
  }
}

let pass = true;
try {
  for (const name of names) {
    const { sameStep, afterSettle, ua } = await measure(name);
    console.log(`LOCKS ${name} rounds 200 listed-same-step ${sameStep} listed-after-settle ${afterSettle} ua ${ua}`);
    if (afterSettle !== 0) pass = false;
  }
} catch (error) {
  console.log(`LOCKS THREW ${error?.message ?? error}`);
  process.exit(1);
}
console.log(pass ? 'LOCKS PASS' : 'LOCKS FAIL');
process.exit(pass ? 0 : 1);
