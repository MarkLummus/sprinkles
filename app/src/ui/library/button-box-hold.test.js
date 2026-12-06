// Guards Mark's List bug-p13-press-changes-size. On the iPad, Safari keeps :hover on a button after a tap,
// and app.css's button:hover (border-width and padding) is not inside a hover media query, so a tapped
// library Button lost 26px of width (Filled, Outline) or grew 12px taller (the Word). The library answers
// by restating each rest box outside any media query, with no state in the selector, at two class-level
// parts that outrank button:hover on every device.
//
// Node cannot evaluate :hover, so this test reads the CSS as text through readAllRules, as
// library-source.test.js does. The board check and the task's WebKit tap probe measure the rendered boxes.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readAllRules } from '../../styles/css-source.js';

const LIBRARY_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_CSS = path.join(LIBRARY_DIR, '..', '..', 'styles', 'app.css');

const rulesOf = (file) => readAllRules(readFileSync(file, 'utf8'));
const BUTTON_RULES = rulesOf(path.join(LIBRARY_DIR, 'Button.css'));
const TEXTLINK_RULES = rulesOf(path.join(LIBRARY_DIR, 'TextLink.css'));
const BARBUTTON_RULES = rulesOf(path.join(LIBRARY_DIR, 'BarButton.css'));
const APP_RULES = rulesOf(APP_CSS);

// "prop: value; prop: value" to { prop: value }, whitespace in a value collapsed.
function declarationMap(rule) {
  const map = {};
  for (const entry of rule.declarations.split(';')) {
    const text = entry.trim();
    if (!text) continue;
    const colon = text.indexOf(':');
    map[text.slice(0, colon).trim()] = text.slice(colon + 1).trim().replace(/\s+/g, ' ');
  }
  return map;
}

// Split a selector list at commas outside parentheses and brackets.
function partsOf(selector) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of selector) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && ch === ',') {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

// [ids, class-level, types] for one selector part. Class-level counts classes, attribute selectors and
// pseudo-classes. Pseudo-elements count for nothing. Types are the element names that lead a compound.
function specificity(part) {
  let rest = part.replace(/::[\w-]+(\([^)]*\))?/g, '');
  const attributes = (rest.match(/\[[^\]]*\]/g) || []).length;
  rest = rest.replace(/\[[^\]]*\]/g, '');
  const ids = (rest.match(/#[\w-]+/g) || []).length;
  const classes = (rest.match(/\.[\w-]+/g) || []).length;
  const pseudos = (rest.match(/:[\w-]+(\([^)]*\))?/g) || []).length;
  const types = rest
    .split(/[\s>+~]+/)
    .filter((compound) => /^[a-zA-Z][\w-]*/.test(compound)).length;
  return [ids, classes + attributes + pseudos, types];
}

// Lexicographic: negative when a is below b, 0 when equal, positive when a is above b.
function compareSpecificity(a, b) {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

const showSpec = (spec) => `(${spec.join(',')})`;
const namesState = (part) => /:hover|:active|\[data-state=|\[data-busy/.test(part);
const noState = (part) => !part.includes(':') && !part.includes('[');
const at = (rule) => `${rule.media ? `@media ${rule.media} ` : ''}${rule.selector}`;

// The unscoped app.css rule this test is about: a part button:hover outside any media query.
function appButtonHover() {
  const rule = APP_RULES.find((r) => !r.media && partsOf(r.selector).includes('button:hover'));
  if (!rule) return null;
  return { rule, spec: specificity('button:hover'), declarations: declarationMap(rule) };
}

// Rest values read from the rest rules, never typed here.
function btnRest() {
  const rule = BUTTON_RULES.find((r) => !r.media && r.selector === '.sc-btn');
  const decl = rule ? declarationMap(rule) : {};
  const borderWidth = (decl.border || '').split(' ')[0];
  return { padding: decl.padding, borderWidth };
}
function linkRest() {
  const rule = TEXTLINK_RULES.find((r) => !r.media && r.selector === '.sc-link');
  return { padding: rule ? declarationMap(rule).padding : undefined };
}

// The hold parts, found by shape, with the rule that carries them.
function btnHold() {
  for (const rule of BUTTON_RULES.filter((r) => !r.media)) {
    for (const part of partsOf(rule.selector)) {
      if (/^(\.sc-btn){2,}$/.test(part)) return { part, rule, spec: specificity(part), declarations: declarationMap(rule) };
    }
  }
  return null;
}
function wordHold() {
  for (const rule of BUTTON_RULES.filter((r) => !r.media)) {
    for (const part of partsOf(rule.selector)) {
      const classes = part.split('.').filter(Boolean);
      const only = part.startsWith('.') && classes.every((name) => name === 'sc-link' || name === 'sc-link--word');
      if (only && classes.includes('sc-link--word') && noState(part) && declarationMap(rule).padding !== undefined) {
        return { part, rule, spec: specificity(part), declarations: declarationMap(rule) };
      }
    }
  }
  return null;
}

describe('a library Button keeps its rest box when :hover lingers after a tap (bug-p13-press-changes-size)', () => {
  it('threat: app.css button:hover sits outside any media query, sets padding and border-width, at (0,1,1)', () => {
    const hover = appButtonHover();
    expect(hover, 'app.css has no unscoped button:hover rule').not.toBeNull();
    expect(hover.declarations['padding']).toBeDefined();
    expect(hover.declarations['border-width']).toBeDefined();
    expect(hover.spec).toEqual([0, 1, 1]);
  });

  it('Filled and Outline: a stateless .sc-btn.sc-btn rule outside any media query restates the rest box above button:hover', () => {
    const hover = appButtonHover();
    const rest = btnRest();
    const hold = btnHold();
    expect(hold, 'Button.css has no stateless repeated .sc-btn rule outside a media query').not.toBeNull();
    expect(noState(hold.part)).toBe(true);
    expect(compareSpecificity(hold.spec, hover.spec)).toBeGreaterThan(0);
    expect(hold.declarations['border-width']).toBe(rest.borderWidth);
    expect(hold.declarations['padding']).toBe(rest.padding);
  });

  it('the Word: .sc-link.sc-link--word restates TextLink.css\'s rest padding above button:hover, with no state', () => {
    const hover = appButtonHover();
    const rest = linkRest();
    const hold = wordHold();
    expect(hold, 'Button.css .sc-link.sc-link--word declares no padding outside a media query').not.toBeNull();
    expect(compareSpecificity(hold.spec, hover.spec)).toBeGreaterThan(0);
    expect(hold.declarations['padding']).toBe(rest.padding);
  });

  it('every library hover rule that sets padding or a border width belongs to .sc-btn or .sc-link--word, which the holds cover', () => {
    const offences = [];
    for (const file of readdirSync(LIBRARY_DIR).filter((name) => name.endsWith('.css'))) {
      for (const rule of rulesOf(path.join(LIBRARY_DIR, file))) {
        if (!partsOf(rule.selector).some((part) => part.includes(':hover'))) continue;
        const decl = declarationMap(rule);
        if (!('padding' in decl || 'border-width' in decl || 'border' in decl)) continue;
        if (!/\.sc-btn\b|\.sc-link--word\b/.test(rule.selector)) offences.push(`${file}: ${at(rule)}`);
      }
    }
    expect(offences).toEqual([]);
  });

  it('every state part that draws a box other than rest outranks that component\'s hold', () => {
    const btn = btnHold();
    const word = wordHold();
    const rest = btnRest();
    const wordRest = linkRest();
    const offences = [];
    for (const rule of BUTTON_RULES) {
      const decl = declarationMap(rule);
      for (const part of partsOf(rule.selector).filter(namesState)) {
        const isWord = part.includes('.sc-link--word');
        const isBtn = part.includes('.sc-btn');
        if (!isWord && !isBtn) continue;
        const restPadding = isWord ? wordRest.padding : rest.padding;
        const differs =
          (decl.padding !== undefined && decl.padding !== restPadding) ||
          (!isWord && decl['border-width'] !== undefined && decl['border-width'] !== rest.borderWidth);
        if (!differs) continue;
        const hold = isWord ? word : btn;
        if (!hold) offences.push(`${at(rule)} (part "${part}") draws a box other than rest and there is no hold to outrank`);
        else if (compareSpecificity(specificity(part), hold.spec) <= 0) {
          offences.push(`${at(rule)} (part "${part}" ${showSpec(specificity(part))}) does not outrank the hold "${hold.part}" ${showSpec(hold.spec)}`);
        }
      }
    }
    expect(offences).toEqual([]);
  });
});

describe('the Bar button keeps its rest box when :hover lingers after a tap (Phase 15, decision 41)', () => {
  const stateless = BARBUTTON_RULES.filter((r) => !r.media && partsOf(r.selector).some((part) => /^(\.sc-barbtn){2,}$/.test(part)));

  it('a stateless .sc-barbtn.sc-barbtn rule outside any media query restates border-width and padding above button:hover', () => {
    const hover = appButtonHover();
    const rest = BARBUTTON_RULES.find((r) => !r.media && r.selector === '.sc-barbtn');
    expect(rest, 'BarButton.css has no .sc-barbtn rule').toBeDefined();
    const restPadding = declarationMap(rest).padding;
    expect(stateless).toHaveLength(1);
    const hold = declarationMap(stateless[0]);
    const part = partsOf(stateless[0].selector)[0];
    expect(noState(part)).toBe(true);
    expect(compareSpecificity(specificity(part), hover.spec)).toBeGreaterThan(0);
    expect(hold['border-width']).toBe('0');
    expect(hold.padding).toBe(restPadding);
  });

  it('pressed, held and busy are one rule on the repeated class, with background var(--app-surface-pressed)', () => {
    const rule = BARBUTTON_RULES.find((r) => !r.media && partsOf(r.selector).some((part) => part.includes(':active')));
    expect(rule, 'BarButton.css has no :active rule').toBeDefined();
    expect(partsOf(rule.selector)).toEqual([
      '.sc-barbtn.sc-barbtn:active',
      '.sc-barbtn.sc-barbtn[data-state="pressed"]',
      '.sc-barbtn.sc-barbtn[aria-busy="true"]',
    ]);
    expect(declarationMap(rule)).toEqual({ background: 'var(--app-surface-pressed)' });
  });

  it('the pressed parts outrank the hover rule, whatever order they stand in', () => {
    const hoverRule = BARBUTTON_RULES.find((r) => r.media && r.selector === '.sc-barbtn:hover');
    expect(hoverRule, 'BarButton.css has no .sc-barbtn:hover rule in a media query').toBeDefined();
    expect(hoverRule.media).toBe('(hover: hover)');
    const rule = BARBUTTON_RULES.find((r) => !r.media && partsOf(r.selector).some((part) => part.includes(':active')));
    for (const part of partsOf(rule.selector)) {
      expect(specificity(part)).toEqual([0, 3, 0]);
      expect(compareSpecificity(specificity(part), specificity('.sc-barbtn:hover'))).toBeGreaterThan(0);
    }
  });

  it('no hover rule of the Bar button sets padding or a border width, so the hold above is all it needs', () => {
    for (const rule of BARBUTTON_RULES.filter((r) => partsOf(r.selector).some((part) => part.includes(':hover')))) {
      const decl = declarationMap(rule);
      expect('padding' in decl || 'border-width' in decl || 'border' in decl).toBe(false);
    }
  });
});
