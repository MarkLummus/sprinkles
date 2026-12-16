// shell.css's own token-discipline contract, mirroring home.test.js
// (03.4-03 Task 1). binder.test.js, cross-cutting.test.js and home.test.js
// never read this file — it is the shell's own stylesheet, with its own
// contract suite, so a rename or an addition elsewhere can never silently
// widen what shell.css is allowed to do.
//
// Same no-layout-engine caveat as every other style-contract suite: this
// runs under Vitest's default `node` environment and reads the source AS
// TEXT. It cannot prove a pixel rendered; that stays a real-browser human
// check.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { readAllRules, readCustomProperties, resolveTokenPx } from './css-source.js';

const STYLES_DIR = path.dirname(fileURLToPath(import.meta.url));
const SHELL_CSS_PATH = path.join(STYLES_DIR, 'shell.css');
const MAIN_JSX_PATH = path.join(STYLES_DIR, '..', 'main.jsx');
const PLACEHOLDER_JSX_PATH = path.join(STYLES_DIR, '..', 'ui', 'Placeholder.jsx');
const TOKENS_CSS_PATH = path.join(STYLES_DIR, 'tokens.css');
const APP_CSS_PATH = path.join(STYLES_DIR, 'app.css');

const shellCssSource = readFileSync(SHELL_CSS_PATH, 'utf8');
const mainJsxSource = readFileSync(MAIN_JSX_PATH, 'utf8');
const placeholderJsxSource = readFileSync(PLACEHOLDER_JSX_PATH, 'utf8');
const tokens = readCustomProperties(readFileSync(TOKENS_CSS_PATH, 'utf8'));
const appRules = readAllRules(readFileSync(APP_CSS_PATH, 'utf8'));

// readAllRules runs assertNoAtRules for us: a non-media at-rule, or an
// at-rule nested inside the one top-level @media block, throws here at
// import time rather than being silently mis-parsed.
const rules = readAllRules(shellCssSource);

// Three states, two literals (sketch 011 decision 33, quick 261004-ly8): below
// 724 the tab row and the scrolling header; from 724 to 1589 the sticky bar and
// the fly-out; from 1590 the rail (224 + 3 x 32 + 350 + 920 = 1590).
const FLYOUT_MEDIA = '(max-width: 1589.98px)';
const PHONE_MEDIA = '(max-width: 723.98px)';
// The Notebook and Ingredients places' three conditions (plan 09-03, sketch
// 012): Home's own two cuts, 1100 for the Ingredients row's category and 760
// for both places' stacking, and the coarse-pointer touch floor. They are not
// the shell's: only .place rules naming an nb__ or ing__ class may sit under
// them (pinned below). Under the touch floor, the Search place's search__ form
// joins them (bug-ipad-tab-lost-from-single-line-fields).
const PLACES_COLUMN_MEDIA = '(max-width: 1099.98px)';
const PLACES_PHONE_MEDIA = '(max-width: 759.98px)';
const COARSE_MEDIA = '(pointer: coarse)';
// The bar tools' hover (sketch 018 decision 15, brought forward to Phase 15 by D-15): the library's hover
// for Search, Import and Export, under a fine pointer only.
const HOVER_MEDIA = '(hover: hover)';

describe('shell.css — no visual literal, every value a var() read', () => {
  test('no declaration contains a hex colour', () => {
    expect(shellCssSource).not.toMatch(/:[^;{}]*#[0-9a-fA-F]{3,8}/);
  });

  test('no declaration contains a bare px value', () => {
    for (const rule of rules) {
      expect(rule.declarations).not.toMatch(/:\s*-?\d+(?:\.\d+)?px/);
    }
  });

  // Two documented roots: .shell (the shell's own chrome — head, rail,
  // routed-page column) and .place (the unbuilt-place page Placeholder.jsx
  // renders inside .shell__main, which now also roots the Notebook and
  // Ingredients places, plan 09-03). Every selector in this file starts with
  // one or the other, bar two named exceptions: the one root rule (html,
  // scroll-padding-top only; pinned below) and the one element-qualified
  // reset button.shell__place (sketch 011 decision 55). That reset is
  // qualified by what it is, wherever it sits, and its (0,1,1) weight ties
  // app.css's button:hover, which the file's later load order then wins.
  test('every rule is scoped under the .shell or .place root', () => {
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(
        rule.selector.startsWith('.shell') ||
          rule.selector.startsWith('.place') ||
          rule.selector === 'html' ||
          rule.selector === 'button.shell__place',
        `expected "${rule.selector}" to be scoped under .shell or .place (or be html, or button.shell__place)`,
      ).toBe(true);
    }
  });

  test('.shell paints the App ground for every route it wraps (gap 3, route.md § 1)', () => {
    const rule = rules.find((r) => r.selector === '.shell' && r.media === undefined);
    expect(rule, 'expected a top-level .shell rule').toBeTruthy();
    expect(rule.declarations).toMatch(/background:\s*var\(--app-background\)/);
  });

  // The shell's two conditions, the rail's cut (1589.98, derived) and the
  // phone cut (723.98, a rung the ladder already has), the places' three, and
  // the bar tools' hover.
  test('the only @media conditions allowed in shell.css are the fly-out cut, the phone cut, the places\' three and the bar tools\' hover', () => {
    const mediaConditions = new Set(rules.filter((rule) => rule.media !== undefined).map((rule) => rule.media));
    expect([...mediaConditions].sort()).toEqual(
      [FLYOUT_MEDIA, PHONE_MEDIA, PLACES_COLUMN_MEDIA, PLACES_PHONE_MEDIA, COARSE_MEDIA, HOVER_MEDIA].sort(),
    );
  });

  // The hover condition is written for the three bar tools alone: a fine pointer
  // gets the library's hover surface on Search, Import and Export, nothing else.
  test('the (hover: hover) block holds the one .shell__tools > .shell__place:hover rule and nothing else', () => {
    const hoverRules = rules.filter((rule) => rule.media === HOVER_MEDIA);
    expect(hoverRules.map((rule) => rule.selector)).toEqual(['.shell__tools > .shell__place:hover']);
    expect(hoverRules[0].declarations.replace(/\s+/g, ' ').trim()).toBe('background: var(--app-surface-subtle);');
  });

  test('the bar tools\' pressed rule is .shell__tools > .shell__place:active on --app-surface-pressed, outside any media query', () => {
    const pressed = rules.filter((rule) => rule.selector === '.shell__tools > .shell__place:active');
    expect(pressed).toHaveLength(1);
    expect(pressed[0].media).toBeUndefined();
    expect(pressed[0].declarations.replace(/\s+/g, ' ').trim()).toBe('background: var(--app-surface-pressed);');
  });

  // The places' conditions are Home's own cuts and the touch floor, written for
  // the Notebook and Ingredients places alone. A shell rule under one of them
  // would move the chrome at a width the shell's ladder does not name.
  test('every rule under the places\' three conditions is a .place rule naming an nb__, ing__ or search__ class', () => {
    const placeRules = rules.filter((rule) =>
      [PLACES_COLUMN_MEDIA, PLACES_PHONE_MEDIA, COARSE_MEDIA].includes(rule.media),
    );
    expect(placeRules.length).toBeGreaterThan(0);
    for (const rule of placeRules) {
      for (const selector of rule.selector.split(',').map((part) => part.trim())) {
        expect(selector.startsWith('.place '), `expected "${selector}" to start with .place`).toBe(true);
        expect(selector, `expected "${selector}" to name an nb__, ing__ or search__ class`).toMatch(/\.(nb|ing|search)__/);
      }
    }
  });
});

describe('the rail reads board 170\'s own edge (G-03.4-7, board 170 line 30)', () => {
  test('.shell__rail declares the hairline right border reading --app-rule-row and --app-divider', () => {
    const rule = rules.find((r) => r.selector === '.shell__rail' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__rail rule').toBeTruthy();
    expect(rule.declarations).toMatch(/border-right:\s*var\(--app-rule-row\)\s+solid\s+var\(--app-divider\)/);
  });

  test('.shell__rail declares a padding whose every value is a --gap- read', () => {
    const rule = rules.find((r) => r.selector === '.shell__rail' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__rail rule').toBeTruthy();
    const paddingMatch = rule.declarations.match(/padding:\s*([^;]+);/);
    expect(paddingMatch, 'expected a padding declaration').toBeTruthy();
    const values = paddingMatch[1].trim().split(/\s+/);
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(value).toMatch(/^var\(--gap-/);
    }
  });

  test('.shell__rail declares box-sizing: border-box, so its padding and border cannot grow its 224px basis', () => {
    const rule = rules.find((r) => r.selector === '.shell__rail' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__rail rule').toBeTruthy();
    expect(rule.declarations).toMatch(/box-sizing:\s*border-box/);
  });
});

describe('the bottom tab row (D-16, 03.4-03 Task 3)', () => {
  test('shell.css carries exactly six @media blocks, the fly-out before the phone and 1099.98 before 759.98, so the narrower wins later', () => {
    expect(shellCssSource.match(/@media/g)).toHaveLength(6);
    const flyoutAt = shellCssSource.indexOf(`@media ${FLYOUT_MEDIA}`);
    const phoneAt = shellCssSource.indexOf(`@media ${PHONE_MEDIA}`);
    expect(flyoutAt).toBeGreaterThan(-1);
    expect(phoneAt).toBeGreaterThan(flyoutAt);
    const columnAt = shellCssSource.indexOf(`@media ${PLACES_COLUMN_MEDIA}`);
    const placesPhoneAt = shellCssSource.indexOf(`@media ${PLACES_PHONE_MEDIA}`);
    expect(columnAt).toBeGreaterThan(-1);
    expect(placesPhoneAt).toBeGreaterThan(columnAt);
    expect(shellCssSource.indexOf(`@media ${COARSE_MEDIA}`)).toBeGreaterThan(-1);
  });

  test('the fly-out block holds only the rail\'s hiding rule and the open panel', () => {
    const flyoutRules = rules.filter((r) => r.media === FLYOUT_MEDIA);
    expect(flyoutRules.map((r) => r.selector).sort()).toEqual(['.shell__rail', '.shell__rail--open']);
    expect(flyoutRules.find((r) => r.selector === '.shell__rail').declarations).toMatch(/display:\s*none/);
    const open = flyoutRules.find((r) => r.selector === '.shell__rail--open').declarations;
    expect(open).toMatch(/display:\s*flex/);
    expect(open).toMatch(/position:\s*fixed/);
    expect(open).toMatch(/inset-block-start:\s*var\(--app-size-header-h\)/);
    expect(open).toMatch(/inset-block-end:\s*0/);
    expect(open).toMatch(/inset-inline-start:\s*0/);
    expect(open).toMatch(/z-index:\s*var\(--app-z-flyout\)/);
    expect(open).toMatch(/background:\s*var\(--app-background\)/);
    expect(open).toMatch(/box-shadow:\s*var\(--app-shadow-flyout\)/);
    expect(open).toMatch(/overflow-y:\s*auto/);
  });

  test('the media block holds only the tab row\'s own rules, the rail\'s hiding rule and the folded tools row', () => {
    const mediaRules = rules.filter((r) => r.media === PHONE_MEDIA);
    expect(mediaRules.length).toBeGreaterThan(0);
    for (const rule of mediaRules) {
      const selectors = rule.selector.split(',').map((s) => s.trim());
      for (const selector of selectors) {
        expect(
          selector === '.shell__rail' ||
            selector.startsWith('.shell__tabs') ||
            selector.startsWith('.shell__more') ||
            selector.startsWith('.shell__tools') ||
            selector === '.shell__main' ||
            selector === '.shell__head' ||
            // Plan 17-10 added .shell__lead: the board's one rule under 724 (sync-state-under-724.html, place A), the
            // header's 68.
            selector === '.shell__lead' ||
            selector === '.shell__import-errors' ||
            selector === 'html',
          `expected "${selector}" to be the rail's hiding rule, the folded tools row, the Import error panel's phone place, the scrolling header, the wordmark group's control height, the root's scroll padding or a tab-row rule`,
        ).toBe(true);
      }
    }
  });

  // Plan 17-10 (sketch 021 sync-state-under-724.html, place A): the header is 68 tall below 724 with the status item
  // or without it, so the wordmark group takes the height of a control. jsdom has no layout, so the number is
  // plan 17-15's; the rule is read here.
  test('below 724 .shell__lead takes the touch minimum as its minimum height, so the header stands 68 with the status item or without it', () => {
    const rule = rules.find((r) => r.selector === '.shell__lead' && r.media === PHONE_MEDIA);
    expect(rule, 'expected a media-scoped .shell__lead rule').toBeTruthy();
    expect(rule.declarations).toMatch(/min-height:\s*var\(--touch-min\)/);
    expect(rule.declarations.match(/;/g)).toHaveLength(1);
  });

  test('three states: the tab row is hidden by default, the fly-out block hides the rail, the phone block hides the rail and shows the tab row fixed to the bottom edge', () => {
    const defaultTabsRule = rules.find((r) => r.selector === '.shell__tabs' && r.media === undefined);
    expect(defaultTabsRule, 'expected a top-level .shell__tabs rule hiding it by default').toBeTruthy();
    expect(defaultTabsRule.declarations).toMatch(/display:\s*none/);

    const flyoutRailRule = rules.find((r) => r.selector === '.shell__rail' && r.media === FLYOUT_MEDIA);
    expect(flyoutRailRule, 'expected .shell__rail to hide inside the fly-out block').toBeTruthy();
    expect(flyoutRailRule.declarations).toMatch(/display:\s*none/);
    expect(rules.find((r) => r.selector === '.shell__tabs' && r.media === FLYOUT_MEDIA)).toBeUndefined();

    const mediaRailRule = rules.find((r) => r.selector === '.shell__rail' && r.media === PHONE_MEDIA);
    expect(mediaRailRule, 'expected .shell__rail to hide inside the phone block').toBeTruthy();
    expect(mediaRailRule.declarations).toMatch(/display:\s*none/);

    const mediaTabsRule = rules.find((r) => r.selector === '.shell__tabs' && r.media === PHONE_MEDIA);
    expect(mediaTabsRule, 'expected .shell__tabs to show, fixed, inside the media block').toBeTruthy();
    expect(mediaTabsRule.declarations).toMatch(/display:\s*flex/);
    expect(mediaTabsRule.declarations).toMatch(/position:\s*fixed/);
  });

  test('.shell__main carries a bottom padding matching the tab-row height token, so the fixed row never covers the end of a page', () => {
    const rule = rules.find((r) => r.selector === '.shell__main' && r.media === PHONE_MEDIA);
    expect(rule, 'expected a media-scoped .shell__main rule').toBeTruthy();
    expect(rule.declarations).toMatch(/padding-bottom:\s*var\(--app-size-tab-h\)/);
  });

  test('every tab and every item in the More list reads the touch minimum height inside the media block', () => {
    const rule = rules.find(
      (r) =>
        r.media === PHONE_MEDIA &&
        r.selector.includes('.shell__tabs .shell__place') &&
        r.selector.includes('.shell__more li'),
    );
    expect(rule, 'expected a media-scoped touch-target rule for the tabs and the More list').toBeTruthy();
    expect(rule.declarations).toMatch(/min-height:\s*var\(--touch-min\)/);
  });

  test('the tab row\'s five flex children — the four links and the More disclosure — each take an equal share of the bar (gap 1, 03.4-UI-REVIEW.md finding 1)', () => {
    const rule = rules.find(
      (r) =>
        r.media === PHONE_MEDIA &&
        r.selector.includes('.shell__tabs > .shell__place') &&
        r.selector.includes('.shell__tabs > .shell__more'),
    );
    expect(rule, 'expected a media-scoped per-item flex rule naming both child kinds').toBeTruthy();
    expect(rule.declarations).toMatch(/flex:\s*1 1 0/);
    expect(rule.declarations).toMatch(/min-width:\s*0/);
  });

  test('each tab reads icon over label, not beside it (board 171, Mark 2026-09-22)', () => {
    const rule = rules.find((r) => r.media === PHONE_MEDIA && r.selector === '.shell__tabs .shell__place');
    expect(rule, 'expected a media-scoped .shell__tabs .shell__place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/flex-direction:\s*column/);
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-size-label\)/);
    expect(rule.declarations).toMatch(/box-sizing:\s*border-box/);
  });

  test('the bar is pinned to the tab-height token with border-box sizing (gap 1)', () => {
    const rule = rules.find((r) => r.media === PHONE_MEDIA && r.selector === '.shell__tabs');
    expect(rule, 'expected a media-scoped .shell__tabs rule').toBeTruthy();
    expect(rule.declarations).toMatch(/height:\s*var\(--app-size-tab-h\)/);
    expect(rule.declarations).toMatch(/box-sizing:\s*border-box/);
    expect(rule.declarations).toMatch(/position:\s*fixed/);
    expect(rule.declarations).toMatch(/display:\s*flex/);
  });

  test('More opens as a panel above the bar, not inline in the fixed row (D-16, gap 1)', () => {
    const rule = rules.find((r) => r.media === PHONE_MEDIA && r.selector === '.shell__more[open] > ul');
    expect(rule, 'expected a media-scoped rule for More\'s open list').toBeTruthy();
    expect(rule.declarations).toMatch(/position:\s*absolute/);
    expect(rule.declarations).toMatch(/inset-block-end:\s*100%/);
  });

  test('the header\'s Search/Import/Export controls fold away below the side-nav cut, and the tools row and the file input keep no media-scoped rule of their own; the Import error panel\'s phone rule places it above the tab row and hides nothing (decision 3; decision 52 B)', () => {
    const rule = rules.find((r) => r.media === PHONE_MEDIA && r.selector === '.shell__tools > .shell__place');
    expect(rule, 'expected a media-scoped .shell__tools > .shell__place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/display:\s*none/);

    const mediaSelectors = rules.filter((r) => r.media === PHONE_MEDIA).map((r) => r.selector);
    expect(mediaSelectors).not.toContain('.shell__tools');
    expect(mediaSelectors).not.toContain('.shell__file-input');
    const panelRule = rules.find((r) => r.media === PHONE_MEDIA && r.selector === '.shell__import-errors');
    expect(panelRule, 'expected a phone-block .shell__import-errors rule').toBeTruthy();
    expect(panelRule.declarations).toMatch(/inset-block-end:\s*calc\(var\(--app-size-tab-h\) \+ var\(--gap-xs\)\)/);
    expect(panelRule.declarations).not.toMatch(/display:\s*none/);
  });
});

describe('the shell layout never becomes a containing block for .page-status (03.4-03 Task 1)', () => {
  // The recipe route's page-scoped notice (app.css's .page-status) anchors
  // to .page-status-anchor by position alone. Nesting RecipePageForRoute
  // one level deeper under the shell's Outlet must not interpose a new
  // containing block between them — any of these five properties on
  // .shell, .shell__body or .shell__main would do exactly that.
  //
  // overflow joins the list (sketch 011 decision 33, brief (a)): an overflow
  // other than visible on any ancestor of the sticky bar stops it sticking.
  test('.shell, .shell__body and .shell__main declare none of transform, filter, perspective, will-change, contain, overflow', () => {
    const forbidden = ['transform', 'filter', 'perspective', 'will-change', 'contain', 'overflow', 'overflow-x', 'overflow-y'];
    for (const selector of ['.shell', '.shell__body', '.shell__main']) {
      const rule = rules.find((r) => r.selector === selector);
      expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
      for (const prop of forbidden) {
        expect(rule.declarations).not.toMatch(new RegExp(`(^|[\\s;{])${prop}\\s*:`));
      }
    }
  });
});

describe('the five destinations plus Home each carry their own accent and companion (D-09, D-19, 03.4-03 Task 2)', () => {
  // { slug, wordToken, iconToken } — the text companion colours the word,
  // the destination's own accent colours the icon; Kitchen has no
  // companion, so both read the same indigo token (D-09).
  const expected = [
    { slug: 'home', wordToken: '--app-blue-text', iconToken: '--app-blue' },
    { slug: 'notebook', wordToken: '--app-notebook-text', iconToken: '--app-notebook' },
    { slug: 'recipe-book', wordToken: '--app-recipe-book-text', iconToken: '--app-recipe-book' },
    { slug: 'idea-log', wordToken: '--app-idea-log-text', iconToken: '--app-idea-log' },
    { slug: 'ingredients', wordToken: '--app-ingredients-text', iconToken: '--app-ingredients' },
    { slug: 'kitchen', wordToken: '--app-kitchen', iconToken: '--app-kitchen' },
  ];

  test.each(expected)('$slug: the word reads $wordToken, the icon reads $iconToken', ({ slug, wordToken, iconToken }) => {
    const wordRule = rules.find((r) => r.selector === `.shell__place--${slug}`);
    expect(wordRule, `expected a .shell__place--${slug} rule`).toBeTruthy();
    expect(wordRule.declarations).toMatch(new RegExp(`color:\\s*var\\(${wordToken}\\)`));

    const iconRule = rules.find((r) => r.selector === `.shell__place--${slug} svg`);
    expect(iconRule, `expected a .shell__place--${slug} svg rule`).toBeTruthy();
    expect(iconRule.declarations).toMatch(new RegExp(`stroke:\\s*var\\(${iconToken}\\)`));
  });
});

describe('the unbuilt place reads in the App\'s own voice (D-10, gap 2, CR-01)', () => {
  test('.place declares the App text colour and the grotesk face', () => {
    const rule = rules.find((r) => r.selector === '.place');
    expect(rule, 'expected a .place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/color:\s*var\(--app-text\)/);
    expect(rule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
  });

  test('.place__title mirrors .home__title\'s role: the App title size and the grotesk face', () => {
    const rule = rules.find((r) => r.selector === '.place__title');
    expect(rule, 'expected a .place__title rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-size-title\)/);
    expect(rule.declarations).toMatch(/font-family:\s*var\(--face-grotesk\)/);
  });

  test('.place__note reads the App meta size in the secondary text colour', () => {
    const rule = rules.find((r) => r.selector === '.place__note');
    expect(rule, 'expected a .place__note rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-size:\s*var\(--app-size-meta\)/);
    expect(rule.declarations).toMatch(/color:\s*var\(--app-text-secondary\)/);
  });

  test('Placeholder.jsx renders each of the three classes exactly once, so none of the three rules can become an orphan again', () => {
    const rootMatches = placeholderJsxSource.match(/className="list-page place"/g) ?? [];
    const titleMatches = placeholderJsxSource.match(/\bplace__title\b/g) ?? [];
    const noteMatches = placeholderJsxSource.match(/\bplace__note\b/g) ?? [];
    expect(rootMatches).toHaveLength(1);
    expect(titleMatches).toHaveLength(1);
    expect(noteMatches).toHaveLength(1);
  });
});

describe('a focus ring that paints where :focus-visible never fires (G-03.4-4, .planning/debug/ipad-keyboard-no-focus-ring.md)', () => {
  const TAB_RING = '.shell__tabs > .shell__place:focus, .shell__tabs > .shell__more > .shell__place:focus';

  test("the places' plain :focus fallback, the menu button's own :focus-visible ring and the tab row's inset ring are the only focus rules in shell.css", () => {
    const focusRules = rules.filter((r) => r.selector.includes(':focus'));
    expect(focusRules.map((r) => r.selector).sort()).toEqual(['.shell__menu:focus-visible', '.shell__place:focus', TAB_RING]);
    const mediaOf = (selector) => focusRules.find((r) => r.selector === selector).media;
    expect(mediaOf('.shell__menu:focus-visible')).toBeUndefined();
    expect(mediaOf('.shell__place:focus')).toBeUndefined();
    expect(mediaOf(TAB_RING)).toBe(PHONE_MEDIA);
  });

  // The fixed row's stops run to the window's bottom edge, Home's to its left and More's to its
  // right. A ring drawn outside the box was cut on the iPhone. An offset of minus the ring's
  // width puts its outer edge on the box's own edge, with the 10px radius.
  test("the tab row's five stops draw the ring inside their own box, so the window's edge cannot cut it and its outer edge follows the 10px radius (quick 261004-uo6, sketch 011 decision 38)", () => {
    const rule = rules.find((r) => r.selector === TAB_RING && r.media === PHONE_MEDIA);
    expect(rule, 'expected a phone-block tab-row focus rule').toBeTruthy();
    const declarations = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean);
    expect(declarations).toEqual(['outline-offset: calc(-1 * var(--focus-outline-width))']);
  });

  test('.shell__place:focus declares both focus tokens', () => {
    const rule = rules.find((r) => r.selector === '.shell__place:focus' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__place:focus rule').toBeTruthy();
    expect(rule.declarations).toMatch(/outline:\s*var\(--focus-outline-width\)/);
    expect(rule.declarations).toMatch(/outline-offset:\s*var\(--focus-outline-offset\)/);
  });

  test('no rule in shell.css declares outline: none, so the ring can always paint', () => {
    for (const rule of rules) {
      expect(rule.declarations).not.toMatch(/outline:\s*none/);
    }
  });
});

describe('one App radius on every place, the active rail place in weight 600 (sketch 011 decision 38 B, Mark 2026-10-04; quick 261004-ly7)', () => {
  test('the .shell__place base rule declares the App control radius, so the rail, the tab row, More and the tools all read it and a focus ring follows it', () => {
    const rule = rules.find((r) => r.selector === '.shell__place' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
  });

  test("the active rail place takes weight 600 (Mark's answer 2), scoped to .shell__rail as the board's own rule is", () => {
    const rule = rules.find((r) => r.selector === ".shell__rail .shell__place[aria-current='page']" && r.media === undefined);
    expect(rule, 'expected a top-level rail-scoped active-place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/font-weight:\s*600/);
  });

  test('the active place keeps the subtle surface and carries no weight of its own; the rail and the tab row each add the weight in their own rule', () => {
    const rule = rules.find((r) => r.selector === ".shell__place[aria-current='page']" && r.media === undefined);
    expect(rule, 'expected a top-level active-place rule').toBeTruthy();
    expect(rule.declarations).toMatch(/background:\s*var\(--app-surface-subtle\)/);
    expect(rule.declarations).not.toMatch(/font-weight/);
  });

  test("only the places' rails, name link, Clear filters and row heads (plan 09-03: the boards round them), the Edit page's link back, .shell__sprinkle, .shell__place, the menu button and the wordmark link declare a border-radius (the last two on the App control radius so their focus rings follow it, decision 47 (8)), nothing in the phone block declares a radius, and the phone block's one weight is the active tab's", () => {
    const radiused = rules.filter((r) => /(^|[\s;])border-radius\s*:/.test(r.declarations));
    expect(radiused.map((r) => r.selector).sort()).toEqual([
      '.place .ing__clear',
      '.place .ing__head',
      '.place .ing__rail',
      '.place .nb__name a',
      '.place .nb__rail',
      '.place__for a',
      '.shell__brand a',
      '.shell__import-errors',
      '.shell__menu',
      '.shell__place',
      '.shell__sprinkle',
    ]);
    for (const selector of ['.place .ing__clear', '.place .ing__head', '.place .nb__name a']) {
      expect(radiused.find((r) => r.selector === selector).declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    }
    for (const selector of ['.place .ing__rail', '.place .nb__rail']) {
      expect(radiused.find((r) => r.selector === selector).declarations).toMatch(/border-radius:\s*var\(--app-radius-rail\)/);
    }
    // The Edit page's link back (sketch 016 CONTRACT section 12): the control radius, so its focus ring follows it.
    expect(radiused.find((r) => r.selector === '.place__for a').declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    expect(radiused.find((r) => r.selector === '.shell__import-errors').declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    expect(radiused.find((r) => r.selector === '.shell__brand a').declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    expect(radiused.find((r) => r.selector === '.shell__menu').declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    expect(radiused.find((r) => r.selector === '.shell__sprinkle').declarations).toMatch(/border-radius:\s*var\(--app-radius-sprinkle\)/);
    expect(radiused.find((r) => r.selector === '.shell__place').declarations).toMatch(/border-radius:\s*var\(--app-radius-control\)/);
    for (const rule of rules.filter((r) => r.media === PHONE_MEDIA)) {
      expect(rule.declarations).not.toMatch(/(^|[\s;])border-radius\s*:/);
    }
    const weighted = rules.filter((r) => r.media === PHONE_MEDIA && /(^|[\s;])font-weight\s*:/.test(r.declarations));
    expect(weighted.map((r) => r.selector)).toEqual([".shell__tabs .shell__place[aria-current='page']"]);
  });
});

describe("the active tab in weight 600, like the rail (sketch 011 decision 38, Mark's later answer 2026-10-04; quick 261004-ox2)", () => {
  test("the phone block's active-tab rule declares only weight 600, so the surface and the radius still come from the base rules", () => {
    const rule = rules.find((r) => r.selector === ".shell__tabs .shell__place[aria-current='page']" && r.media === PHONE_MEDIA);
    expect(rule, 'expected a phone-block active-tab rule').toBeTruthy();
    const declarations = rule.declarations.split(';').map((d) => d.trim()).filter(Boolean);
    expect(declarations).toHaveLength(1);
    expect(declarations[0]).toMatch(/font-weight:\s*600/);
  });
});

describe('shell.css is wired in (main.jsx, home.test.js precedent)', () => {
  test('main.jsx imports shell.css after app.css', () => {
    const appCssIndex = mainJsxSource.indexOf('./styles/app.css');
    const shellCssIndex = mainJsxSource.indexOf('./styles/shell.css');
    expect(appCssIndex).toBeGreaterThan(-1);
    expect(shellCssIndex).toBeGreaterThan(-1);
    expect(appCssIndex).toBeLessThan(shellCssIndex);
  });
});

// The sticky header (sketch 011 decision 33, brief task 5; Mark, 2026-10-03:
// "so that the search, import and export stay on screen").
describe('the sticky App header and the wordmark link (decision 33, brief task 5; quick 261004-ly8)', () => {
  test('the top-level .shell__head is the sticky bar: opaque ground, hairline foot, one row', () => {
    const rule = rules.find((r) => r.selector === '.shell__head' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__head rule').toBeTruthy();
    expect(rule.declarations).toMatch(/position:\s*sticky/);
    expect(rule.declarations).toMatch(/(^|[\s;])top:\s*0\s*;/);
    expect(rule.declarations).toMatch(/z-index:\s*var\(--app-z-header\)/);
    expect(rule.declarations).toMatch(/background:\s*var\(--app-background\)/);
    expect(rule.declarations).toMatch(/border-bottom:\s*var\(--app-rule-row\)\s+solid\s+var\(--app-divider\)/);
    expect(rule.declarations).toMatch(/padding:\s*var\(--gap-xs\)\s+var\(--gap-page\)/);
    expect(rule.declarations).toMatch(/flex-wrap:\s*nowrap/);
  });

  test('the phone block restores the scrolling header and zeroes the root scroll padding', () => {
    const head = rules.find((r) => r.selector === '.shell__head' && r.media === PHONE_MEDIA);
    expect(head, 'expected a media-scoped .shell__head rule').toBeTruthy();
    expect(head.declarations).toMatch(/position:\s*static/);
    expect(head.declarations).toMatch(/flex-wrap:\s*wrap/);
    expect(head.declarations).toMatch(/padding:\s*var\(--gap-s\)\s+var\(--gap-page\)/);
    expect(head.declarations).toMatch(/border-bottom:\s*none/);
    const root = rules.find((r) => r.selector === 'html' && r.media === PHONE_MEDIA);
    expect(root, 'expected a media-scoped html rule').toBeTruthy();
    expect(root.declarations).toMatch(/scroll-padding-top:\s*0/);
  });

  // The canvas guard of app.css (G-03.4-9), extended to this file: the one
  // html rule here takes scroll-padding-top and nothing else, so the root
  // element never gets a background and body's still reaches the canvas.
  test('exactly one top-level html rule exists, declaring scroll-padding-top alone and no background', () => {
    const htmlRules = rules.filter((r) => r.selector === 'html' && r.media === undefined);
    expect(htmlRules).toHaveLength(1);
    const declarations = htmlRules[0].declarations.split(';').map((d) => d.trim()).filter(Boolean);
    expect(declarations).toEqual(['scroll-padding-top: var(--app-size-header-h)']);
    for (const rule of rules.filter((r) => r.selector === 'html')) {
      expect(rule.declarations).not.toMatch(/background/);
    }
  });

  test('the header height is the 44px controls, 6px above and below and the 1px hairline, written once', () => {
    expect(tokens['--app-size-header-h']).toBe('calc(var(--touch-min) + 2 * var(--gap-xs) + var(--app-rule-row))');
  });

  test('the bar paints above the page notice, which reads a token (3, under the scrim: decision 53)', () => {
    expect(tokens['--app-z-notice']).toBe('3');
    const status = appRules.find((r) => r.selector === '.page-status');
    expect(status, 'expected app.css to carry .page-status').toBeTruthy();
    expect(status.declarations).toMatch(/z-index:\s*var\(--app-z-notice\)/);
    expect(Number(tokens['--app-z-header'])).toBeGreaterThan(Number(tokens['--app-z-notice']));
  });

  test('the wordmark link takes the App text colour and no underline, over the global link rules', () => {
    const rule = rules.find((r) => r.selector === '.shell__brand a' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__brand a rule').toBeTruthy();
    expect(rule.declarations).toMatch(/color:\s*inherit/);
    expect(rule.declarations).toMatch(/text-decoration:\s*none/);
  });
});

// The fly-out's own rules (decision 33, brief task 6; nav-candidates.css G and
// GO): the menu button beside the wordmark, the scrim, and the z order.
describe('the menu button, the scrim and the z order (decision 33, quick 261004-ly8)', () => {
  const top = (selector) => rules.find((r) => r.selector === selector && r.media === undefined);

  test('.shell__lead holds the menu button and the wordmark on one line', () => {
    const rule = top('.shell__lead');
    expect(rule, 'expected a top-level .shell__lead rule').toBeTruthy();
    expect(rule.declarations).toMatch(/display:\s*flex/);
    expect(rule.declarations).toMatch(/align-items:\s*center/);
    expect(rule.declarations).toMatch(/gap:\s*var\(--gap-xs\)/);
  });

  test('.shell__menu is a 44px target pulled left by the bar\'s own 6px, with the App text colour', () => {
    const rule = top('.shell__menu');
    expect(rule, 'expected a top-level .shell__menu rule').toBeTruthy();
    expect(rule.declarations).toMatch(/(^|[\s;])width:\s*var\(--touch-min\)/);
    expect(rule.declarations).toMatch(/(^|[\s;])height:\s*var\(--touch-min\)/);
    expect(rule.declarations).toMatch(/padding:\s*0/);
    expect(rule.declarations).toMatch(/margin-inline-start:\s*calc\(-1 \* var\(--gap-xs\)\)/);
    expect(rule.declarations).toMatch(/color:\s*var\(--app-text\)/);
    expect(rule.declarations).toMatch(/border:\s*none/);
    expect(rule.declarations).toMatch(/background:\s*none/);
  });

  test('its dots stand upright: the icon size and the menu tilt token', () => {
    const rule = top('.shell__menu svg');
    expect(rule, 'expected a top-level .shell__menu svg rule').toBeTruthy();
    expect(rule.declarations).toMatch(/width:\s*var\(--app-size-icon\)/);
    expect(rule.declarations).toMatch(/height:\s*var\(--app-size-icon\)/);
    expect(rule.declarations).toMatch(/transform:\s*rotate\(var\(--app-tilt-menu\)\)/);
  });

  test("the menu button draws its own :focus-visible ring in the App text colour (quick 261004-ly8 finding 4, sketch 011 decision 47 (8))", () => {
    const rule = top('.shell__menu:focus-visible');
    expect(rule, 'expected a top-level .shell__menu:focus-visible rule').toBeTruthy();
    expect(rule.declarations).toMatch(/outline:\s*var\(--focus-outline-width\)\s+solid\s+var\(--app-text\)/);
    expect(rule.declarations).toMatch(/outline-offset:\s*var\(--focus-outline-offset\)/);
  });

  test('.shell__scrim runs from the bar\'s foot to the window\'s foot and dims the page', () => {
    const rule = top('.shell__scrim');
    expect(rule, 'expected a top-level .shell__scrim rule').toBeTruthy();
    expect(rule.declarations).toMatch(/position:\s*fixed/);
    expect(rule.declarations).toMatch(/inset-block-start:\s*var\(--app-size-header-h\)/);
    expect(rule.declarations).toMatch(/inset-block-end:\s*0/);
    expect(rule.declarations).toMatch(/inset-inline:\s*0/);
    expect(rule.declarations).toMatch(/z-index:\s*var\(--app-z-scrim\)/);
    expect(rule.declarations).toMatch(/background:\s*var\(--app-scrim\)/);
  });

  test('the z order (decision 53): every literal z-index in app.css < notice < scrim < fly-out < Import error panel < bar', () => {
    const literals = [];
    for (const rule of appRules) {
      const match = rule.declarations.match(/z-index:\s*(-?\d+)\s*;/);
      if (match) literals.push(Number(match[1]));
    }
    expect(literals.length).toBeGreaterThan(0);
    expect(Math.max(...literals)).toBeLessThan(Number(tokens['--app-z-notice']));
    expect(Number(tokens['--app-z-notice'])).toBeLessThan(Number(tokens['--app-z-scrim']));
    expect(Number(tokens['--app-z-scrim'])).toBeLessThan(Number(tokens['--app-z-flyout']));
    expect(Number(tokens['--app-z-flyout'])).toBeLessThan(Number(tokens['--app-z-import-errors']));
    expect(Number(tokens['--app-z-import-errors'])).toBeLessThan(Number(tokens['--app-z-header']));
    expect(tokens['--app-z-notice']).toBe('3');
    expect(tokens['--app-z-import-errors']).toBe('6');
  });
});

// The rail from 1590, pinned under the bar (decision 33, brief task 6, "The
// rail"; the acceptance board is 1600-sticky-rail).
describe('the rail is pinned under the sticky bar from 1590 (decision 33; quick 261004-ly8)', () => {
  test('the top-level .shell__rail keeps its edge and adds the pin: sticky under the bar, the window less the bar tall, scrolling itself', () => {
    const rule = rules.find((r) => r.selector === '.shell__rail' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__rail rule').toBeTruthy();
    expect(rule.declarations).toMatch(/border-right:\s*var\(--app-rule-row\)\s+solid\s+var\(--app-divider\)/);
    expect(rule.declarations).toMatch(/box-sizing:\s*border-box/);
    expect(rule.declarations).toMatch(/flex:\s*0 0 var\(--app-size-nav-w\)/);
    expect(rule.declarations).toMatch(/position:\s*sticky/);
    expect(rule.declarations).toMatch(/(^|[\s;])top:\s*var\(--app-size-header-h\)/);
    expect(rule.declarations).toMatch(/align-self:\s*flex-start/);
    expect(rule.declarations).toMatch(/(^|[\s;])height:\s*calc\(100vh - var\(--app-size-header-h\)\)/);
    expect(rule.declarations).toMatch(/overflow-y:\s*auto/);
  });

  test('the open fly-out panel runs between its two insets, not at the pinned rail\'s height', () => {
    const open = rules.find((r) => r.selector === '.shell__rail--open' && r.media === FLYOUT_MEDIA);
    expect(open, 'expected the open panel rule in the fly-out block').toBeTruthy();
    expect(open.declarations).toMatch(/(^|[\s;])height:\s*auto/);
  });

  // The pinned rail's align-self: flex-start is not "normal": on a fixed box with
  // both insets set, a non-normal align-self makes the engine fit the box to its
  // content (WebKit and Chrome read 328 tall, not the window less the bar), so
  // the open panel puts it back to stretch.
  test('the open fly-out panel stretches between its insets whatever the pinned rail\'s align-self says', () => {
    const open = rules.find((r) => r.selector === '.shell__rail--open' && r.media === FLYOUT_MEDIA);
    expect(open.declarations).toMatch(/align-self:\s*stretch/);
  });
});

describe("More's tiles and the hairline (sketch 011 decision 55; Mark 2026-10-05)", () => {
  const declarationsOf = (rule) => rule.declarations.split(';').map((d) => d.trim()).filter(Boolean);

  // The hairline's item is no 44px target, and its rule runs the tiles' full width:
  // the rail's 20px side margins would leave a short dash in a 75px column.
  test("the hairline's item is not a 44px target, and its rule has no side margin, in the phone block only", () => {
    const item = '.shell__more li.shell__more-sep';
    const rule = '.shell__more li.shell__more-sep .shell__divider';
    const itemRule = rules.find((r) => r.selector === item && r.media === PHONE_MEDIA);
    const dividerRule = rules.find((r) => r.selector === rule && r.media === PHONE_MEDIA);
    expect(itemRule, `expected a phone-block ${item} rule`).toBeTruthy();
    expect(dividerRule, `expected a phone-block ${rule} rule`).toBeTruthy();
    expect(declarationsOf(itemRule)).toEqual(['min-height: 0']);
    expect(declarationsOf(dividerRule)).toEqual(['margin-inline: 0']);
    expect(rules.filter((r) => (r.selector === item || r.selector === rule) && r.media === undefined)).toEqual([]);
  });

  // A place that is a button carries no border wherever it sits, and it states
  // the place's own padding. Its (0,1,1) ties app.css's button and button:hover;
  // this file loads after app.css. app.css's button:hover sets 6px, which would
  // otherwise outrank .shell__place's single-class padding and shrink the
  // header's Import and Export under a pointer (sketch 011 decision 54;
  // quick 261005-w3j).
  test("exactly one top-level button.shell__place rule resets the button and states the place's padding", () => {
    const matches = rules.filter((r) => r.selector === 'button.shell__place');
    expect(matches).toHaveLength(1);
    expect(matches[0].media).toBeUndefined();
    expect(declarationsOf(matches[0]).sort()).toEqual([
      'appearance: none',
      'background: none',
      'border: none',
      'color: inherit',
      'cursor: pointer',
      'padding: var(--gap-s) var(--gap-m)',
    ]);
  });

  test("the tools row's own button reset is gone", () => {
    expect(rules.filter((r) => r.selector.includes('.shell__tools button'))).toEqual([]);
  });

  test("below 724 More's buttons are as wide as their list items", () => {
    const rule = rules.find((r) => r.selector === '.shell__more li > button' && r.media === PHONE_MEDIA);
    expect(rule, 'expected a phone-block .shell__more li > button rule').toBeTruthy();
    expect(declarationsOf(rule)).toEqual(['width: 100%']);
  });

  test("below 724 every item in More's list has 6px side padding, and the tab row's own tiles are not reached", () => {
    const selector = '.shell__tabs .shell__more li .shell__place';
    const rule = rules.find((r) => r.selector === selector && r.media === PHONE_MEDIA);
    expect(rule, `expected a phone-block ${selector} rule`).toBeTruthy();
    expect(declarationsOf(rule)).toEqual(['padding-inline: var(--gap-xs)']);
    expect(rules.filter((r) => r.selector === selector && r.media === undefined)).toEqual([]);
  });

  test("the rail's .shell__divider is unchanged, so the rail keeps its 20px side margins", () => {
    const rule = rules.find((r) => r.selector === '.shell__divider' && r.media === undefined);
    expect(rule, 'expected a top-level .shell__divider rule').toBeTruthy();
    expect(declarationsOf(rule)).toEqual([
      'border: none',
      'border-top: var(--app-rule-row) solid var(--app-divider)',
      'margin: var(--gap-xs) var(--gap-m)',
    ]);
  });
});

describe('a button place keeps its box under a pointer (sketch 011 decision 54; Mark\'s List fix-header-import-export-hover-shrink; quick 261005-w3j)', () => {
  const paddingOf = (selector) => {
    const rule = rules.find((r) => r.selector === selector && r.media === undefined);
    expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
    const decl = rule.declarations.split(';').map((d) => d.trim()).find((d) => d.startsWith('padding:'));
    return decl ? decl.slice('padding:'.length).trim() : '';
  };

  test("button.shell__place states the same padding as .shell__place, so button:hover's 6px cannot shrink it", () => {
    const buttonPadding = paddingOf('button.shell__place');
    expect(buttonPadding, 'expected button.shell__place to state a padding').not.toBe('');
    expect(buttonPadding).toBe(paddingOf('.shell__place'));
  });
});

describe('The Import error panel (sketch 011 decision 52 B; Mark 2026-10-05)', () => {
  const declarationsOf = (rule) => rule.declarations.split(';').map((d) => d.trim()).filter(Boolean);
  const topRule = (selector) => {
    const rule = rules.find((r) => r.selector === selector && r.media === undefined);
    expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
    return rule;
  };

  test('the panel is fixed under the bar at the right gutter, over the page, on tokens only', () => {
    expect(declarationsOf(topRule('.shell__import-errors')).sort()).toEqual(
      [
        'position: fixed',
        'z-index: var(--app-z-import-errors)',
        'inset-block-start: var(--app-size-header-h)',
        'inset-inline-end: max(var(--gap-page), calc((100% - var(--app-frame-max)) / 2 + var(--gap-page)))',
        'width: var(--app-size-import-errors-w)',
        'margin-block-start: var(--gap-xs)',
        'box-sizing: border-box',
        'display: flex',
        'flex-direction: column',
        'gap: var(--gap-xs)',
        'padding: var(--gap-s) var(--gap-s) var(--gap-s) var(--gap-m)',
        'background: var(--app-background)',
        'border: var(--app-rule-row) solid var(--app-divider)',
        'border-radius: var(--app-radius-control)',
        'font-family: var(--face-grotesk)',
        'color: var(--app-text)',
      ].sort(),
    );
  });

  test('below 724 the panel is fixed above the tab row at the page gutters', () => {
    const rule = rules.find((r) => r.selector === '.shell__import-errors' && r.media === PHONE_MEDIA);
    expect(rule, 'expected a phone-block .shell__import-errors rule').toBeTruthy();
    expect(declarationsOf(rule).sort()).toEqual(
      [
        'inset-block-start: auto',
        'inset-block-end: calc(var(--app-size-tab-h) + var(--gap-xs))',
        'inset-inline: var(--gap-page)',
        'width: auto',
        'margin-block-start: 0',
      ].sort(),
    );
  });

  test("the head, title, count and list carry the board's values", () => {
    expect(declarationsOf(topRule('.shell__import-errors-head')).sort()).toEqual(
      ['display: flex', 'align-items: center', 'justify-content: space-between', 'gap: var(--gap-s)'].sort(),
    );
    expect(declarationsOf(topRule('.shell__import-errors-title')).sort()).toEqual(
      [
        'margin: 0',
        'font-size: var(--app-size-meta)',
        'font-weight: 600',
        'line-height: var(--app-import-errors-title-leading)',
      ].sort(),
    );
    expect(declarationsOf(topRule('.shell__import-errors-count')).sort()).toEqual(
      [
        'margin: 0',
        'color: var(--app-text-secondary)',
        'font-size: var(--app-size-label)',
        'line-height: var(--app-import-errors-leading)',
      ].sort(),
    );
    expect(declarationsOf(topRule('.shell__import-errors-list')).sort()).toEqual(
      [
        'margin: 0',
        'padding-left: var(--gap-s)',
        'font-size: var(--app-size-label)',
        'line-height: var(--app-import-errors-leading)',
        'max-height: calc(6 * var(--app-import-errors-leading) * 1em)',
        'overflow-y: auto',
        'overflow-wrap: anywhere',
      ].sort(),
    );
  });

  test('no panel rule declares flex-basis, and none targets the Close by itself', () => {
    const panelRules = rules.filter((r) => r.selector.includes('.shell__import-errors'));
    for (const rule of panelRules) expect(rule.declarations).not.toMatch(/flex-basis/);
    for (const rule of panelRules) {
      expect(rule.selector).not.toMatch(/button|\.shell__place/);
    }
  });

  test('the width and the two leadings are tokens', () => {
    expect(tokens['--app-size-import-errors-w']).toBe('480px');
    expect(tokens['--app-import-errors-title-leading']).toBe('1.3');
    expect(tokens['--app-import-errors-leading']).toBe('1.5');
  });
});

describe('the ultra-wide frame: one block capped at --app-frame-max and centred (sketch 011 decision 59; decide-ultrawide-frame centred, Mark 2026-10-26; quick 261025-uge)', () => {
  const declarationsOf = (rule) => rule.declarations.split(';').map((d) => d.trim()).filter(Boolean);
  const topRule = (selector) => {
    const rule = rules.find((r) => r.selector === selector && r.media === undefined);
    expect(rule, `expected a top-level ${selector} rule`).toBeTruthy();
    return rule;
  };
  const SHARED_EDGE = 'max(var(--gap-page), calc((100% - var(--app-frame-max)) / 2 + var(--gap-page)))';

  test('--app-frame-max is the rail plus the notebook plus its two gutters, 1770', () => {
    expect(tokens['--app-frame-max']).toBe(
      'calc(var(--app-size-nav-w) + var(--app-notebook-content-max) + 2 * var(--app-notebook-gutter))',
    );
    expect(
      resolveTokenPx(tokens, '--app-size-nav-w') +
        resolveTokenPx(tokens, '--app-notebook-content-max') +
        2 * resolveTokenPx(tokens, '--app-notebook-gutter'),
    ).toBe(1770);
  });

  test('.shell__body fills the window up to the frame and centres there, and adds no containing block', () => {
    expect(declarationsOf(topRule('.shell__body')).sort()).toEqual(
      ['display: flex', 'flex: 1 1 auto', 'margin-inline: auto', 'max-width: var(--app-frame-max)', 'width: 100%'].sort(),
    );
  });

  test('.shell__head sets the wordmark and the tools over the block edges, after its padding shorthand', () => {
    const decls = declarationsOf(topRule('.shell__head'));
    const shorthand = decls.findIndex((d) => d.startsWith('padding:'));
    const inline = decls.indexOf(`padding-inline: ${SHARED_EDGE}`);
    expect(shorthand, 'expected the padding shorthand to stay').toBeGreaterThan(-1);
    expect(inline, 'expected the padding-inline declaration').toBeGreaterThan(-1);
    expect(inline).toBeGreaterThan(shorthand);
  });

  test('the Import error panel and the bar share one edge expression, so the panel stays under Import (decision 52 B)', () => {
    const edge = (selector, property) => {
      const decl = declarationsOf(topRule(selector)).find((d) => d.startsWith(`${property}:`));
      return decl ? decl.slice(property.length + 1).trim() : undefined;
    };
    expect(edge('.shell__head', 'padding-inline')).toBe(SHARED_EDGE);
    expect(edge('.shell__import-errors', 'inset-inline-end')).toBe(edge('.shell__head', 'padding-inline'));
  });

  test('no media rule reads --app-frame-max and the cap adds no breakpoint', () => {
    for (const rule of rules.filter((r) => r.media !== undefined)) {
      expect(rule.declarations).not.toMatch(/--app-frame-max/);
    }
    const conditions = [...new Set(rules.filter((r) => r.media !== undefined).map((r) => r.media))].sort();
    expect(conditions).toEqual(
      [PLACES_COLUMN_MEDIA, PLACES_PHONE_MEDIA, COARSE_MEDIA, FLYOUT_MEDIA, PHONE_MEDIA, HOVER_MEDIA].sort(),
    );
  });
});
