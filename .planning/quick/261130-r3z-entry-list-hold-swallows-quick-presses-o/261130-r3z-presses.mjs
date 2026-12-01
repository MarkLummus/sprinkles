// Quick 261130-r3z: does the live Entry list on /components hold only a second press at the same spot, in
// Playwright WebKit at 1366 with touch? Six cases, each on a fresh page:
//   double-click, taps, taps-drift   (a double press: one row goes)
//   other-row-250                    (a tap, then the Clear of the row now second 250 ms later: both go)
//   paced-400                        (five taps at one point, 400 ms apart: five rows go)
//   keyboard                         (Enter, Tab, Enter: one row each, at any speed)
// Usage, probe:  PROBE_DIST=<scratch build folder> node 261130-r3z-presses.mjs
//   Prints one PASS or FAIL line per case with the clicks' details, gaps (ms) and distances (px), then
//   'PRESS PASS 6' (exit 0) or 'PRESS FAIL n of 6' (exit 1).
// Usage, Simulator logger:  PROBE_DIST=<scratch build folder> SIMLOG=<file.ndjson> [PORT=5199] node 261130-r3z-presses.mjs --serve
//   Serves the build on 127.0.0.1 and logs every press on the live list to SIMLOG (one JSON body per line).
//   --serve --selfcheck listens on an ephemeral port, checks the page and the log, and prints 'SERVE PASS' or 'SERVE FAIL <reason>'.
// Never serves or writes app/dist, never uses port 4173. device-unverified: Playwright WebKit with a coarse
// pointer on a Mac, not an iPad.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { appendFileSync, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const SERVE = process.argv.includes('--serve');
const SELFCHECK = process.argv.includes('--selfcheck');

if (!process.env.PROBE_DIST) {
  console.log('FAIL setup: PROBE_DIST is not set; build to a scratch folder and pass it (this never serves app/dist)');
  process.exit(1);
}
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

// One in-page logger for both modes. Records into window.__simLog, from capture listeners on the document,
// every pointerdown, pointerup and click inside the live Entry list; for a click, its detail and the words
// of the row clicked; after each click, the rows left. With window.__SIMLOG_POST__ it also sends its new
// entries to /log every 300 ms.
const LOGGER = `(() => {
  const SEL = '[data-live="entries-live"]';
  const log = (window.__simLog = window.__simLog || []);
  const r1 = (n) => Math.round(n * 10) / 10;
  const rowsLeft = () => document.querySelectorAll(SEL + ' li.sc-entry').length;
  const whatOf = (el) => {
    const li = el.closest('li.sc-entry');
    const w = li && li.querySelector('.sc-entry__what');
    return w ? w.textContent : null;
  };
  for (const ev of ['pointerdown', 'pointerup', 'click']) {
    document.addEventListener(ev, (e) => {
      if (!(e.target instanceof Element) || !e.target.closest(SEL)) return;
      const entry = { ev, t: r1(e.timeStamp), x: r1(e.clientX), y: r1(e.clientY) };
      if (ev === 'click') {
        entry.detail = e.detail;
        entry.what = whatOf(e.target);
      } else {
        entry.pointerType = e.pointerType;
      }
      log.push(entry);
      if (ev === 'click') setTimeout(() => log.push({ ev: 'after', rows: rowsLeft() }), 0);
    }, true);
  }
  window.addEventListener('load', () => {
    setTimeout(() => log.push({ ev: 'load', rows: rowsLeft() }), 500);
    if (/[?&]go\\b/.test(location.search)) {
      setTimeout(() => {
        const live = document.querySelector(SEL);
        if (live) live.scrollIntoView({ block: 'center' });
      }, 900);
    }
  });
  if (window.__SIMLOG_POST__) {
    let sent = 0;
    setInterval(() => {
      if (sent >= log.length) return;
      const entries = log.slice(sent);
      sent = log.length;
      fetch('/log', { method: 'POST', body: JSON.stringify({ entries }) }).catch(() => {});
    }, 300);
  }
})();`;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

// Loopback only; a build served with the logger injected into every HTML page; POST /log appended to SIMLOG.
function startLogServer(port, simlog) {
  const root = realOf(DIST);
  const server = http.createServer((req, res) => {
    const headers = { 'Cache-Control': 'no-store' };
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/log') {
        if (req.method !== 'POST') {
          res.writeHead(405, headers);
          return res.end();
        }
        const chunks = [];
        let size = 0;
        let over = false;
        req.on('data', (chunk) => {
          size += chunk.length;
          if (size > 64 * 1024) over = true;
          else chunks.push(chunk);
        });
        req.on('end', () => {
          if (over) {
            res.writeHead(413, headers);
            return res.end();
          }
          let line;
          try {
            line = JSON.stringify(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch {
            res.writeHead(400, headers);
            return res.end();
          }
          appendFileSync(simlog, `${line}\n`);
          res.writeHead(204, headers);
          res.end();
        });
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, headers);
        return res.end();
      }
      const wanted = path.resolve(root, `.${decodeURIComponent(url.pathname)}`);
      if (wanted !== root && !wanted.startsWith(root + path.sep)) {
        res.writeHead(403, headers);
        return res.end();
      }
      let file = wanted;
      if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(root, 'index.html');
      const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
      let body = readFileSync(file);
      if (type.startsWith('text/html')) {
        const inject = `<script>window.__SIMLOG_POST__ = true;\n${LOGGER}</script>`;
        body = Buffer.from(body.toString('utf8').replace('</head>', () => `${inject}</head>`), 'utf8');
      }
      res.writeHead(200, { ...headers, 'Content-Type': type });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      res.writeHead(500, headers);
      res.end(String(error));
    }
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

if (SERVE) {
  const simlog = process.env.SIMLOG ? path.resolve(process.env.SIMLOG) : '';
  if (!simlog) {
    console.log('FAIL setup: SIMLOG is not set; name the ndjson file to append press records to');
    process.exit(1);
  }
  const port = SELFCHECK ? 0 : Number(process.env.PORT ?? 5199);
  if (port === 4173) {
    console.log('FAIL setup: port 4173 is Mark\'s preview; use another PORT');
    process.exit(1);
  }
  const { server, port: bound } = await startLogServer(port, simlog);
  if (!SELFCHECK) {
    console.log(`SIMLOG http://127.0.0.1:${bound}/components?go`);
  } else {
    let reason = '';
    try {
      const base = `http://127.0.0.1:${bound}`;
      const html = await (await fetch(`${base}/components`)).text();
      if (!html.includes('__SIMLOG_POST__')) reason = 'the served page does not carry the logger';
      const body = JSON.stringify({ entries: [{ ev: 'selfcheck' }] });
      if (!reason) {
        const res = await fetch(`${base}/log`, { method: 'POST', body });
        if (res.status !== 204) reason = `POST /log answered ${res.status}`;
      }
      if (!reason) {
        const lines = readFileSync(simlog, 'utf8').trimEnd().split('\n');
        if (lines[lines.length - 1] !== body) reason = 'the last line of SIMLOG is not the posted body';
      }
      if (!reason) {
        const outside = await fetch(`${base}/..%2f..%2fpackage.json`);
        if (outside.status !== 403) reason = `a path outside the build answered ${outside.status}, not 403`;
      }
    } catch (error) {
      reason = error.message;
    }
    await new Promise((resolve) => server.close(resolve));
    if (reason) {
      console.log(`SERVE FAIL ${reason}`);
      process.exit(1);
    }
    console.log('SERVE PASS');
    process.exit(0);
  }
} else {
  await probe();
}

async function probe() {
  const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
  if (!existsSync(PLAYWRIGHT_CORE)) {
    console.log(`FAIL setup: playwright-core not found at ${PLAYWRIGHT_CORE}`);
    process.exit(1);
  }
  const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

  console.log('NOTE device-unverified: Playwright WebKit with a coarse pointer on a Mac; no line here is an iPad result');

  const A = 'Batch 12 Nov, Pineapple';
  const B = 'Pineapple, version 2';
  const C = 'Batch 9 Nov, Mexican Chocolate';
  const D = 'Batch 2 Nov, Olive Oil Ice Cream, circulator';
  const E = 'Coconut, version 2';
  const FIRST_CLEAR = '[data-live="entries-live"] li:nth-child(1) button';
  const SECOND_CLEAR = '[data-live="entries-live"] li:nth-child(2) button';
  const HEADING = '[data-board-sec="Entry row"] > .sc-h3';

  let passed = 0;
  let failed = 0;
  const pass = (name, text) => {
    passed += 1;
    console.log(`PASS ${name}: ${text}`);
  };
  const fail = (name, text) => {
    failed += 1;
    console.log(`FAIL ${name}: ${text}`);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let servers = null;
  let browser = null;
  try {
    servers = await startServers({ appRoot: DIST });
    browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 1366, height: 1024 },
      hasTouch: true,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    await context.addInitScript(LOGGER);
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      return route.abort();
    });

    const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    async function open() {
      const page = await context.newPage();
      await page.goto(`${servers.appUrl}/components`, { waitUntil: 'load' });
      await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, { timeout: 20000 });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await frames(page);
      return page;
    }
    async function centre(page, selector = FIRST_CLEAR) {
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), selector);
      await frames(page);
      const box = await page.locator(selector).boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }
    const read = (page) =>
      page.evaluate(
        ([heading]) => {
          const rows = [...document.querySelectorAll('[data-live="entries-live"] li.sc-entry')];
          const el = document.activeElement;
          const row = el?.closest('li.sc-entry');
          return {
            rows: rows.length,
            whats: rows.map((r) => r.querySelector('.sc-entry__what').textContent),
            focusRow: row ? row.querySelector('.sc-entry__what').textContent : null,
            focusTag: el?.tagName.toLowerCase() ?? null,
            focusHeading: !!el && el === document.querySelector(heading),
            focusText: row
              ? `${el.tagName.toLowerCase()} in "${row.querySelector('.sc-entry__what').textContent}"`
              : el === document.querySelector(heading)
                ? 'the section heading'
                : `${el?.tagName.toLowerCase()} outside the list`,
            clicks: (window.__simLog ?? []).filter((e) => e.ev === 'click'),
          };
        },
        [HEADING],
      );
    // The clicks' details, gaps in ms and distances in px, as one string; and the numbers for premises.
    const clickFacts = (clicks) => {
      const gaps = [];
      const dists = [];
      for (let i = 1; i < clicks.length; i += 1) {
        gaps.push(Math.round(clicks[i].t - clicks[i - 1].t));
        dists.push(Math.round(Math.hypot(clicks[i].x - clicks[i - 1].x, clicks[i].y - clicks[i - 1].y) * 10) / 10);
      }
      return {
        gaps,
        dists,
        text: `click details [${clicks.map((c) => c.detail).join(', ')}], gaps [${gaps.join(', ')}] ms, distances [${dists.join(', ')}] px`,
      };
    };
    // A pointer click the rule cannot see: detail 0, or a point of (0, 0).
    const blind = (clicks) => clicks.some((c) => c.detail === 0 || (c.x === 0 && c.y === 0));

    // One pointer case: run act on a fresh page, then judge with `judge(r, facts)`, which returns a failure
    // text or '' for pass. `premise(facts, clicks)` returns a failure text or ''.
    async function pointerCase(name, act, premise, judge) {
      const page = await open();
      try {
        await act(page);
        await frames(page);
        const r = await read(page);
        const facts = clickFacts(r.clicks);
        const text = `${r.rows} rows [${r.whats.join(' | ')}], focus ${r.focusText}, ${facts.text}`;
        if (r.clicks.length === 0) return fail(name, `${text}; no click reached the list`);
        if (blind(r.clicks)) return fail(name, `${text}; a pointer click reported detail 0 or point (0, 0): the rule cannot see it`);
        const broken = premise(facts, r.clicks);
        if (broken) return fail(name, `${text}; premise failed: ${broken}`);
        const bad = judge(r);
        if (bad) return fail(name, `${text}; ${bad}`);
        pass(name, text);
      } finally {
        await page.close();
      }
    }
    const oneRow = (r) => (r.rows !== 4 || r.whats[0] !== B ? `expected 4 rows, first "${B}"` : r.focusRow !== B ? `focus is not in the row "${B}"` : '');
    const secondGap = (facts) => (facts.gaps.length !== 1 ? `expected 2 clicks, got ${facts.gaps.length + 1}` : '');

    await pointerCase(
      'double-click',
      async (page) => {
        const p = await centre(page);
        await page.mouse.move(p.x, p.y);
        await page.mouse.dblclick(p.x, p.y);
      },
      secondGap,
      oneRow,
    );
    await pointerCase(
      'taps',
      async (page) => {
        const p = await centre(page);
        await page.touchscreen.tap(p.x, p.y);
        await page.touchscreen.tap(p.x, p.y);
      },
      secondGap,
      oneRow,
    );
    await pointerCase(
      'taps-drift',
      async (page) => {
        const p = await centre(page);
        await page.touchscreen.tap(p.x, p.y);
        await sleep(150);
        await page.touchscreen.tap(p.x + 6, p.y + 8);
      },
      (facts) => {
        if (facts.gaps.length !== 1) return `expected 2 clicks, got ${facts.gaps.length + 1}`;
        if (!(facts.gaps[0] < 350)) return `the clicks are ${facts.gaps[0]} ms apart, not under 350`;
        if (!(facts.dists[0] > 1 && facts.dists[0] <= 22)) return `the clicks are ${facts.dists[0]} px apart, not between 1 and 22`;
        return '';
      },
      oneRow,
    );
    await pointerCase(
      'other-row-250',
      async (page) => {
        const p = await centre(page);
        await page.touchscreen.tap(p.x, p.y);
        const t0 = Date.now();
        await frames(page);
        const box = await page.locator(SECOND_CLEAR).boundingBox();
        await sleep(Math.max(0, 250 - (Date.now() - t0)));
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      },
      (facts) => {
        if (facts.gaps.length !== 1) return `expected 2 clicks, got ${facts.gaps.length + 1}`;
        if (!(facts.gaps[0] < 350)) return `the clicks are ${facts.gaps[0]} ms apart, not under 350`;
        if (!(facts.dists[0] > 22)) return `the clicks are ${facts.dists[0]} px apart, not more than 22`;
        return '';
      },
      (r) =>
        r.rows !== 3 || r.whats.join('|') !== [B, D, E].join('|')
          ? `expected 3 rows reading ${[B, D, E].join(' | ')}`
          : r.focusRow !== D || r.focusTag !== 'a'
            ? `focus is not on the link of "${D}"`
            : '',
    );
    await pointerCase(
      'paced-400',
      async (page) => {
        const p = await centre(page);
        for (let i = 0; i < 5; i += 1) {
          await page.touchscreen.tap(p.x, p.y);
          await sleep(400);
        }
      },
      (facts) => {
        if (facts.gaps.length !== 4) return `expected 5 clicks, got ${facts.gaps.length + 1}`;
        const short = facts.gaps.filter((g) => g < 350);
        return short.length ? `gaps ${short.join(', ')} ms are under 350` : '';
      },
      (r) =>
        r.rows !== 0
          ? 'expected 0 rows'
          : r.clicks.map((c) => c.what).join('|') !== [A, B, C, D, E].join('|')
            ? `the clicks' rows do not read ${[A, B, C, D, E].join(' | ')}`
            : !r.focusHeading
              ? 'focus is not on the Entry row section\'s heading'
              : '',
    );

    // Enter, Tab, Enter with no wait: one row each, focus on the next row's link, then its Clear.
    {
      const name = 'keyboard';
      const page = await open();
      try {
        await centre(page);
        await page.evaluate((s) => document.querySelector(s).focus(), FIRST_CLEAR);
        await frames(page);
        const t0 = Date.now();
        await page.keyboard.press('Enter');
        await frames(page);
        const a = await read(page);
        await page.keyboard.press('Tab');
        await frames(page);
        const b = await read(page);
        await page.keyboard.press('Enter');
        const elapsed = Date.now() - t0;
        await frames(page);
        const c = await read(page);
        const details = c.clicks.map((k) => k.detail);
        const text = `after Enter: ${a.rows} rows, focus ${a.focusText}; after Tab: focus ${b.focusText}; after Enter: ${c.rows} rows, focus ${c.focusText}; click details [${details.join(', ')}]; ${elapsed} ms from first Enter to second`;
        if (details.length === 0 || details.some((d) => d !== 0)) fail(name, `${text}; keyboard click details are not all 0`);
        else if (a.rows !== 4 || a.focusRow !== B || a.focusTag !== 'a') fail(name, `${text}; the first Enter did not leave 4 rows with focus on the link of "${B}"`);
        else if (b.focusRow !== B || b.focusTag !== 'button') fail(name, `${text}; Tab did not reach the Clear of "${B}"`);
        else if (c.rows !== 3 || c.whats[0] !== C || c.focusRow !== C || c.focusTag !== 'a') fail(name, `${text}; expected 3 rows and focus on the link of "${C}"`);
        else pass(name, text);
      } finally {
        await page.close();
      }
    }
  } catch (error) {
    fail('run', error.message);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (servers) await servers.close().catch(() => {});
  }

  if (failed > 0 || passed !== 6) {
    console.log(`PRESS FAIL ${failed} of 6`);
    process.exit(1);
  }
  console.log('PRESS PASS 6');
}
