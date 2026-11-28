// notebook.css's own token-discipline contract (03.5-04 Task 1,
// decisions_recorded 1): every App-context rule of the recipe route lives
// here, scoped under .notebook, with exactly three named @media steps
// (decisions_recorded 2). Same no-layout-engine caveat as home.test.js:
// this suite runs under Vitest's default `node` environment and reads the
// source AS TEXT.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { readAllRules, readCustomProperties, resolveTokenPx } from './css-source.js';

const STYLES_DIR = path.dirname(fileURLToPath(import.meta.url));
const NOTEBOOK_CSS_PATH = path.join(STYLES_DIR, 'notebook.css');
const MAIN_JSX_PATH = path.join(STYLES_DIR, '..', 'main.jsx');
const TOKENS_CSS_PATH = path.join(STYLES_DIR, 'tokens.css');
const HOME_CSS_PATH = path.join(STYLES_DIR, 'home.css');

const notebookCssSource = readFileSync(NOTEBOOK_CSS_PATH, 'utf8');
const mainJsxSource = readFileSync(MAIN_JSX_PATH, 'utf8');
const tokens = readCustomProperties(readFileSync(TOKENS_CSS_PATH, 'utf8'));

const rules = readAllRules(notebookCssSource);

describe('notebook.css — no visual literal, every value a var() read (GUARD-05)', () => {
  test('no declaration contains a hex colour', () => {
    expect(notebookCssSource).not.toMatch(/:[^;{}]*#[0-9a-fA-F]{3,8}/);
  });

  test('no declaration contains a bare px value', () => {
    for (const rule of rules) {
      expect(rule.declarations).not.toMatch(/:\s*-?\d+(?:\.\d+)?px/);
    }
  });

  test('every rule is scoped under the .notebook root class, with no exception', () => {
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(rule.selector.startsWith('.notebook'), `expected "${rule.selector}" to be scoped under .notebook`).toBe(true);
    }
  });

  test("notebook.css carries exactly five named @media steps, in file order — 1366px (the log-column record-pen rules apply only where the log genuinely is a 350px column, 03.5-13 Task 1), then 1365.98px (the log moves below the Sheet and the folds/band rhythm default closed, sketch 011 decisions 16/18, 03.5-15), then 723.98px (the phone forms — the stacked band, the 20px margin and the list-form table go together, sketch 011 decision 16), then (pointer: coarse) (the notebook fields' iOS focus-zoom floor, 260927-758), then (forced-colors: active) (the record pen's picked states stay in the system Highlight under the App skin, 261004-ox4); the phone's group-cue margin step is retired with the caption reserve it compensated for (quick 261025-f8o); the small info labels have no step of their own, because they read the same at every width (sketch 011 decision 41, quick 261004-ox5)", () => {
    const mediaConditions = [...new Set(rules.filter((rule) => rule.media !== undefined).map((rule) => rule.media))];
    expect(mediaConditions).toEqual([
      '(min-width: 1366px)',
      '(max-width: 1365.98px)',
      '(max-width: 723.98px)',
      '(pointer: coarse)',
      '(forced-colors: active)',
    ]);
  });
});

// The band's rhythm moves with the folds (sketch 011 decision 18, Mark,
// 2026-09-27: "Move with the folds"; 03.5-15 Task 2): the interim
// 1499.98px rung (plan 12) is gone, and its four rhythm declarations now
// sit as the first rules under (max-width: 1365.98px) — the same cut
// where the log moves below the Sheet and the folds default closed.
describe("the band's rhythm at 1366 (sketch 011 decision 18, 03.5-15 Task 2)", () => {
  test('the 1499.98px interim rung no longer exists', () => {
    expect(rules.some((rule) => rule.media === '(max-width: 1499.98px)')).toBe(false);
  });

  test('.notebook, .notebook-band and .notebook-band__grid carry their rhythm declarations under (max-width: 1365.98px)', () => {
    const narrow = rules.filter((rule) => rule.media === '(max-width: 1365.98px)');
    const notebookRule = narrow.find((rule) => rule.selector === '.notebook');
    const bandRule = narrow.find((rule) => rule.selector === '.notebook-band');
    const gridRule = narrow.find((rule) => rule.selector === '.notebook-band__grid');
    expect(notebookRule).toBeDefined();
    expect(bandRule).toBeDefined();
    expect(gridRule).toBeDefined();
    expect(notebookRule.declarations).toContain('gap: var(--app-notebook-band-rhythm)');
    expect(bandRule.declarations).toContain('gap: var(--gap-m)');
    expect(bandRule.declarations).toContain('padding: var(--app-notebook-band-pad-t-narrow) 0 var(--gap-m)');
    expect(gridRule.declarations).toContain('gap: var(--gap-l)');
  });
});

describe("the notebook fields' iOS focus-zoom floor under a coarse pointer (260927-758)", () => {
  const appCssPath = path.join(STYLES_DIR, 'app.css');
  const appCssSource = readFileSync(appCssPath, 'utf8');
  const appRules = readAllRules(appCssSource);

  test('a rule under (pointer: coarse) has the base field rule\'s exact selectors, reads --sheet-type-note for font-size, and sets no font-family', () => {
    const rule = rules.find(
      (rule) => rule.selector === '.notebook-field .ink-field, .notebook-field input, .notebook-field textarea' && rule.media === '(pointer: coarse)',
    );
    expect(rule, 'expected a (pointer: coarse) rule with the base field selectors').toBeTruthy();
    expect(rule.declarations).toMatch(/font-size:\s*var\(--sheet-type-note\)/);
    expect(rule.declarations).not.toMatch(/font-family/);
  });

  test('the coarse rule reads the same font-size token as app.css\'s own (pointer: coarse) .ink-field, .prose-field floor', () => {
    const appFloorRule = appRules.find((rule) => rule.selector === '.ink-field, .prose-field' && rule.media === '(pointer: coarse)');
    expect(appFloorRule, 'expected app.css\'s (pointer: coarse) .ink-field, .prose-field rule').toBeTruthy();
    expect(appFloorRule.declarations).toMatch(/font-size:\s*var\(--sheet-type-note\)/);
  });

  test('the top-level base field rule still reads --app-notebook-size-body', () => {
    const rule = rules.find(
      (rule) => rule.selector === '.notebook-field .ink-field, .notebook-field input, .notebook-field textarea' && rule.media === undefined,
    );
    expect(rule, 'expected the top-level base field rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-notebook-size-body\)/);
  });

  test('the coarse rule sits after the base rule in file order, so source order alone decides', () => {
    const baseIndex = rules.findIndex(
      (rule) => rule.selector === '.notebook-field .ink-field, .notebook-field input, .notebook-field textarea' && rule.media === undefined,
    );
    const coarseIndex = rules.findIndex(
      (rule) => rule.selector === '.notebook-field .ink-field, .notebook-field input, .notebook-field textarea' && rule.media === '(pointer: coarse)',
    );
    expect(baseIndex).toBeGreaterThan(-1);
    expect(coarseIndex).toBeGreaterThan(baseIndex);
  });
});

describe('the Why is typed in the prose-field role (sketch 011 decision 17)', () => {
  test('a top-level rule scopes the Why to .notebook-field .notebook-ceremony__why in the text face, note size and leading, pen blue, and no rule anywhere carries the bare .notebook-ceremony__why selector', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-field .notebook-ceremony__why' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook-field .notebook-ceremony__why rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-family:\s*var\(--face-text\)/);
    expect(rule.declarations).toMatch(/font-size:\s*var\(--sheet-type-note\)/);
    expect(rule.declarations).toMatch(/line-height:\s*var\(--sheet-leading-note\)/);
    expect(rule.declarations).toMatch(/color:\s*var\(--sheet-pen-blue\)/);
    expect(rule.declarations).not.toMatch(/--face-hand|--size-hand|--leading-hand/);

    const bareRule = rules.find((rule) => rule.selector === '.notebook-ceremony__why');
    expect(bareRule, 'expected no rule with the bare .notebook-ceremony__why selector').toBeUndefined();
  });
});

describe('notebook.css is wired in (main.jsx, home.css precedent)', () => {
  test('main.jsx imports notebook.css after home.css', () => {
    const homeCssIndex = mainJsxSource.indexOf('./styles/home.css');
    const notebookCssIndex = mainJsxSource.indexOf('./styles/notebook.css');
    expect(homeCssIndex).toBeGreaterThan(-1);
    expect(notebookCssIndex).toBeGreaterThan(-1);
    expect(homeCssIndex).toBeLessThan(notebookCssIndex);
  });
});

describe('the content cap, centred from a 1770px window (sketch 011 decision 16)', () => {
  test('.notebook declares a max-width over --app-notebook-content-max and --app-notebook-gutter, margin: 0 auto, and a padding reading --app-notebook-gutter', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook rule').toBeTruthy();
    expect(rule.declarations).toMatch(
      /max-width:\s*calc\(var\(--app-notebook-content-max\)\s*\+\s*2\s*\*\s*var\(--app-notebook-gutter\)\)/,
    );
    expect(rule.declarations).toMatch(/margin:\s*0 auto/);
    expect(rule.declarations).toMatch(/padding:\s*0 var\(--app-notebook-gutter\)/);
  });

  test('.notebook-body declares its gap reading --app-notebook-gutter', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-body' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook-body rule').toBeTruthy();
    expect(rule.declarations).toMatch(/gap:\s*var\(--app-notebook-gutter\)/);
  });

  test('.notebook-log declares its flex basis reading --app-notebook-log-w', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-log' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook-log rule').toBeTruthy();
    expect(rule.declarations).toMatch(/flex:\s*0 0 var\(--app-notebook-log-w\)/);
  });
});

describe('the History rail — marks paint above the line (03.5-12 Task 1, sketch 011 decision 16 last sentence)', () => {
  test('.notebook-history__nodes declares position: relative, so a later positioned sibling of the (also positioned) track paints above it', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-history__nodes' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook-history__nodes rule').toBeTruthy();
    expect(rule.declarations).toMatch(/position:\s*relative/);
  });
});

describe("the upright rail's line connects marks only (03.5-24 Task 1, G-03.5-5, upright-393.html's measured geometry)", () => {
  const uprightRules = () => rules.filter((rule) => rule.selector.startsWith('.notebook-upright'));

  test("the connector is the row's ::before, drawn ahead of the positioned link, and no ::after remains", () => {
    const connector = rules.find((rule) => rule.selector === '.notebook-upright__row:not(:last-child)::before' && rule.media === undefined);
    expect(connector, 'expected a top-level .notebook-upright__row:not(:last-child)::before rule').toBeTruthy();
    expect(connector.declarations).toMatch(/position:\s*absolute/);
    expect(rules.some((rule) => rule.selector.includes('.notebook-upright__row') && rule.selector.includes('::after'))).toBe(false);
  });

  test('the connector runs from just below the mark to the next row, every offset composed from existing tokens', () => {
    const connector = rules.find((rule) => rule.selector === '.notebook-upright__row:not(:last-child)::before');
    const top = connector.declarations.match(/top:\s*calc\(([^;]*)\);/)?.[1] ?? '';
    expect(top).toContain('var(--app-notebook-history-name-line-h)');
    expect(top).toContain('var(--app-notebook-history-mark-size)');
    expect(top).toContain('var(--gap-hair)');
    expect(connector.declarations).toMatch(/bottom:\s*calc\(-1 \* var\(--gap-s\)\)/);
    expect(connector.declarations).toMatch(/left:\s*calc\(var\(--app-notebook-history-mark-size\) \/ 2 - var\(--app-rule-row\) \/ 2\)/);
  });

  test("the link's grid aligns its items to the start, so the mark box and the title share the row's top", () => {
    const link = rules.find((rule) => rule.selector === '.notebook-upright__link' && rule.media === undefined);
    expect(link.declarations).toMatch(/align-items:\s*start/);
    expect(link.declarations).toMatch(/min-height:\s*var\(--touch-min\)/);
  });

  test('the mark box is as tall as the title line, with its mark centred in it', () => {
    const box = rules.find((rule) => rule.selector === '.notebook-upright__mark-box' && rule.media === undefined);
    expect(box, 'expected a top-level .notebook-upright__mark-box rule').toBeTruthy();
    expect(box.declarations).toMatch(/display:\s*flex/);
    expect(box.declarations).toMatch(/align-items:\s*center/);
    expect(box.declarations).toMatch(/height:\s*var\(--app-notebook-history-name-line-h\)/);
  });

  test('no z-index in any upright rule: paint order comes from tree order and positioning', () => {
    for (const rule of uprightRules()) expect(rule.declarations).not.toMatch(/z-index/);
  });
});

describe("the History rail's line runs first node to last (03.5-24 Task 3, G-03.5-5)", () => {
  test('the strip is positioned and as wide as its content, so the track and the node list share one box', () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-history__strip' && rule.media === undefined);
    expect(rule, 'expected a top-level .notebook-history__strip rule').toBeTruthy();
    expect(rule.declarations).toMatch(/position:\s*relative/);
    expect(rule.declarations).toMatch(/width:\s*max-content/);
  });

  test("the track's left is the row's padding plus half a mark, its width one node width plus one node gap per join from the entry count, and it has no right edge (261001-den)", () => {
    const rule = rules.find((rule) => rule.selector === '.notebook-history__track' && rule.media === undefined);
    expect(rule.declarations).toMatch(/left:\s*calc\(var\(--gap-xs\) \+ var\(--app-notebook-history-mark-size\) \/ 2\)/);
    expect(rule.declarations).toMatch(
      /width:\s*calc\(\(var\(--app-notebook-history-count\) - 1\) \* \(var\(--app-notebook-history-node-w\) \+ var\(--app-notebook-history-node-gap\)\)\)/,
    );
    expect(rule.declarations).not.toMatch(/(^|[\s;])right\s*:/);
  });

  test('the node list keeps the same padding the track offsets read, and no history rule carries a z-index', () => {
    const nodes = rules.find((rule) => rule.selector === '.notebook-history__nodes' && rule.media === undefined);
    expect(nodes.declarations).toMatch(/padding:\s*0 var\(--gap-xs\)/);
    for (const rule of rules.filter((rule) => rule.selector.startsWith('.notebook-history'))) {
      expect(rule.declarations).not.toMatch(/z-index/);
    }
  });
});

describe("the log's batch notes (260925-u3r, sketch 011)", () => {
  test('.notebook-log .batch-row__notes is a top-level flex column, the hairline gap, and the log group gap above', () => {
    const notesRule = rules.find((rule) => rule.selector === '.notebook-log .batch-row__notes' && rule.media === undefined);
    expect(notesRule, 'expected a top-level .notebook-log .batch-row__notes rule').toBeTruthy();
    expect(notesRule.declarations).toMatch(/display:\s*flex/);
    expect(notesRule.declarations).toMatch(/flex-direction:\s*column/);
    expect(notesRule.declarations).toMatch(/gap:\s*var\(--app-notebook-gap-hairline\)/);
    expect(notesRule.declarations).toMatch(/margin-top:\s*var\(--app-notebook-log-group-gap\)/);
  });

  test('.notebook-log .batch-row__note resets the paragraph margin so the flex gap alone spaces the notes', () => {
    const noteRule = rules.find((rule) => rule.selector === '.notebook-log .batch-row__note' && rule.media === undefined);
    expect(noteRule, 'expected a top-level .notebook-log .batch-row__note rule').toBeTruthy();
    expect(noteRule.declarations).toMatch(/margin:\s*0/);
  });
});

describe('the record pen\'s own frame, scoped to where the log genuinely is a column (03.5-13 Task 1, decisions_recorded 1)', () => {
  const logColumnSelectors = [
    '.notebook-log .batch-margin--pen',
    '.notebook-log .axis-mark__stops, .notebook-log .axis-mark__anchors',
    '.notebook-log .axis-mark__stop',
    '.notebook-log .field-row__label',
  ];

  test('each of the four log-column pen rules is found under (min-width: 1366px), and nowhere else', () => {
    for (const selector of logColumnSelectors) {
      const scoped = rules.find((rule) => rule.selector === selector && rule.media === '(min-width: 1366px)');
      expect(scoped, `expected "${selector}" under (min-width: 1366px)`).toBeTruthy();

      const topLevel = rules.find((rule) => rule.selector === selector && rule.media === undefined);
      expect(topLevel, `expected no top-level "${selector}" rule`).toBeUndefined();

      const handBack = rules.find((rule) => rule.selector === selector && rule.media === '(max-width: 1365.98px)');
      expect(handBack, `expected no (max-width: 1365.98px) "${selector}" rule`).toBeUndefined();
    }
  });

  test('the (min-width: 1366px) block declares the same narrow values as before — 216px track, the joined touch cell, and a full-width label', () => {
    const trackRule = rules.find(
      (rule) => rule.selector === '.notebook-log .axis-mark__stops, .notebook-log .axis-mark__anchors' && rule.media === '(min-width: 1366px)',
    );
    expect(trackRule.declarations).toMatch(/width:\s*var\(--sheet-track-stop-narrow\)/);

    const stopRule = rules.find((rule) => rule.selector === '.notebook-log .axis-mark__stop' && rule.media === '(min-width: 1366px)');
    expect(stopRule.declarations).toMatch(/width:\s*var\(--touch-stop-width\)/);
    expect(stopRule.declarations).toMatch(/height:\s*var\(--sheet-touch-stop-height\)/);
    expect(stopRule.declarations).toMatch(/flex-basis:\s*var\(--touch-stop-width\)/);

    const labelRule = rules.find((rule) => rule.selector === '.notebook-log .field-row__label' && rule.media === '(min-width: 1366px)');
    expect(labelRule.declarations).toMatch(/max-width:\s*100%/);

    const penRule = rules.find((rule) => rule.selector === '.notebook-log .batch-margin--pen' && rule.media === '(min-width: 1366px)');
    expect(penRule.declarations).toMatch(/max-width:\s*none/);
  });

  test('the ceremony wrap rule stays unconditional, at top level', () => {
    const rule = rules.find(
      (rule) => rule.selector === '.notebook-log .save-ceremony, .notebook-log .pen-foot__controls' && rule.media === undefined,
    );
    expect(rule, 'expected the ceremony wrap rule to stay top-level').toBeTruthy();
    expect(rule.declarations).toMatch(/flex-wrap:\s*wrap/);
  });
});

// G-03.5-6 (03.5-25): the log's churn cells stand in the boards' equal
// columns. notebook.css used to override only the cells' gap, so the grid
// kept the Sheet's content-sized track list and packed the measurements to
// the left. The cascade carries the counts: 2 from 1366 (the base rule),
// 5 from 724 to 1365.98, 2 at 723.98 and below.
describe("the log's churn cells take the boards' track list (G-03.5-6, 03.5-25)", () => {
  const cellsRule = (media) =>
    rules.find((rule) => rule.selector === '.notebook-log .batch-row__cells' && rule.media === media);

  test('the base rule, which applies from 1366, declares two equal columns', () => {
    expect(cellsRule(undefined), 'expected a top-level .notebook-log .batch-row__cells rule').toBeTruthy();
    expect(cellsRule(undefined).declarations).toMatch(/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  });

  test('the 1365.98px block declares five equal columns', () => {
    expect(cellsRule('(max-width: 1365.98px)'), 'expected a .notebook-log .batch-row__cells rule under (max-width: 1365.98px)').toBeTruthy();
    expect(cellsRule('(max-width: 1365.98px)').declarations).toMatch(/grid-template-columns:\s*repeat\(5, minmax\(0, 1fr\)\)/);
  });

  test('the 723.98px block declares two equal columns again', () => {
    expect(cellsRule('(max-width: 723.98px)'), 'expected a .notebook-log .batch-row__cells rule under (max-width: 723.98px)').toBeTruthy();
    expect(cellsRule('(max-width: 723.98px)').declarations).toMatch(/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  });
});

// G-03.5-6 (03.5-25): the log's vertical rhythm reads the boards' values in
// the log scope only (Sheet-context rules in app.css are untouched), the
// grid gap between sections is 18, and the tasting grids take their own
// column count.
describe("the log's vertical rhythm and the tasting grids (G-03.5-6, 03.5-25)", () => {
  const topLevel = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);

  test('the log section gap is the log group gap, which puts 18 between the head and the cells', () => {
    expect(topLevel('.notebook-log .batch-row').declarations).toMatch(/gap:\s*var\(--app-notebook-log-group-gap\)/);
  });

  test("the cell's label-to-value gap is the hairline and the value reads on the 20px line (decide-p10-log-figure-face)", () => {
    expect(topLevel('.notebook-log .batch-row__cell'), 'expected a top-level .notebook-log .batch-row__cell rule').toBeTruthy();
    expect(topLevel('.notebook-log .batch-row__cell').declarations).toMatch(/gap:\s*var\(--gap-hair\)/);
    expect(topLevel('.notebook-log .batch-row__cell-value').declarations).toMatch(/line-height:\s*var\(--app-notebook-pen-cue-line-h\)/);
  });

  test("the churn cells' own grid, a direct child of .batch-margin, has no top margin; the tasting grids keep the Sheet's", () => {
    const churn = topLevel('.notebook-log .batch-margin > .batch-row__cells');
    expect(churn, 'expected a top-level .notebook-log .batch-margin > .batch-row__cells rule').toBeTruthy();
    expect(churn.declarations).toMatch(/margin-top:\s*0/);
  });

  test('the tasting grids take four columns from 724 to 1365.98 and two at 723.98 and below, with no base rule of their own', () => {
    const selector = '.notebook-log .tasting-reading .batch-row__cells';
    const mid = rules.find((rule) => rule.selector === selector && rule.media === '(max-width: 1365.98px)');
    const narrow = rules.find((rule) => rule.selector === selector && rule.media === '(max-width: 723.98px)');
    expect(mid, `expected "${selector}" under (max-width: 1365.98px)`).toBeTruthy();
    expect(mid.declarations).toMatch(/grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/);
    expect(narrow, `expected "${selector}" under (max-width: 723.98px)`).toBeTruthy();
    expect(narrow.declarations).toMatch(/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(topLevel(selector)).toBeUndefined();
  });
});

// G-03.5-R2-4 (03.5-28): plan 23 made the phone band's grid align-items:
// stretch so the Version fold head fills its row (G-03.5-4), which also
// stretched the Rename and Next version forms to the full row. The grid goes
// back to the base rule's align-items, and only the Version section, the one
// grid child holding a fold head, stretches.
describe("the phone band's forms keep their content width, the Version fold head the row (G-03.5-R2-4, 03.5-28)", () => {
  const narrowRule = (selector) =>
    rules.find((rule) => rule.selector === selector && rule.media === '(max-width: 723.98px)');

  test('the 723.98px band grid is a flex column and declares no align-items, so the base rule applies', () => {
    const grid = narrowRule('.notebook-band__grid');
    expect(grid, 'expected a .notebook-band__grid rule under (max-width: 723.98px)').toBeTruthy();
    expect(grid.declarations).toMatch(/display:\s*flex/);
    expect(grid.declarations).toMatch(/flex-direction:\s*column/);
    expect(grid.declarations).not.toMatch(/align-items/);
  });

  test('the 723.98px block stretches the Version section alone', () => {
    const version = narrowRule('.notebook-version');
    expect(version, 'expected a .notebook-version rule under (max-width: 723.98px)').toBeTruthy();
    expect(version.declarations).toMatch(/align-self:\s*stretch/);
  });
});

// Quick 261002-wmy: the band's Go to batch row (sketch 011 decision 30,
// 393-phone-log.html and 723-phone-log.html) first showed below 724 only. Sketch
// 011 decision 33 (Mark, 2026-10-03: "Goto batch extends above") and decision 43
// (Mark, 2026-10-04: "yes, dots like decision 34"; quick 261004-ox9) show it
// wherever the log sits below the Sheet, below 1366. The base rule hides it from
// 1366; one rule under the 1365.98px step gives it the board's row box
// (724-1365-go-to-batch.html, as built), with grid-column 2 to sit in the band
// grid's second column under the Version section. In the phone's flex-column
// band grid-column has no effect, so the same rule serves below 724. Its two
// spans ride the fold-row control and count typography.
describe('the Go to batch row shows wherever the log sits below the Sheet, below 1366 (quick 261002-wmy; sketch 011 decisions 33 and 43, quick 261004-ox9)', () => {
  const jumpRules = rules.filter((rule) => rule.selector === '.notebook-jump');
  const jumpRule = (media) => jumpRules.find((rule) => rule.media === media);

  test('a top-level .notebook-jump rule hides the row from 1366, where the log sits beside the Sheet', () => {
    const base = jumpRule(undefined);
    expect(base, 'expected a top-level .notebook-jump rule').toBeTruthy();
    expect(base.declarations).toMatch(/display:\s*none/);
  });

  test("the 1365.98px step gives it the board's row box in the band's second column (the start alignment is the top-level rule's), every value a token or keyword", () => {
    const below = jumpRule('(max-width: 1365.98px)');
    expect(below, 'expected a .notebook-jump rule under (max-width: 1365.98px)').toBeTruthy();
    const d = below.declarations;
    expect(d).toMatch(/display:\s*flex/);
    expect(d).toMatch(/grid-column:\s*2/);
    expect(d).toMatch(/width:\s*100%/);
    expect(d).toMatch(/min-height:\s*var\(--touch-min\)/);
    expect(d).toMatch(/align-items:\s*center/);
    expect(d).not.toMatch(/justify-content/);
    expect(d).toMatch(/gap:\s*var\(--app-notebook-recipe-rail-gap\)/);
    expect(d).toMatch(/text-decoration:\s*none/);
    expect(d).toMatch(/color:\s*inherit/);
  });

  test('no .notebook-jump rule sits under the phone step; the 1365.98px rule serves the phone too', () => {
    expect(jumpRule('(max-width: 723.98px)')).toBeUndefined();
  });

  test('exactly two .notebook-jump rules declare display: none at the top level and flex under 1365.98px, so nothing shows the row from 1366', () => {
    const displaying = jumpRules.filter((rule) => /(^|[;\s])display:/.test(rule.declarations));
    expect(displaying.map((rule) => [rule.media, /display:\s*(\w+)/.exec(rule.declarations)[1]])).toEqual([
      [undefined, 'none'],
      ['(max-width: 1365.98px)', 'flex'],
    ]);
    expect(jumpRule('(min-width: 1366px)')).toBeUndefined();
  });

  test('its control word and status ride the fold-row control and count rules', () => {
    const control = rules.find((rule) => rule.selector.includes('.notebook .fold-row__control'));
    const count = rules.find((rule) => rule.selector.includes('.notebook .fold-row__count'));
    expect(control.selector).toContain('.notebook .notebook-jump__control');
    expect(count.selector).toContain('.notebook .notebook-jump__status');
  });
});

// Sketch 011 decision 34 A (Mark, 2026-10-04; brief task 9; quick 261004-igr)
// built the small info labels from 724 up; decision 41 (Mark, 2026-10-04: "32px
// at the phone, as at the wide widths"; quick 261004-ox5) brings them to 393 and
// 723, so the (min-width: 724px) block is folded into the base rules and gone.
// Decision 42 keeps the batch head's height: 32px between the date and the
// actions where they share a line, the head's own 16px where they wrap. Rows A
// of info-labels-phone.html and A2 of info-labels-batch-head.html, declaration
// for declaration.
describe('small info labels start-aligned at every width (sketch 011 decisions 34 A, 41 and 42, Mark 2026-10-04; quick 261004-ox5)', () => {
  const top = (selector) => rules.find((r) => r.selector === selector && r.media === undefined);

  test('the fold row starts its content at the left at every width; no media rule restates it', () => {
    const base = top('.notebook .fold-row');
    expect(base, 'expected a top-level .notebook .fold-row rule').toBeTruthy();
    expect(base.declarations).toMatch(/justify-content:\s*flex-start/);
    const underMedia = rules.filter((r) => r.selector === '.notebook .fold-row' && r.media !== undefined && /justify-content/.test(r.declarations));
    expect(underMedia).toEqual([]);
  });

  test('the count and the jump status carry the dot in one top-level rule, in CSS so the accessible names stay as they are', () => {
    const dotRules = rules.filter((r) => /::before/.test(r.selector) && /fold-row__count|notebook-jump__status/.test(r.selector));
    expect(dotRules).toHaveLength(1);
    const [rule] = dotRules;
    expect(rule.media).toBeUndefined();
    expect(rule.selector).toBe('.notebook .fold-row__count::before, .notebook .notebook-jump__status::before');
    expect(rule.declarations).toMatch(/content:\s*"\\00b7"/);
    expect(rule.declarations).toMatch(/margin-right:\s*var\(--app-notebook-recipe-rail-gap\)/);
  });

  test('the Go to batch row starts at the left in its top-level rule, beside display none; no other jump rule justifies', () => {
    const base = top('.notebook-jump');
    expect(base, 'expected a top-level .notebook-jump rule').toBeTruthy();
    expect(base.declarations).toMatch(/display:\s*none/);
    expect(base.declarations).toMatch(/justify-content:\s*flex-start/);
    const others = rules.filter((r) => r.selector === '.notebook-jump' && r !== base && /justify-content/.test(r.declarations));
    expect(others).toEqual([]);
  });

  test("the batch head runs the date then the actions 32px later, with the head's own 16px between lines, in one top-level rule (decision 42)", () => {
    const base = top('.notebook-log .batch-row__head');
    expect(base, 'expected a top-level .notebook-log .batch-row__head rule').toBeTruthy();
    expect(base.declarations).toMatch(/justify-content:\s*flex-start/);
    expect(base.declarations).toMatch(/column-gap:\s*var\(--gap-l\)/);
    expect(base.declarations).toMatch(/row-gap:\s*var\(--app-notebook-log-head-outer-gap\)/);
    expect(base.declarations, 'no gap shorthand: it would set both gaps').not.toMatch(/(^|[;\s])gap:/);
    const underMedia = rules.filter((r) => r.selector === '.notebook-log .batch-row__head' && r.media !== undefined);
    expect(underMedia).toEqual([]);
  });
});

// :has(.fold-row) scopes these to the head that renders the fold row; the pen
// and no-batch heads keep decision 42's rule above.
describe('the Batch fold head reads like the Tasting head (sketch 011 decision 50 A; Mark 2026-10-05)', () => {
  const HEAD = '.notebook-log .batch-row__head:has(.fold-row)';
  const top = (selector) => rules.find((r) => r.selector === selector && r.media === undefined);
  const inMedia = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  // Declarations as a normalised list, so the test pins "and nothing else".
  const decls = (rule) =>
    rule.declarations
      .split(';')
      .map((d) => d.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

  const topLevel = [
    [HEAD, ['row-gap: 0', 'align-items: center']],
    [`${HEAD} .region-name`, ['margin: 0', 'flex: 0 1 auto']],
    [`${HEAD} .fold-row`, ['width: auto']],
  ];
  const narrow = [
    [`${HEAD} .batch-row__head-lead`, ['flex: 0 0 100%']],
    [`${HEAD} .region-name`, ['flex: 1 1 auto']],
    [`${HEAD} .fold-row`, ['width: 100%']],
  ];

  test.each(topLevel)('top-level rule %s declares exactly %j', (selector, expected) => {
    const rule = top(selector);
    expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
    expect(decls(rule)).toEqual(expected);
  });

  test.each(['(max-width: 723.98px)', '(min-width: 1366px)'])('the three narrow rules sit in %s with identical declarations', (media) => {
    for (const [selector, expected] of narrow) {
      const rule = inMedia(selector, media);
      expect(rule, `expected ${selector} under ${media}`).toBeTruthy();
      expect(decls(rule)).toEqual(expected);
    }
  });

  test('each narrow rule comes after its top-level twin, so it wins at equal specificity', () => {
    for (const [selector] of narrow) {
      const twin = top(selector);
      // The lead rule has no top-level twin: it is only ever narrow.
      if (!twin) continue;
      for (const media of ['(max-width: 723.98px)', '(min-width: 1366px)']) {
        expect(rules.indexOf(inMedia(selector, media))).toBeGreaterThan(rules.indexOf(twin));
      }
    }
  });

  test('no :has(.fold-row) rule sits under (max-width: 1365.98px): from 724 to 1365 the top-level form holds', () => {
    const under = rules.filter((r) => r.media === '(max-width: 1365.98px)' && r.selector.includes(':has(.fold-row)'));
    expect(under).toEqual([]);
  });

  test("the pen and no-batch heads keep decision 42's rule, with no media twin", () => {
    const base = top('.notebook-log .batch-row__head');
    expect(base.declarations).toMatch(/row-gap:\s*var\(--app-notebook-log-head-outer-gap\)/);
    expect(rules.filter((r) => r.selector === '.notebook-log .batch-row__head' && r.media !== undefined)).toEqual([]);
  });
});

// Mark, 2026-09-27: Rename, Next version and the buttons beside them get narrower
// when hovered or clicked. Measured on the build (quick 261004-ly5): app.css's
// `button:hover, select:hover` (0,1,1) outranks these single-class rest rules
// (0,1,0) and sets border-width 2px and padding 6px on every classed App button,
// so a filled or outline action lost 26px of width on hover and while pressed
// (chrome 2 x (1 + 20) = 42 down to 2 x (2 + 6) = 16), and a link gained 12.
// The two-class hover rules below take the box back (the way .text-control:hover
// does), keeping DESIGN.md's Hover-Is-Weight Rule: the border goes to a whole
// 2px and the padding loses exactly that much.
describe('band buttons keep their resting box on hover and press (quick 261004-ly5; Mark 2026-09-27)', () => {
  const top = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);
  const ACTION_HOVER = '.notebook-action:hover, .notebook-action--outline:hover';
  const LINK_HOVER = '.notebook-link:hover';
  const CALC = /^calc\(var\((--[\w-]+)\) \+ var\((--[\w-]+)\) - var\((--[\w-]+)\)\)$/;
  const declared = (rule, property) => {
    const match = rule.declarations.match(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+);`));
    return match ? match[1].trim().replace(/\s+/g, ' ') : undefined;
  };

  test('the filled and outline actions keep their box on hover: border-plus-padding at rest equals hover, per axis', () => {
    const hover = top(ACTION_HOVER);
    expect(hover, `expected a top-level ${ACTION_HOVER} rule`).toBeTruthy();
    expect(declared(hover, 'border-width')).toBe('var(--rule-hover)');

    const hoverPadding = declared(hover, 'padding');
    expect(hoverPadding, 'expected a padding declaration on the hover rule').toBeTruthy();
    const [hoverV, hoverH] = hoverPadding.match(/calc\(.+?\)\)/g);
    const hoverVMatch = hoverV.match(CALC);
    const hoverHMatch = hoverH.match(CALC);
    expect(hoverVMatch, `expected "${hoverV}" to be calc(a + b - c)`).toBeTruthy();
    expect(hoverHMatch, `expected "${hoverH}" to be calc(a + b - c)`).toBeTruthy();

    for (const selector of ['.notebook-action', '.notebook-action--outline']) {
      const rest = top(selector);
      expect(rest, `expected a top-level ${selector} rule`).toBeTruthy();
      expect(declared(rest, 'padding')).toBe('var(--gap-s) var(--gap-m)');
      expect(declared(rest, 'border')).toMatch(/^var\(--app-rule-row\) solid /);
    }

    const px = (name) => resolveTokenPx(tokens, name);
    const restBorder = px('--app-rule-row');
    const hoverBorder = px('--rule-hover');
    const calcPx = (m) => px(m[1]) + px(m[2]) - px(m[3]);
    // vertical: 1 + 12 = 2 + 11; horizontal: 1 + 20 = 2 + 19
    expect(restBorder + px('--gap-s')).toBe(hoverBorder + calcPx(hoverVMatch));
    expect(restBorder + px('--gap-m')).toBe(hoverBorder + calcPx(hoverHMatch));
    expect([hoverVMatch[1], hoverVMatch[2], hoverVMatch[3]]).toEqual(['--gap-s', '--app-rule-row', '--rule-hover']);
    expect([hoverHMatch[1], hoverHMatch[2], hoverHMatch[3]]).toEqual(['--gap-m', '--app-rule-row', '--rule-hover']);
  });

  test('the link keeps padding 0 on hover and gets no new hover look', () => {
    const hover = top(LINK_HOVER);
    expect(hover, `expected a top-level ${LINK_HOVER} rule`).toBeTruthy();
    expect(declared(hover, 'padding')).toBe('0');
    expect(hover.declarations).not.toMatch(/border|text-decoration|font-weight|color|background/);
  });

  test('both hover rules are top-level, two simple selectors each (0,2,0, above app.css button:hover at 0,1,1), and carry no !important', () => {
    for (const selector of [ACTION_HOVER, LINK_HOVER]) {
      const rule = top(selector);
      expect(rule, `expected a top-level ${selector} rule (not inside a media block)`).toBeTruthy();
      for (const part of selector.split(', ')) {
        expect(part).toMatch(/^\.notebook-[\w-]+:hover$/);
      }
      expect(rule.declarations).not.toMatch(/!important/);
    }
    expect(rules.filter((rule) => rule.media !== undefined && /:hover/.test(rule.selector) && /notebook-(action|link)/.test(rule.selector))).toEqual([]);
  });
});

// Mark, 2026-10-11 (iPad): on Version 4, Print sheet floats above Next version and
// Show changes. Measured on the build (quick 261011-wqn): the row stretches every
// control to its 44px line; a stretched button centres its text, but the Print sheet
// link computes display block and sets its text at the top of its box. WebKit 1366
// coarse: Print sheet text top 265.44, Next version and Show changes 278.94 (13.5px).
describe("the version acts row sets Print sheet on its neighbours' baseline (quick 261011-wqn; Mark 2026-10-11)", () => {
  const top = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);
  const LINK = '.notebook-version__acts > a.notebook-link';
  const ROW = '.notebook-version__acts';
  const declarationList = (rule) =>
    rule.declarations
      .split(';')
      .map((d) => d.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

  test("the Print sheet link gets the button's own centring and nothing that sizes or moves its box", () => {
    const rule = top(LINK);
    expect(rule, `expected a top-level ${LINK} rule`).toBeTruthy();
    expect(declarationList(rule)).toEqual(['display: inline-flex', 'align-items: center']);
    expect(rule.declarations).not.toMatch(/padding|margin|min-height|height|line-height/);
  });

  test('the row declares no align-items, so it keeps flex stretch and every control keeps the 44px line as its hit area', () => {
    const row = top(ROW);
    expect(row, `expected a top-level ${ROW} rule`).toBeTruthy();
    expect(row.declarations).not.toMatch(/align-items/);
  });

  test('the link rule sits after the row rule', () => {
    const rowIndex = rules.findIndex((rule) => rule.selector === ROW && rule.media === undefined);
    const linkIndex = rules.findIndex((rule) => rule.selector === LINK && rule.media === undefined);
    expect(rowIndex).toBeGreaterThanOrEqual(0);
    expect(linkIndex).toBeGreaterThan(rowIndex);
  });
});

// At 724 Print sheet wraps onto a line of its own and measured 17px tall (WebKit 724
// coarse, quick 261011-x97's baseline). app.css's coarse floor reaches buttons, not
// anchors. Mark's 04-09 rule: a text link in a row of controls meets the 44px floor
// on a coarse pointer.
describe("the version acts row's Print sheet meets the touch floor under a coarse pointer (quick 261011-x97; Mark's 04-09 rule)", () => {
  const LINK = '.notebook-version__acts > a.notebook-link';
  const COARSE = '(pointer: coarse)';
  const appRules = readAllRules(readFileSync(path.join(STYLES_DIR, 'app.css'), 'utf8'));
  const declarationList = (rule) =>
    rule.declarations
      .split(';')
      .map((d) => d.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

  test('a (pointer: coarse) rule on the Print sheet link declares only min-height: var(--touch-min)', () => {
    const rule = rules.find((r) => r.selector === LINK && r.media === COARSE);
    expect(rule, `expected a ${COARSE} ${LINK} rule`).toBeTruthy();
    expect(declarationList(rule)).toEqual(['min-height: var(--touch-min)']);
  });

  // The condition string above is the one app.css's own button floor uses, so the link's
  // floor and the buttons' floor switch on together and read one shared token.
  test("guard: app.css's own coarse button floor reads the same condition and the same token", () => {
    const floor = appRules.find((r) => r.media !== undefined && r.selector.split(', ').includes('button') && /min-height:/.test(r.declarations));
    expect(floor, "expected app.css's media-scoped button min-height rule").toBeTruthy();
    expect(floor.media).toBe(COARSE);
    expect(declarationList(floor)).toContain('min-height: var(--touch-min)');
  });

  test('the Print sheet link has the top-level rule, then the coarse rule, and no width-keyed step', () => {
    expect(rules.filter((r) => r.selector === LINK).map((r) => r.media)).toEqual([undefined, COARSE]);
  });

  test('exactly one notebook-link rule declares min-height, the coarse Print sheet rule', () => {
    const sizing = rules.filter((r) => r.selector.includes('notebook-link') && /(?:^|[\s;])min-height:/.test(r.declarations));
    expect(sizing.map((r) => `${r.selector} @ ${r.media}`)).toEqual([`${LINK} @ ${COARSE}`]);
  });
});

describe('the ceremony fields and actions share the App control radius (sketch 011 decision 38 B; quick 261004-ly7)', () => {
  const FIELD_SELECTOR = '.notebook-field .ink-field, .notebook-field input, .notebook-field textarea';

  test.each([FIELD_SELECTOR, '.notebook-action', '.notebook-action--outline'])('the top-level "%s" rule declares border-radius: var(--app-radius-control)', (selector) => {
    const rule = rules.find((r) => r.selector === selector && r.media === undefined);
    expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
    expect(rule.declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
  });
});

// The From batch menu sits in fieldset.notebook-ceremony__batch-fieldset, outside label.notebook-field,
// so the field rule never reached it. Measured before: an ink border, no fill, 6px padding and 34.25px
// tall against Version name's 38.25px, in WebKit and Chrome at 1366. Mark, 2026-11-28: "give it the
// Style menu's border and background also".
describe("the From batch menu takes the pen's field look at every width (bug-p12-from-batch-menu-square-corners)", () => {
  const MENU_SELECTOR = '.notebook-ceremony__batch-fieldset .ink-field';
  const declarationList = (rule) =>
    rule.declarations
      .split(';')
      .map((d) => d.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

  // Mark, 2026-11-28, after his iPad look: the menu's text is ink like Version name, not pen blue.
  test("a top-level rule on the menu takes the Style menu's padding and border, the control radius, the fields' background and their ink", () => {
    const rule = rules.find((r) => r.selector === MENU_SELECTOR && r.media === undefined);
    expect(rule, `expected a top-level ${MENU_SELECTOR} rule`).toBeTruthy();
    expect(declarationList(rule)).toEqual([
      'padding: var(--app-notebook-gap-tight) var(--gap-select-chevron-room) var(--app-notebook-gap-tight) var(--app-notebook-field-pad-x)',
      'border: var(--app-rule-row) solid var(--app-divider)',
      'border-radius: var(--app-radius-control)',
      'background-color: var(--app-background)',
      'color: var(--app-text)',
    ]);
  });

  test('guard: no media block styles the menu, and none sets the radius of the field beside it', () => {
    const menuScoped = rules.filter((r) => r.media !== undefined && r.selector.includes('.notebook-ceremony__batch-fieldset'));
    for (const r of menuScoped) {
      expect(r.declarations, `${r.selector} @ ${r.media}`).not.toMatch(/(^|[;\s])(border[a-z-]*|padding[a-z-]*|background[a-z-]*):/);
    }
    const fieldScoped = rules.filter((r) => r.media !== undefined && r.selector.includes('.notebook-field .ink-field'));
    for (const r of fieldScoped) {
      expect(r.declarations, `${r.selector} @ ${r.media}`).not.toMatch(/border-radius:/);
    }
  });
});

describe('the Version details rhythm (sketch 011 decision 39 B, Mark 2026-10-04; quick 261004-ox3)', () => {
  test('the details list reads its own 8px row-gap token, not the 4px hairline, and no media block sets its gap', () => {
    expect(tokens['--app-notebook-details-gap-row']).toBe('8px');
    expect(resolveTokenPx(tokens, '--app-notebook-details-gap-row')).toBe(8);
    expect(resolveTokenPx(tokens, '--app-notebook-gap-hairline')).toBe(4);

    const rule = rules.find((r) => r.selector === '.notebook-version__details' && r.media === undefined);
    expect(rule, 'expected a top-level .notebook-version__details rule').toBeTruthy();
    expect(rule.declarations).toMatch(/row-gap:\s*var\(--app-notebook-details-gap-row\)/);
    expect(rule.declarations).not.toMatch(/--app-notebook-gap-hairline/);

    const scoped = rules.filter((r) => r.media !== undefined && r.selector.includes('.notebook-version__details'));
    for (const r of scoped) {
      expect(r.declarations, r.selector).not.toMatch(/(?:^|[\s;])(row-)?gap:/);
    }
  });
});

describe("the record pen's App skin (sketch 011 decision 29 on decision 38's one radius, decision 40; quick 261004-ox4)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declares = (rule, property, value) => {
    expect(rule, `a rule for the declaration ${property}`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean).find((d) => d.startsWith(`${property}:`));
    expect(found, `${rule.selector} declares ${property}`).toBeDefined();
    expect(found.slice(property.length + 1).trim(), `${rule.selector} ${property}`).toBe(value);
  };
  const PICKED = [".notebook-log .axis-mark__stop:has(input[type='radio']:checked)", ".notebook-log .segmented__option:has(input[type='radio']:checked)"];
  const PICKED_LIST = PICKED.join(', ');
  const PRESSED = ".notebook-log .chip-toggle[aria-pressed='true']::before";

  test('the rules, the captions and the text fields read the App tokens: divider rule colour, secondary caption, control radius and ink', () => {
    declares(find('.notebook-log *'), 'border-color', 'var(--app-divider)');
    declares(find('.notebook-log .pen-caption'), 'color', 'var(--app-text-secondary)');
    declares(find('.notebook-log .ink-field'), 'border-radius', 'var(--app-radius-control)');
    declares(find('.notebook-log .ink-field'), 'color', 'var(--app-text)');
  });

  // app.css's stacked rule has two classes and outranked the skin's one-class .notebook-log *, so this hairline stayed Sheet ink on the iPhone and iPad.
  test("the declared defect group's hairline reads the divider like every other record pen hairline (quick 261004-uo6)", () => {
    const SELECTOR = '.notebook-log .axes-grid--stacked > .defect-group--declared';
    const rule = find(SELECTOR);
    declares(rule, 'border-top-color', 'var(--app-divider)');
    expect(rule.declarations.split(';').map((d) => d.trim()).filter(Boolean)).toHaveLength(1);
    expect(rules.indexOf(rule)).toBeGreaterThan(rules.indexOf(find('.notebook-log *')));
  });

  test("the stops and segments take the one control radius on their outer corners only, and a secondary rule colour", () => {
    declares(find('.notebook-log .axis-mark__stop, .notebook-log .segmented__option'), 'border-color', 'var(--app-text-secondary)');
    const first = find('.notebook-log .axis-mark__stop:first-child, .notebook-log .segmented__option:first-child');
    declares(first, 'border-top-left-radius', 'var(--app-radius-control)');
    declares(first, 'border-bottom-left-radius', 'var(--app-radius-control)');
    const last = find('.notebook-log .axis-mark__stop:last-child, .notebook-log .segmented__option:last-child');
    declares(last, 'border-top-right-radius', 'var(--app-radius-control)');
    declares(last, 'border-bottom-right-radius', 'var(--app-radius-control)');
  });

  test("a picked stop or segment fills app blue with a white label; a defect square is a 4px rail-radius square that fills app blue when pressed", () => {
    const picked = find(PICKED_LIST);
    declares(picked, 'background', 'var(--app-blue-text)');
    declares(picked, 'border-color', 'var(--app-blue-text)');
    declares(picked, 'color', 'var(--app-background)');
    const square = find('.notebook-log .chip-toggle::before');
    declares(square, 'border-color', 'var(--app-text-secondary)');
    declares(square, 'border-radius', 'var(--app-radius-rail)');
    const pressed = find(PRESSED);
    declares(pressed, 'background', 'var(--app-blue-text)');
    declares(pressed, 'border-color', 'var(--app-blue-text)');
  });

  test("the log's own ceremony: Cancel is the outline action and Save batch the filled one, both at the control radius", () => {
    const outline = find('.notebook-log .save-ceremony button');
    declares(outline, 'border-color', 'var(--app-blue-text)');
    declares(outline, 'border-radius', 'var(--app-radius-control)');
    declares(outline, 'color', 'var(--app-blue-text)');
    declares(outline, 'background', 'none');
    const filled = find('.notebook-log .save-ceremony button:last-of-type');
    declares(filled, 'background', 'var(--app-blue-text)');
    declares(filled, 'color', 'var(--app-background)');
  });

  test("forced colours: a later rule restates the system Highlight for the three picked selectors, after the skin's picked rule", () => {
    const forced = find(`${PICKED_LIST}, ${PRESSED}`, '(forced-colors: active)');
    declares(forced, 'forced-color-adjust', 'none');
    declares(forced, 'background', 'Highlight');
    declares(forced, 'border-color', 'Highlight');
    declares(forced, 'color', 'HighlightText');
    expect(rules.indexOf(forced)).toBeGreaterThan(rules.indexOf(find(PICKED_LIST)));
    expect(rules.indexOf(forced)).toBeGreaterThan(rules.indexOf(find(PRESSED)));
  });
});

// The cue face reaches the pen's cues, the creation editor's cues and Targets (quick 261025-f8n, decide-p10-log-ladder-r2 revised-h3-r2).
const CUE_SELECTORS = '.notebook-log .axes-cue, .notebook-log .mk-cue, .notebook-log .mk-cue-targets';

describe('the group cues take their own face and their own space (sketch 011 decision 40 C, Mark 2026-10-04; quick 261004-ox4)', () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declares = (rule, property, value) => {
    expect(rule, `a rule for the declaration ${property}`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean).find((d) => d.startsWith(`${property}:`));
    expect(found, `${rule.selector} declares ${property}`).toBeDefined();
    expect(found.slice(property.length + 1).trim(), `${rule.selector} ${property}`).toBe(value);
  };

  test("--app-notebook-pen-cue-line-h is the cue's own 20px line height", () => {
    expect(resolveTokenPx(tokens, '--app-notebook-pen-cue-line-h')).toBe(20);
  });

  test("the cue reads as a heading: 14px (the meta size), weight 600, sentence case, ink, its own line height; its ink outranks the skin's caption colour", () => {
    const cue = find(CUE_SELECTORS);
    declares(cue, 'font-size', 'var(--app-size-meta)');
    declares(cue, 'font-weight', '600');
    declares(cue, 'text-transform', 'none');
    declares(cue, 'letter-spacing', '0');
    declares(cue, 'line-height', 'var(--app-notebook-pen-cue-line-h)');
    declares(cue, 'color', 'var(--app-text)');
    expect(rules.indexOf(cue)).toBeGreaterThan(rules.indexOf(find('.notebook-log .pen-caption')));
    expect(rules.indexOf(cue)).toBeGreaterThan(rules.indexOf(find('.notebook-log .axis-mark__name')));
  });

  test('the space is drawn for the stacked arrangement: 32 between groups, 12 from a cue to its items, 12 from the defects head to its cue, and 20 between every pair of axes (the grid\'s row gap, quick 261025-f8o)', () => {
    declares(find('.notebook-log .axes-grid--stacked'), 'gap', 'var(--gap-l)');
    declares(find('.notebook-log .axes-grid__group > .axis-mark'), 'margin-top', '0');
    expect(rules.some((r) => r.selector.includes(':first-of-type'))).toBe(false);
    declares(find('.notebook-log .axes-grid__group > .axes-cue'), 'margin-bottom', 'calc(var(--gap-s) - var(--gap-m))');
    declares(find('.notebook-log .axes-grid--stacked > .defects-head'), 'margin-bottom', 'calc(var(--gap-s) - var(--gap-l))');
  });

  test("the defects head's margin is scoped to the stacked grid: no bare .notebook-log .defects-head rule reaches the wide grid", () => {
    expect(rules.some((r) => r.selector === '.notebook-log .defects-head')).toBe(false);
  });

  test("the phone's coarse-pointer cue margin is retired with the caption reserve it compensated for (quick 261025-f8o): the cue's margin lives at top level alone", () => {
    expect(rules.some((r) => r.media === '(max-width: 723.98px) and (pointer: coarse)')).toBe(false);
    const cueRules = rules.filter((r) => r.selector === '.notebook-log .axes-grid__group > .axes-cue');
    expect(cueRules).toHaveLength(1);
    expect(cueRules[0].media).toBeUndefined();
  });
});

describe("the reading's four group names take the pen's cue face (sketch 011 decision 58 B2, Mark 2026-10-06; quick 261005-txg)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declares = (rule, property, value) => {
    expect(rule, `a rule for the declaration ${property}`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean).find((d) => d.startsWith(`${property}:`));
    expect(found, `${rule.selector} declares ${property}`).toBeDefined();
    expect(found.slice(property.length + 1).trim(), `${rule.selector} ${property}`).toBe(value);
  };
  const baseLabel = () =>
    rules.find((r) => !r.media && r.selector.split(',').map((x) => x.trim()).includes('.notebook-log .batch-row__group-label'));

  test('N1: the modifier carries the cue face and comes after the base label rule so it wins at equal specificity', () => {
    const cue = find('.notebook-log .batch-row__group-label--cue');
    declares(cue, 'font-size', 'var(--app-size-meta)');
    declares(cue, 'font-weight', '600');
    declares(cue, 'text-transform', 'none');
    declares(cue, 'letter-spacing', '0');
    declares(cue, 'line-height', 'var(--app-notebook-pen-cue-line-h)');
    declares(cue, 'color', 'var(--app-text)');
    expect(rules.indexOf(cue)).toBeGreaterThan(rules.indexOf(baseLabel()));
  });

  test('N2: the second problems block stands a large gap below the first, and the problems line takes no top margin inside a block', () => {
    declares(find('.notebook-log .tasting-reading__subgroup + .tasting-reading__subgroup'), 'margin-top', 'var(--gap-l)');
    declares(find('.notebook-log .tasting-reading__subgroup > .tasting-reading__problems'), 'margin-top', '0');
  });

  test('N3: the base label rule keeps the caps grey face, so Next time and the two labels under Any problems? keep theirs', () => {
    const base = baseLabel();
    declares(base, 'text-transform', 'uppercase');
    declares(base, 'color', 'var(--app-text-secondary)');
  });
});

describe('the filled action reads weight 600 on Home and in the Notebook (Mark 2026-10-05, decide-filled-action-weight; quick 261005-wgz)', () => {
  const homeRules = readAllRules(readFileSync(HOME_CSS_PATH, 'utf8'));
  const topLevel = (ruleList, selector) => ruleList.find((r) => r.selector === selector && r.media === undefined);
  const weightOf = (rule, selector) => {
    expect(rule, `a top-level ${selector} rule`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).find((d) => d.startsWith('font-weight:'));
    expect(found, `${selector} declares font-weight`).toBeDefined();
    return found.slice('font-weight:'.length).trim();
  };

  test('.notebook-action declares font-weight 600', () => {
    expect(weightOf(topLevel(rules, '.notebook-action'), '.notebook-action'), '.notebook-action font-weight').toBe('600');
  });

  test('.notebook-action and .home__action declare the same font-weight, 600, so the filled action cannot drift between them', () => {
    const notebookWeight = weightOf(topLevel(rules, '.notebook-action'), '.notebook-action');
    const homeWeight = weightOf(topLevel(homeRules, '.home__action'), '.home__action');
    expect(notebookWeight, `.notebook-action (${notebookWeight}) against .home__action (${homeWeight})`).toBe(homeWeight);
    expect(homeWeight, '.home__action font-weight').toBe('600');
  });

  describe("the pen's filled Save reads weight 600 too (Mark 2026-10-06, decide-pen-save-weight; quick 261005-x0j)", () => {
    const SAVE = '.notebook-log .save-ceremony button:last-of-type';

    test(`${SAVE} declares font-weight 600`, () => {
      expect(weightOf(topLevel(rules, SAVE), SAVE), `${SAVE} font-weight`).toBe('600');
    });

    test("the pen's Save, .notebook-action and .home__action declare the same font-weight, 600, so they cannot drift apart", () => {
      const saveWeight = weightOf(topLevel(rules, SAVE), SAVE);
      const notebookWeight = weightOf(topLevel(rules, '.notebook-action'), '.notebook-action');
      const homeWeight = weightOf(topLevel(homeRules, '.home__action'), '.home__action');
      expect(
        [saveWeight, notebookWeight, homeWeight],
        `${SAVE} (${saveWeight}), .notebook-action (${notebookWeight}), .home__action (${homeWeight})`,
      ).toEqual(['600', '600', '600']);
    });
  });

  describe("the pen's outline Cancel reads weight 600 too (Mark 2026-10-06, decide-pen-cancel-weight; quick 261006-05e)", () => {
    const PEN_BUTTON = '.notebook-log .save-ceremony button';

    test(`${PEN_BUTTON} (the outline Cancel, which the filled Save overrides) declares font-weight 600`, () => {
      expect(weightOf(topLevel(rules, PEN_BUTTON), PEN_BUTTON), `${PEN_BUTTON} font-weight`).toBe('600');
    });
  });
});

describe('the log column\'s pen types in the grotesk (sketch 013 decision 26, Mark 2026-10-22: "Grotesk while typing"; quick 261022-d3i)', () => {
  const appRules = readAllRules(readFileSync(path.join(STYLES_DIR, 'app.css'), 'utf8'));
  const declarationList = (rule) =>
    rule.declarations
      .split(';')
      .map((d) => d.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
  const LOG_FIELD = '.notebook-log .prose-field';

  test('the rule sets the face alone: no size, no colour, no style', () => {
    const rule = rules.find((r) => r.selector === LOG_FIELD && r.media === undefined);
    expect(rule, `a top-level rule for ${LOG_FIELD}`).toBeDefined();
    expect(declarationList(rule)).toEqual(['font-family: var(--face-grotesk)']);
  });

  test("the Sheet's .prose-field keeps the text face and pen blue; the log column's rule is the only .prose-field face in notebook.css", () => {
    const sheet = appRules.find((r) => r.selector === '.prose-field' && r.media === undefined);
    expect(sheet, 'app.css .prose-field').toBeDefined();
    const declarations = declarationList(sheet);
    expect(declarations).toContain('font-family: var(--face-text)');
    expect(declarations).toContain('color: var(--sheet-pen-blue)');
    const faceRules = rules.filter((r) => r.selector.includes('.prose-field') && /(?:^|;)\s*font-family:/.test(r.declarations));
    expect(faceRules.map((r) => r.selector)).toEqual([LOG_FIELD]);
  });

  test('no ::placeholder rule declares a face, so the placeholder inherits its field\'s, as an ink field\'s does', () => {
    const placeholders = [...appRules, ...rules].filter((r) => r.selector.includes('::placeholder'));
    expect(placeholders.length).toBeGreaterThan(0);
    for (const r of placeholders) {
      expect(r.declarations, r.selector).not.toMatch(/font-family\s*:/);
    }
  });
});

// The log column's ladder (quick 261025-f8n; .impeccable/proposals/2026-10-21-log-column-ladder.md; decide-p10-log-ladder-r2
// revised-h3-r2, decide-p10-caption-level, decide-p10-card-head, decide-p10-log-figure-face). Task 1: the creation editor and
// the log-wide faces; the pens' and the reading's rules are pinned below.
describe("the log's ladder: region names, the one caption face and the creation editor (quick 261025-f8n)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declares = (rule, property, value) => {
    expect(rule, `a rule for the declaration ${property}`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean).find((d) => d.startsWith(`${property}:`));
    expect(found, `${rule.selector} declares ${property}`).toBeDefined();
    expect(found.slice(property.length + 1).trim(), `${rule.selector} ${property}`).toBe(value);
  };

  test('L1: the log region names read 14 in their own rule, the rest of the face unchanged; the group label keeps 12', () => {
    const region = find('.notebook-log .batch-row .region-name, .notebook-log .tasting-reading .region-name');
    declares(region, 'font-family', 'var(--face-grotesk)');
    declares(region, 'font-size', 'var(--app-size-meta)');
    declares(region, 'font-weight', '600');
    declares(region, 'letter-spacing', 'var(--app-tracking-label)');
    declares(region, 'text-transform', 'uppercase');
    declares(region, 'color', 'var(--app-text-secondary)');
    declares(find('.notebook-log .batch-row__group-label'), 'font-size', 'var(--app-size-label)');
  });

  test('L3: the caption skin carries weight 600 and the label tracking; the axis name takes the same face', () => {
    const caption = find('.notebook-log .pen-caption');
    declares(caption, 'font-weight', '600');
    declares(caption, 'letter-spacing', 'var(--app-tracking-label)');
    declares(caption, 'color', 'var(--app-text-secondary)');
    const axis = find('.notebook-log .axis-mark__name');
    declares(axis, 'font-weight', '600');
    declares(axis, 'letter-spacing', 'var(--app-tracking-label)');
    declares(axis, 'color', 'var(--app-text-secondary)');
  });

  test('the creation editor takes the spacing scale: 32 above a cue after a group, 6 under it, 12 to a card; the first cue and Targets keep their place', () => {
    declares(find('.notebook .mk-cue'), 'margin', 'var(--gap-m) 0 calc(var(--gap-xs) - var(--gap-s))');
    declares(find('.notebook .mk-body > .mk-cue:first-child'), 'margin-top', '0');
    declares(find('.notebook .mk-cue + .mk-card'), 'margin-top', 'calc(var(--gap-s) - var(--gap-xs))');
    declares(find('.notebook .mk-cue-targets'), 'margin', '0');
  });

  test('L4: the core names read as content, 14 on the 20px line', () => {
    const core = find('.notebook .mk-core');
    declares(core, 'font-size', 'var(--app-size-meta)');
    declares(core, 'line-height', 'var(--app-notebook-pen-cue-line-h)');
    declares(core, 'color', 'var(--app-text)');
  });

  test("the card has no head: Name and remove share the caption row, 12 apart, bottoms aligned (decide-p10-card-head)", () => {
    expect(rules.some((r) => r.selector.includes('mk-card__head'))).toBe(false);
    const row = find('.notebook .mk-caprow');
    declares(row, 'display', 'flex');
    declares(row, 'align-items', 'flex-end');
    declares(row, 'column-gap', 'var(--gap-s)');
    declares(find('.notebook .mk-caprow .notebook-field'), 'flex', '1 1 auto');
  });
});

// The pens' and the reading's content faces (quick 261025-f8n, Task 2): a figure is content at 14/400 on the 20px line
// (decide-p10-log-figure-face), a picked problem is content in the grotesk, not the hand (decide-p10-picked-option-face), and the
// hand shows at its 1.25rem floor in the log.
describe("the log's content faces: figures, picked problems and the hand (quick 261025-f8n)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declares = (rule, property, value) => {
    expect(rule, `a rule for the declaration ${property}`).toBeDefined();
    const found = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean).find((d) => d.startsWith(`${property}:`));
    expect(found, `${rule.selector} declares ${property}`).toBeDefined();
    expect(found.slice(property.length + 1).trim(), `${rule.selector} ${property}`).toBe(value);
  };

  test('a reading cell value is 14 / 400 on the 20px line with tabular numerals', () => {
    const value = find('.notebook-log .batch-row__cell-value');
    declares(value, 'font-size', 'var(--app-size-meta)');
    declares(value, 'font-weight', '400');
    declares(value, 'line-height', 'var(--app-notebook-pen-cue-line-h)');
    declares(value, 'color', 'var(--app-text)');
    declares(value, 'font-variant-numeric', 'tabular-nums');
  });

  test('a picked problem is grotesk content: 14 / 400, the 20px line, App text', () => {
    const problems = find('.notebook-log .tasting-reading__problems');
    declares(problems, 'font-family', 'var(--face-grotesk)');
    declares(problems, 'font-size', 'var(--app-size-meta)');
    declares(problems, 'font-weight', '400');
    declares(problems, 'line-height', 'var(--app-notebook-pen-cue-line-h)');
    declares(problems, 'color', 'var(--app-text)');
  });

  test('the hand shows at its 1.25rem floor in the log', () => {
    declares(find('.notebook-log .app-hand'), 'font-size', 'var(--size-hand-min)');
  });

  test('the 20px log value-size token is retired: nothing reads it', () => {
    const retired = '--app-notebook-log-' + 'value-size';
    expect(notebookCssSource).not.toContain(retired);
    expect(readFileSync(TOKENS_CSS_PATH, 'utf8')).not.toContain(retired);
  });
});

// The record pen's rhythm (quick 261025-f8o): the 2026-10-22 change set of
// .impeccable/proposals/2026-10-22-batch-route-layout.md, items 1 to 9, with Mark's
// answers of 2026-10-24 (decide-p10-pen-caption-align flex-end,
// decide-p10-at-draw-caption caption, decide-p10-control-text-size-r2 both 14,
// decide-p10-reading-head-interval 18). The caption reserve that added accidental
// dead bands is gone in the log; four steps (6, 12, 20, 32) and 18 under each head
// carry the grouping.
describe("the record pen's rhythm, the 2026-10-22 change set (Mark 2026-10-24; quick 261025-f8o)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declared = (rule) => {
    expect(rule, 'expected the rule to exist').toBeDefined();
    return Object.fromEntries(
      rule.declarations
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]),
    );
  };
  const HEAD_RULE = '.notebook-log .batch-margin--pen .axis-mark__head, .notebook-log .batch-margin--pen .segmented-field__head';
  const CLEAR_RULE = '.notebook-log .axis-mark__clear, .notebook-log .segmented-field__clear';
  const CLEAR_AFTER = '.notebook-log .axis-mark__clear::after, .notebook-log .segmented-field__clear::after';

  test('every axis head and segmented head in the pen is one 20px line, captions at its foot (decide-p10-pen-caption-align flex-end)', () => {
    expect(declared(find(HEAD_RULE))).toEqual({
      'min-height': 'var(--app-notebook-pen-cue-line-h)',
      'align-items': 'flex-end',
    });
  });

  test("the creation editor's Kind control keeps its head: no rule naming .segmented-field__head outside the pen declares a min-height", () => {
    for (const rule of rules.filter((r) => r.selector.includes('.segmented-field__head') && !r.selector.includes('.batch-margin--pen'))) {
      expect(declared(rule), rule.selector).not.toHaveProperty('min-height');
    }
  });

  test('Clear is a box no taller than its word and its target is an overflowing ::after: the text-control minimum at a fine pointer, the touch floor under a coarse one', () => {
    expect(declared(find(CLEAR_RULE))).toEqual({ 'min-height': '0', position: 'relative' });
    expect(declared(find(CLEAR_AFTER))).toEqual({
      content: "''",
      position: 'absolute',
      left: 'calc(-1 * var(--gap-xs))',
      right: 'calc(-1 * var(--gap-xs))',
      top: '50%',
      transform: 'translateY(-50%)',
      height: 'var(--sheet-text-control-min)',
    });
    expect(declared(find(CLEAR_AFTER, '(pointer: coarse)'))).toEqual({ height: 'var(--touch-min)' });
  });

  test("At draw and From freezer: 12 under the note's rule, 12 under the cue, the caption its own 6 to the options (items 4, 5, 7)", () => {
    expect(declared(find('.notebook-log .mo-group .segmented-field__head'))['margin-bottom']).toBe('var(--gap-s)');
    expect(declared(find('.notebook-log .note-block + .mo-group, .notebook-log .batch-margin__field + .mo-group'))).toEqual({
      'margin-top': 'var(--gap-s)',
      'padding-top': '0',
      'border-top': '0',
    });
    expect(declared(find('.notebook-log .mo-group > .segmented-field__caption'))).toEqual({ 'margin-bottom': 'var(--gap-xs)' });
  });

  test('item 1: no field-row caption reserves a second line in the log', () => {
    expect(declared(find('.notebook-log .field-row .pen-caption:not(.segmented-field__caption)'))).toEqual({ 'min-height': '0' });
  });

  test('item 2: 12 between fields, whatever component draws them; the next-time field keeps its 32 and comes later', () => {
    expect(declared(find('.notebook-log .batch-margin--pen .field-row__label'))).toEqual({ 'margin-bottom': '0' });
    expect(declared(find('.notebook-log .batch-margin__field'))).toEqual({ 'margin-top': 'var(--gap-s)', gap: '0' });
    expect(declared(find('.notebook-log .batch-margin__field--next-time'))).toEqual({ 'margin-top': 'var(--gap-l)' });
    expect(rules.indexOf(find('.notebook-log .batch-margin__field--next-time'))).toBeGreaterThan(
      rules.indexOf(find('.notebook-log .batch-margin__field')),
    );
    expect(declared(find('.notebook-log .note-block'))).toEqual({
      'margin-top': 'var(--gap-s)',
      'padding-bottom': '0',
      'margin-bottom': 'var(--gap-s)',
    });
    expect(declared(find('.notebook-log .segmented-field + .segmented-field'))).toEqual({ 'margin-top': 'var(--gap-s)' });
  });

  test('item 3: the grid\'s 20px row gap is the one 20 between axes; no axis adds its own top margin', () => {
    expect(declared(find('.notebook-log .axes-grid__group > .axis-mark'))).toEqual({ 'margin-top': '0' });
  });

  test('item 6 and decide-p10-reading-head-interval: a head gives 18 to its first row, the Tasting head in the pen and in the reading', () => {
    expect(declared(find('.notebook-log .batch-margin--pen .batch-row__head--tasting'))['margin-bottom']).toBe('var(--app-notebook-log-group-gap)');
    expect(declared(find('.notebook-log .tasting-reading .tasting-reading__conditions:first-child'))).toEqual({
      'margin-top': 'var(--app-notebook-log-group-gap)',
    });
  });

  test("the pen's choice controls read one size, the content size 14 (decide-p10-control-text-size-r2): option words up from 13, stop digits down from 15", () => {
    const CONTROLS = '.notebook-log .batch-margin--pen .axis-mark__stop, .notebook-log .batch-margin--pen .segmented__option';
    expect(declared(find(CONTROLS))).toEqual({ 'font-size': 'var(--app-size-meta)' });
    const sizing = rules.filter((r) => /\.segmented__option|\.axis-mark__stop/.test(r.selector) && /(^|;)\s*font-size:/.test(r.declarations));
    expect(sizing.map((r) => r.selector)).toEqual([CONTROLS]);
    expect(sizing[0].media).toBeUndefined();
    expect(tokens['--app-size-meta']).toBe('0.875rem');
  });

  test("the app's own control size is untouched: app.css's .segmented__option still declares the Control size", () => {
    const appRules = readAllRules(readFileSync(path.join(STYLES_DIR, 'app.css'), 'utf8'));
    const option = appRules.find((r) => r.selector === '.segmented__option' && r.media === undefined);
    expect(declared(option)['font-size']).toBe('var(--sheet-type-control)');
  });
});

// Tasting a region, a peer of Batch (Mark, 2026-10-25; decide-p10-tasting-gate; quick
// 261025-f8p): the pen's two heads are one 44 row in one grammar; the Tasting head carries
// the region seam above it and the 18 under it; the head classes it replaced are gone.
describe("the record pen's Tasting head, a peer of the Batch head (quick 261025-f8p)", () => {
  const find = (selector, media) => rules.find((r) => r.selector === selector && r.media === media);
  const declared = (rule) => {
    expect(rule, 'expected the rule to exist').toBeDefined();
    return Object.fromEntries(
      rule.declarations
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]),
    );
  };

  test('the two pen heads are one touch-floor row, centred', () => {
    const both = '.notebook-log .batch-row:has(.batch-margin--pen) > .batch-row__head, .notebook-log .batch-margin--pen .batch-row__head';
    expect(declared(find(both))).toEqual({ 'min-height': 'var(--touch-min)', 'align-items': 'center' });
  });

  test('the Tasting head carries the region seam above (20, the row hairline in the divider colour, 20) and 18 under', () => {
    expect(declared(find('.notebook-log .batch-margin--pen .batch-row__head--tasting'))).toEqual({
      'margin-top': 'var(--gap-m)',
      'padding-top': 'var(--gap-m)',
      'border-top': 'var(--app-rule-row) solid var(--app-divider)',
      'margin-bottom': 'var(--app-notebook-log-group-gap)',
    });
  });

  test("the acts sit flush right with the buttons' inherited top margin off, so the head row is the decided 44", () => {
    expect(declared(find('.notebook-log .batch-margin--pen .batch-row__head-acts'))).toEqual({ 'margin-left': 'auto' });
    expect(declared(find('.notebook-log .batch-margin--pen .batch-row__head-acts button'))).toEqual({ 'margin-top': '0' });
  });

  test('no rule in notebook.css or app.css names the retired head or seam classes', () => {
    const appSource = readFileSync(path.join(STYLES_DIR, 'app.css'), 'utf8');
    for (const source of [notebookCssSource, appSource]) {
      expect(source).not.toMatch(/\.tasting-head/);
      expect(source).not.toMatch(/\.mo-end/);
    }
  });
});

// A read-only step in the printed treatment (decision 014 2, sketch 014
// CONTRACT section 7, plan 11-04): the tag value's underline lives here (app.css
// declares underline only on .text-control and a), and the purpose and aside
// read upright, scoped so the table's estimate flag and the open pen step's
// chips of fields keep their box.
// bug-p11-target-required-under-wrong-field (Mark's List, fix, 2026-10-27): a
// refused Save renders a one-sided chip's message as .field-error, so the three
// chip-placement selectors must name it beside .field-requirement or the error
// falls to the grid's first column under the filled label.
describe('a target chip places its refused message under its own field', () => {
  const chip = '.notebook .mk-step > .method-step__body > .method-step__targets > .target-chip';
  const both = ':is(.field-requirement, .field-error)';
  const has = (selector) => rules.some((rule) => rule.selector === selector && rule.media === undefined);

  test('the label column, the value column and the second row name both message classes', () => {
    expect(has(`${chip} > .target-chip__label-field, ${chip} > .target-chip__label-field + ${both}`)).toBe(true);
    expect(has(`${chip} > .target-chip__value-field, ${chip} > .target-chip__value-field + ${both}`)).toBe(true);
    expect(has(`${chip} > ${both}`)).toBe(true);
    expect(rules.some((rule) => /target-chip > \.field-requirement\s*$/.test(rule.selector))).toBe(false);
  });
});

// look-p12-pen-target-required (Mark approved 2026-11-23): the version pen's open-step chip is
// the creation editor's two-row grid, copied from pen-target-required.html's four drawn rules
// (sketch 016 CONTRACT section 13, README decision 44). The columns flow in markup order and
// Required stands on the second row, under the field it follows.
describe("the version pen's open-step chip is the creation editor's grid (look-p12-pen-target-required)", () => {
  const chip = '.notebook .method-step__open-fields .target-chip';
  const find = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);

  test('the chip is an inline grid whose columns flow in markup order', () => {
    const rule = find(chip);
    expect(rule, 'expected the chip rule').toBeTruthy();
    expect(rule.declarations).toMatch(/display:\s*inline-grid/);
    expect(rule.declarations).toMatch(/grid-auto-flow:\s*column/);
    expect(rule.declarations).toMatch(/justify-content:\s*start/);
    expect(rule.declarations).toMatch(/column-gap:\s*var\(--gap-hair\)/);
  });

  test('every child stands on row 1', () => {
    const rule = find(`${chip} > *`);
    expect(rule, 'expected the children rule').toBeTruthy();
    expect(rule.declarations).toMatch(/grid-row:\s*1/);
  });

  test('the struck value centres against the fields', () => {
    const rule = find(`${chip} > .struck-value`);
    expect(rule, 'expected the struck value rule').toBeTruthy();
    expect(rule.declarations).toMatch(/align-self:\s*center/);
  });

  test('Required stands on row 2', () => {
    const rule = find(`${chip} > .field-error`);
    expect(rule, 'expected the error rule').toBeTruthy();
    expect(rule.declarations).toMatch(/grid-row:\s*2/);
  });
});

// look-p12-picker-after-row (Mark approved 2026-11-23): the picker is a row of the ingredient
// table, drawn by the board's two rules from picker-after-row.html (sketch 016 CONTRACT section
// 13), plus one rule that keeps the built picker's fields start-aligned inside the table.
describe("the ingredient picker's row is drawn as picker-after-row.html draws it (look-p12-picker-after-row)", () => {
  const pick = '.notebook .ingredient-table tr.ingredient-table__pick';
  const find = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);

  test('the row is a block with the gap under it', () => {
    const rule = find(pick);
    expect(rule, 'expected the picker row rule').toBeTruthy();
    expect(rule.declarations).toMatch(/display:\s*block/);
    expect(rule.declarations).toMatch(/padding:\s*0 0 var\(--gap-s\)/);
  });

  test('its one cell is a block with no padding and no border', () => {
    const rule = find(`${pick} > td`);
    expect(rule, 'expected the picker cell rule').toBeTruthy();
    expect(rule.declarations).toMatch(/display:\s*block/);
    expect(rule.declarations).toMatch(/padding:\s*0/);
    expect(rule.declarations).toMatch(/border:\s*0/);
  });

  test("the picker's fields keep the built start alignment the table's grams rule would take", () => {
    const rule = find('.notebook .ingredient-table__pick .ink-field');
    expect(rule, 'expected the picker fields rule').toBeTruthy();
    expect(rule.declarations).toMatch(/text-align:\s*start/);
  });
});

describe('a read-only step reads as the Sheet prints it (plan 11-04)', () => {
  const find = (selector) => rules.find((rule) => rule.selector === selector && rule.media === undefined);

  test('the tag value is bold and underlined at the print offset, under the --tags modifier only', () => {
    const rule = find('.notebook .method-step__targets--tags .target-chip__value');
    expect(rule, 'expected the tag value rule').toBeTruthy();
    expect(rule.declarations).toMatch(/text-decoration:\s*underline/);
    expect(rule.declarations).toMatch(/text-underline-offset:\s*var\(--sheet-print-tag-underline-offset\)/);
    expect(rules.some((r) => r.selector === '.notebook .target-chip__value')).toBe(false);
  });

  test('the chip loses its box only inside the tag row', () => {
    const rule = find('.notebook .method-step__targets--tags .target-chip');
    expect(rule.declarations).toMatch(/border:\s*0/);
    expect(rule.declarations).toMatch(/padding:\s*0/);
  });

  test('the purpose and aside read upright, as direct children of the step body', () => {
    const rule = find('.notebook .method-step__body > .method-step__purpose, .notebook .method-step__body > .method-step__aside');
    expect(rule, 'expected the upright rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-style:\s*normal/);
  });
});
