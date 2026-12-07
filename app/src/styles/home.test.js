// home.css's own token-discipline contract (The Sprinkles Jar, route.md,
// 260918-gha). binder.test.js and cross-cutting.test.js read app.css
// and tokens.css as TEXT — they never read home.css, which
// is what lets home.css carry a radius, a fill and a transition (route.md
// § 1: the no-motion/no-shadow/no-radius binder does not cross the paper
// frame) — and it is also why this file has to exist, or the token
// discipline goes unenforced on the new stylesheet.
//
// Same no-layout-engine caveat as binder.test.js and cross-cutting.test.js:
// this suite runs under Vitest's default `node` environment and reads the
// source AS TEXT. It cannot prove a pixel rendered; that stays a real-
// browser human check.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { readAllRules } from './css-source.js';

const STYLES_DIR = path.dirname(fileURLToPath(import.meta.url));
const HOME_CSS_PATH = path.join(STYLES_DIR, 'home.css');
const MAIN_JSX_PATH = path.join(STYLES_DIR, '..', 'main.jsx');
const RECIPE_LIST_JSX_PATH = path.join(STYLES_DIR, '..', 'ui', 'RecipeList.jsx');

const homeCssSource = readFileSync(HOME_CSS_PATH, 'utf8');
const mainJsxSource = readFileSync(MAIN_JSX_PATH, 'utf8');
const recipeListJsxSource = readFileSync(RECIPE_LIST_JSX_PATH, 'utf8');

// readAllRules runs assertNoAtRules for us: a non-media at-rule, or an
// at-rule nested inside the one top-level @media block, throws here at
// import time rather than being silently mis-parsed.
const rules = readAllRules(homeCssSource);

describe('home.css — no visual literal, every value a var() read (GUARD-05)', () => {
  test('no declaration contains a hex colour', () => {
    expect(homeCssSource).not.toMatch(/:[^;{}]*#[0-9a-fA-F]{3,8}/);
  });

  test('no declaration contains a bare px value', () => {
    for (const rule of rules) {
      expect(rule.declarations).not.toMatch(/:\s*-?\d+(?:\.\d+)?px/);
    }
  });

  test('every rule is scoped under the .home root class, with no exception (gap 3: the shell paints the App ground for every route now, not just this one)', () => {
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(rule.selector.startsWith('.home'), `expected "${rule.selector}" to be scoped under .home`).toBe(true);
    }
  });

  test('home.css carries exactly three named @media steps, in file order — the 1099.98px lead-and-row step, the 759.98px step-down, then the coarse-pointer name-link floor, and no fourth (css-source.js parses one level of nesting)', () => {
    const mediaConditions = [...new Set(rules.filter((rule) => rule.media !== undefined).map((rule) => rule.media))];
    expect(mediaConditions).toEqual(['(max-width: 1099.98px)', '(max-width: 759.98px)', '(pointer: coarse)']);
  });

  // G-03.5-4b (03.5-22; Mark, 2026-09-29: taller links). The name links are
  // classless inline anchors, and min-height does nothing on an inline box,
  // so the floor needs inline-flex beside it. Under a coarse pointer only.
  test('under a coarse pointer the name links are inline-flex boxes with the --touch-min floor (G-03.5-4b)', () => {
    const rule = rules.find((r) => r.media === '(pointer: coarse)' && r.selector.includes('.home__name a'));
    expect(rule, 'expected a rule for the name links under (pointer: coarse)').toBeTruthy();
    expect(rule.selector).toContain('.home__lead-name a');
    expect(rule.declarations).toMatch(/display:\s*inline-flex/);
    expect(rule.declarations).toMatch(/align-items:\s*center/);
    expect(rule.declarations).toMatch(/min-height:\s*var\(--touch-min\)/);
    // The floor is coarse-only: no unscoped rule may carry it.
    const unscoped = rules.filter((r) => r.media === undefined && /a$/.test(r.selector) && /min-height/.test(r.declarations));
    expect(unscoped).toEqual([]);
  });

  test('the 1099.98px step stacks the lead and hides its rod (G-03.4-6)', () => {
    const stackedLeadRule = rules.find((rule) => rule.selector === '.home__lead' && rule.media === '(max-width: 1099.98px)');
    const hiddenRailRule = rules.find((rule) => rule.selector === '.home__lead .home__rail' && rule.media === '(max-width: 1099.98px)');
    expect(stackedLeadRule, 'expected a .home__lead rule under the 1099.98px condition').toBeTruthy();
    expect(hiddenRailRule, 'expected a .home__lead .home__rail rule under the 1099.98px condition').toBeTruthy();
    expect(stackedLeadRule.declarations).toMatch(/flex-direction:\s*column/);
    expect(hiddenRailRule.declarations).toMatch(/display:\s*none/);
  });

  test('.home__lead-name wraps rather than spills (G-03.4-6)', () => {
    const leadNameRule = rules.find((rule) => rule.selector === '.home__lead-name');
    expect(leadNameRule, 'expected a .home__lead-name rule').toBeTruthy();
    expect(leadNameRule.declarations).toMatch(/overflow-wrap:\s*anywhere/);
  });

  test("the 1099.98px step declares no rule for the stacked lead's actions — a deliberate decision, not an oversight (G-03.4-6)", () => {
    const mediaRules = rules.filter((rule) => rule.media === '(max-width: 1099.98px)');
    const actionsRule = mediaRules.find((rule) => rule.selector.includes('actions'));
    expect(actionsRule).toBeUndefined();
  });

  test('the rows take the stacked template at the same 1099.98px step, so the fixed standing and tally tracks that overflowed the page are gone in this band (G-03.4-6)', () => {
    const mediaRowRule = rules.find((rule) => rule.selector === '.home__row' && rule.media === '(max-width: 1099.98px)');
    expect(mediaRowRule, 'expected a .home__row rule under the 1099.98px condition').toBeTruthy();
    expect(mediaRowRule.declarations).toMatch(/grid-template-areas:[^;]*standing/);
    expect(mediaRowRule.declarations).toMatch(/grid-template-areas:[^;]*tally/);
    expect(mediaRowRule.declarations).toMatch(/grid-template-areas:[^;]*actions/);
    expect(mediaRowRule.declarations).not.toMatch(/var\(--app-col-standing\)/);
    expect(mediaRowRule.declarations).not.toMatch(/var\(--app-col-tally\)/);
  });

  test('OWN-WORLD is one grotesk (route.md § 3): the title and the recipe name read --face-grotesk, never --face-text', () => {
    const titleRule = rules.find((rule) => rule.selector === '.home__title');
    const nameRule = rules.find((rule) => rule.selector === '.home__name');
    const leadNameRule = rules.find((rule) => rule.selector === '.home__lead-name');
    expect(titleRule, 'expected a .home__title rule').toBeTruthy();
    expect(nameRule, 'expected a .home__name rule').toBeTruthy();
    expect(leadNameRule, 'expected a .home__lead-name rule').toBeTruthy();
    expect(titleRule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
    expect(nameRule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
    expect(leadNameRule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
  });

  test('no rule in home.css declares the text face or the hand face — the hand is a role class in app.css, plan 02 (D-18)', () => {
    const textOrHandFaceRules = rules.filter((rule) => /font-family:\s*var\(--face-(text|hand)\)/.test(rule.declarations));
    expect(textOrHandFaceRules).toEqual([]);
  });

  test("RecipeList.jsx's source carries the hand role class exactly once, so plan 02's rule has exactly one renderer (D-18, D-20)", () => {
    const matches = recipeListJsxSource.match(/\bapp-hand\b/g) ?? [];
    expect(matches).toHaveLength(1);
  });

  test('the filled and secondary actions each carry a single-class selector that can outrank the rewritten visited rule (gap 4)', () => {
    const actionRule = rules.find((rule) => rule.selector === '.home__action');
    const secondaryRule = rules.find((rule) => rule.selector === '.home__action--secondary');
    expect(actionRule, 'expected a .home__action rule').toBeTruthy();
    expect(secondaryRule, 'expected a .home__action--secondary rule').toBeTruthy();
    expect(actionRule.declarations).toMatch(/background:\s*var\(--app-blue-text\)/);
    expect(actionRule.declarations).toMatch(/color:\s*var\(--app-background\)/);
    expect(secondaryRule.declarations).toMatch(/color:\s*var\(--app-blue-text\)/);
    expect(actionRule.declarations).toMatch(/box-sizing:\s*border-box/);
  });

  test('the row\'s rail and tally read a destination accent token, never a per-recipe custom property (D-11, 03.4-04 Task 2)', () => {
    const railRule = rules.find((rule) => rule.selector === '.home__rail');
    const tallyMarkRule = rules.find((rule) => rule.selector === '.home__tally-mark');
    expect(railRule, 'expected a .home__rail rule').toBeTruthy();
    expect(tallyMarkRule, 'expected a .home__tally-mark rule').toBeTruthy();
    expect(railRule.declarations).toMatch(/var\(--app-notebook\)/);
    expect(tallyMarkRule.declarations).toMatch(/var\(--app-notebook\)/);
    expect(railRule.declarations).not.toMatch(/var\(--c\)/);
    expect(tallyMarkRule.declarations).not.toMatch(/var\(--c\)/);
  });

  test("the row's desktop template reads the board's standing and tally columns (gap 6)", () => {
    const rowRule = rules.find((rule) => rule.selector === '.home__row' && rule.media === undefined);
    expect(rowRule, 'expected a top-level .home__row rule').toBeTruthy();
    expect(rowRule.declarations).toMatch(/grid-template-columns:[^;]*var\(--app-col-standing\)/);
    expect(rowRule.declarations).toMatch(/grid-template-columns:[^;]*var\(--app-col-tally\)/);
  });

  test('a .home__standing rule exists and reads the App meta size (gap 6)', () => {
    const standingRule = rules.find((rule) => rule.selector === '.home__standing');
    expect(standingRule, 'expected a .home__standing rule').toBeTruthy();
    expect(standingRule.declarations).toMatch(/font-size:\s*var\(--app-size-meta\)/);
  });

  test("the media-scoped .home__row rule's areas still name the standing area and no longer name the rail or tally areas (G-03.4-6b)", () => {
    const mediaRowRule = rules.find(
      (rule) => rule.selector === '.home__row' && rule.media === '(max-width: 759.98px)',
    );
    expect(mediaRowRule, 'expected a media-scoped .home__row rule').toBeTruthy();
    expect(mediaRowRule.declarations).toMatch(/grid-template-areas:[^;]*standing/);
    expect(mediaRowRule.declarations).not.toMatch(/grid-template-areas:[^;]*rail/);
    expect(mediaRowRule.declarations).not.toMatch(/grid-template-areas:[^;]*tally/);
  });

  test('the phone-width row hides its rod, its tally and its secondary action, each scoped under .home__row so the lead is untouched (G-03.4-6b, rulings 6.2 and 7.3)', () => {
    const hiddenRailRule = rules.find(
      (rule) => rule.selector === '.home__row .home__rail' && rule.media === '(max-width: 759.98px)',
    );
    const hiddenTallyRule = rules.find(
      (rule) => rule.selector === '.home__row .home__meta' && rule.media === '(max-width: 759.98px)',
    );
    const hiddenSecondaryRule = rules.find(
      (rule) => rule.selector === '.home__row .home__action--secondary' && rule.media === '(max-width: 759.98px)',
    );
    expect(hiddenRailRule, 'expected a .home__row .home__rail rule under the 759.98px condition').toBeTruthy();
    expect(hiddenTallyRule, 'expected a .home__row .home__meta rule under the 759.98px condition').toBeTruthy();
    expect(hiddenSecondaryRule, 'expected a .home__row .home__action--secondary rule under the 759.98px condition').toBeTruthy();
    expect(hiddenRailRule.declarations).toMatch(/display:\s*none/);
    expect(hiddenTallyRule.declarations).toMatch(/display:\s*none/);
    expect(hiddenSecondaryRule.declarations).toMatch(/display:\s*none/);
  });

  test("no rule under the 759.98px condition hides a bare .home__action--secondary — every hide is row-scoped, so the lead's second action cannot be lost by a later widening of the selector (G-03.4-6b)", () => {
    const bareSecondaryHide = rules.find(
      (rule) => rule.selector === '.home__action--secondary' && rule.media === '(max-width: 759.98px)',
    );
    expect(bareSecondaryHide).toBeUndefined();
  });

  test('.home__lead is a bordered, radiused block (gap 5)', () => {
    const leadRule = rules.find((rule) => rule.selector === '.home__lead' && rule.media === undefined);
    expect(leadRule, 'expected a top-level .home__lead rule').toBeTruthy();
    expect(leadRule.declarations).toMatch(/border:\s*var\(--app-rule-row\)\s*solid\s*var\(--app-text\)/);
    expect(leadRule.declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
  });

  test('.home__action reads the one App control radius (sketch 011 decision 38 B; quick 261004-ly7)', () => {
    const actionRule = rules.find((rule) => rule.selector === '.home__action' && rule.media === undefined);
    expect(actionRule, 'expected a top-level .home__action rule').toBeTruthy();
    expect(actionRule.declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
  });

  test('a .home__lead-caption rule declares the App label role in the secondary text colour, and .home__lead-next-time declares no font-family (gap 5)', () => {
    const captionRule = rules.find((rule) => rule.selector === '.home__lead-caption');
    const nextTimeRule = rules.find((rule) => rule.selector === '.home__lead-next-time');
    expect(captionRule, 'expected a .home__lead-caption rule').toBeTruthy();
    expect(nextTimeRule, 'expected a .home__lead-next-time rule').toBeTruthy();
    expect(captionRule.declarations).toMatch(/font-size:\s*var\(--app-size-label\)/);
    expect(captionRule.declarations).toMatch(/color:\s*var\(--app-text-secondary\)/);
    expect(nextTimeRule.declarations).not.toMatch(/font-family/);
  });
});

describe('home.css is wired in (main.jsx, 260917-h83 precedent)', () => {
  test('main.jsx imports home.css after app.css', () => {
    const appCssIndex = mainJsxSource.indexOf('./styles/app.css');
    const homeCssIndex = mainJsxSource.indexOf('./styles/home.css');
    expect(appCssIndex).toBeGreaterThan(-1);
    expect(homeCssIndex).toBeGreaterThan(-1);
    expect(appCssIndex).toBeLessThan(homeCssIndex);
  });
});

describe('the held-draft sentence on a row below 724 (sketch 016 CONTRACT section 13)', () => {
  test('a top-level .home__row-draft rule takes the actions place in the meta face and the app text colour', () => {
    const rule = rules.find((r) => r.selector === '.home__row-draft' && r.media === undefined);
    expect(rule, 'expected a top-level .home__row-draft rule').toBeTruthy();
    expect(rule.declarations).toMatch(/grid-area:\s*actions/);
    expect(rule.declarations).toMatch(/margin:\s*0/);
    expect(rule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-size-meta\)/);
    expect(rule.declarations).toMatch(/color:\s*var\(--app-text\)/);
  });

  test('RecipeList.jsx renders the home__row-draft class exactly once — the rule is never an orphan', () => {
    const matches = recipeListJsxSource.match(/home__row-draft/g) ?? [];
    expect(matches).toHaveLength(1);
  });
});

describe('the loading line (03.4-13, G-03.4-1)', () => {
  test('a top-level .home__loading rule exists and reads the meta size and the secondary text colour from tokens', () => {
    const rule = rules.find((r) => r.selector === '.home__loading' && r.media === undefined);
    expect(rule, 'expected a top-level .home__loading rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-size-meta\)/);
    expect(rule.declarations).toMatch(/color:\s*var\(--app-text-secondary\)/);
  });

  test('RecipeList.jsx renders the home__loading class exactly once — the rule is never an orphan', () => {
    const matches = recipeListJsxSource.match(/home__loading/g) ?? [];
    expect(matches).toHaveLength(1);
  });
});

describe("the policy's foot line (Phase 14, D-12)", () => {
  test('a top-level .home__foot rule exists and sets 32px (--gap-l) above the link by a token, none below or beside', () => {
    const rule = rules.find((r) => r.selector === '.home__foot' && r.media === undefined);
    expect(rule, 'expected a top-level .home__foot rule').toBeTruthy();
    expect(rule.declarations).toMatch(/margin:\s*var\(--gap-l\)\s+0\s+0\s*;/);
  });

  // Phase 15 (D-11, 020 README, home-advice-line.html): in a Safari tab on the iPad or iPhone the foot holds a
  // second link beside the policy link, so the paragraph is a wrapping flex row, links 20px apart (--gap-m); a
  // narrow window wraps the second link under the first, 32px apart (--gap-l), so the hit areas never meet.
  // The rule declares exactly these five, the margin kept, and nothing else.
  test('the .home__foot rule is the margin kept plus a wrapping flex row: column gap --gap-m, row gap --gap-l', () => {
    const rule = rules.find((r) => r.selector === '.home__foot' && r.media === undefined);
    expect(rule, 'expected a top-level .home__foot rule').toBeTruthy();
    const declared = rule.declarations
      .split(';')
      .map((d) => d.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    expect(declared).toEqual([
      'margin: var(--gap-l) 0 0',
      'display: flex',
      'flex-wrap: wrap',
      'column-gap: var(--gap-m)',
      'row-gap: var(--gap-l)',
    ]);
  });

  test('RecipeList.jsx renders the home__foot class exactly once — the rule is never an orphan', () => {
    const matches = recipeListJsxSource.match(/home__foot/g) ?? [];
    expect(matches).toHaveLength(1);
  });
});
