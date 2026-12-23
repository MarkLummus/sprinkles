// 261222-wb7: the gap between a saved batch's two totals, measured before and after, in
// Playwright WebKit and Chrome (bug-saved-batch-totals-run-together).
//
//   node 261222-wb7-total-gap.mjs <before build folder> <after build folder>
//
// Each build is served by a small static server on 127.0.0.1 and a free port (no Vite
// process). Every reading takes a new context with service workers blocked.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { webkit, chromium } from '../../../app/node_modules/playwright-core/index.mjs';

const [beforeDir, afterDir] = process.argv.slice(2);
if (!beforeDir || !afterDir) {
  console.error('usage: node 261222-wb7-total-gap.mjs <before build> <after build>');
  process.exit(2);
}

const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

async function serve(dir) {
  const root = path.resolve(dir);
  await stat(path.join(root, 'index.html'));
  const server = createServer(async (req, res) => {
    try {
      let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const isFile = file.startsWith(root + path.sep) && (await stat(file).then((s) => s.isFile(), () => false));
      if (!isFile) file = path.join(root, 'index.html');
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      res.end(await readFile(file));
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

const PINEAPPLE = {
  name: 'Pineapple',
  path: '/notebook/pineapple/pineapple-v1',
  label: 'Total, plan 1034.1 grams, as made 1034.5 grams',
};
const OLIVE = {
  name: 'Olive oil',
  path: '/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1',
  label: 'Total, plan 799.7 grams, as made 804.3 grams',
};

const ASM_CELL = 'tfoot td.ingredient-table__col-numeric:nth-last-child(2)';

// Runs in the page. Boxes are in document coordinates. A figure's edges come from a Range
// over its text, not from its cell.
function readTable(asmCellSelector) {
  const table = document.querySelector('.ingredient-table');
  const box = (r) => [r.left + scrollX, r.top + scrollY, r.width, r.height];
  const textBox = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return box(range.getBoundingClientRect());
  };
  const asmCell = table.querySelector(asmCellSelector);
  return {
    label: table.querySelector('tfoot tr').getAttribute('aria-label'),
    cells: [...table.querySelectorAll('tr > th, tr > td')].filter((c) => c !== asmCell).map((c) => box(c.getBoundingClientRect())),
    rows: [...table.querySelectorAll('tr')].map((r) => [r.getBoundingClientRect().height]),
    elements: [table, ...table.querySelectorAll('*')].map((e) => box(e.getBoundingClientRect())),
    asmCell: box(asmCell.getBoundingClientRect()),
    asm: textBox(table.querySelector('tfoot .sheet-hand')),
    plan: textBox(table.querySelector('tfoot .ingredient-table__plan-grams')),
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}

function readBody() {
  return [...document.body.querySelectorAll('*')].map((e) => {
    const r = e.getBoundingClientRect();
    return [r.left + scrollX, r.top + scrollY, r.width, r.height];
  });
}

const settle = async (page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
};

async function withPage(browser, width, run) {
  const context = await browser.newContext({ viewport: { width, height: 1024 }, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    return await run(page);
  } finally {
    await context.close();
  }
}

async function open(page, url, selector) {
  await page.goto(url);
  await page.waitForSelector(selector, { state: 'attached' });
  await settle(page);
}

const FOOT = '.ingredient-table tfoot tr';

async function saved(browser, base, recipe, width) {
  return withPage(browser, width, async (page) => {
    await open(page, base + recipe.path, FOOT);
    const reading = await page.evaluate(readTable, ASM_CELL);
    if (reading.label !== recipe.label) throw new Error(`${recipe.name}: the Total row reads "${reading.label}"`);
    return reading;
  });
}

async function recording(browser, base, recipe, width) {
  return withPage(browser, width, async (page) => {
    await open(page, base + recipe.path, FOOT);
    await page.getByRole('button', { name: 'Correct', exact: true }).first().click();
    await page.waitForSelector('.ingredient-table__as-made-field');
    await settle(page);
    return page.evaluate(readTable, ASM_CELL);
  });
}

async function printed(browser, base, recipe) {
  const table = await withPage(browser, 1366, async (page) => {
    await page.emulateMedia({ media: 'print' });
    await open(page, base + recipe.path, FOOT);
    return (await page.evaluate(readTable, ASM_CELL)).elements;
  });
  const sheet = await withPage(browser, 1366, async (page) => {
    await page.emulateMedia({ media: 'print' });
    await open(page, `${base}${recipe.path}/print`, '.ps-table');
    return page.evaluate(readBody);
  });
  return { table, sheet };
}

const same = (a, b) =>
  a.length === b.length && a.every((v, i) => (Array.isArray(v) ? same(v, b[i]) : Math.abs(v - b[i]) <= 0.05));
const differing = (a, b) =>
  a.length !== b.length ? `${a.length} against ${b.length}` : `${a.filter((v, i) => !same(v, b[i])).length} of ${a.length}`;

const round = (v) => Math.round(v * 100) / 100;
// The plan figure's left edge less the as-made figure's right edge.
const gap = (r) => r.plan[0] - (r.asm[0] + r.asm[2]);

let checks = 0;
let failures = 0;
function check(ok, line) {
  checks += 1;
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}`);
}

// Compares several lists at once and names the ones that differ.
function checkSame(line, parts) {
  const bad = parts.filter(([, a, b]) => a.length === 0 || !same(a, b));
  const sizes = parts.map(([what, a]) => `${a.length} ${what}`).join(', ');
  check(bad.length === 0, `${line}: ${bad.length === 0 ? `equal (${sizes})` : bad.map(([what, a, b]) => `${what} differ, ${differing(a, b)}`).join('; ')}`);
}

const before = await serve(beforeDir);
const after = await serve(afterDir);
try {
  for (const [engine, type, options] of [
    ['webkit', webkit, {}],
    ['chrome', chromium, { channel: 'chrome' }],
  ]) {
    const browser = await type.launch(options);
    try {
      for (const width of [1366, 724]) {
        const readings = {};
        for (const recipe of [PINEAPPLE, OLIVE]) {
          readings[recipe.name] = [await saved(browser, before.url, recipe, width), await saved(browser, after.url, recipe, width)];
        }
        const penBefore = await recording(browser, before.url, PINEAPPLE, width);
        const penAfter = await recording(browser, after.url, PINEAPPLE, width);
        const [wasSaved, isSaved] = readings[PINEAPPLE.name];
        check(
          Math.abs(gap(isSaved) - gap(penAfter)) <= 0.5,
          `${engine} ${width} total gap: after saved ${round(gap(isSaved))}, recording ${round(gap(penAfter))}; before saved ${round(gap(wasSaved))}, recording ${round(gap(penBefore))}`,
        );
        for (const recipe of [PINEAPPLE, OLIVE]) {
          const [was, is] = readings[recipe.name];
          const asmAt = recipe === OLIVE ? [0, 1, 2, 3] : [1, 3];
          checkSame(`${engine} ${width} saved ${recipe.name}`, [
            ['cells', was.cells, is.cells],
            ['row heights', was.rows, is.rows],
            [recipe === OLIVE ? 'as-made total edges' : 'as-made total top and height', asmAt.map((i) => was.asm[i]), asmAt.map((i) => is.asm[i])],
          ]);
          console.log(`     ${engine} ${width} ${recipe.name} As made total cell width: ${round(was.asmCell[2])} before, ${round(is.asmCell[2])} after; text width ${round(is.asm[2])}`);
          check(is.sideways <= 0, `${engine} ${width} ${recipe.name} sideways scroll after: ${is.sideways}px`);
        }
        check(penAfter.sideways <= 0, `${engine} ${width} recording sideways scroll after: ${penAfter.sideways}px`);
        if (width === 1366) {
          checkSame(`${engine} ${width} recording Pineapple`, [
            ['cells', penBefore.cells, penAfter.cells],
            ['Total As made cell', penBefore.asmCell, penAfter.asmCell],
            ['as-made total', penBefore.asm, penAfter.asm],
            ['plan total', penBefore.plan, penAfter.plan],
          ]);
        }
      }

      const narrowBefore = await saved(browser, before.url, PINEAPPLE, 723);
      const narrowAfter = await saved(browser, after.url, PINEAPPLE, 723);
      checkSame(`${engine} 723 saved Pineapple`, [['table elements', narrowBefore.elements, narrowAfter.elements]]);

      for (const recipe of [PINEAPPLE, OLIVE]) {
        const was = await printed(browser, before.url, recipe);
        const is = await printed(browser, after.url, recipe);
        checkSame(`${engine} 1366 print ${recipe.name}`, [
          ['recipe page table elements', was.table, is.table],
          ['print sheet elements', was.sheet, is.sheet],
        ]);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  before.server.close();
  after.server.close();
}

console.log(failures === 0 ? `PROBE PASS ${checks} checks` : `PROBE FAIL ${failures} lines`);
process.exit(failures === 0 ? 0 : 1);
