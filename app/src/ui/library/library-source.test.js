// The library's source rules (Phase 13, D-18, COMP-01): every stylesheet in ui/library/ and every
// library and /components file is read as text and held to the port rules, so a later component plan
// cannot drift from them without a red test. Each rule is a function over text, run on the real files
// and, in the "check bites" tests, on a planted fixture it must report. Node environment: no layout
// engine, so this proves what the source says, never a rendered pixel (the board check measures that).
//
// The port rules, as 13-03-PLAN.md states them: every selector part names an sc- class (no bare
// element, universal or attribute-only rule, the boards' [hidden] rule included); hover only inside a
// top-level @media (hover: hover) block; no !important, no literal; radii from the allowed set with 0
// only on the Sheet look; the focus ring in the ring's own tokens; no fallback corner (:where).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readAllRules } from '../../styles/css-source.js';

const LIBRARY_DIR = path.dirname(fileURLToPath(import.meta.url));
const UI_DIR = path.join(LIBRARY_DIR, '..');
const TOKENS_CSS = path.join(UI_DIR, '..', 'styles', 'tokens.css');

// A6 (Mark, 2026-11-30): the three page-only widths ComponentsPage.css may declare, by exact name.
const SPECIMEN_WIDTHS = ['--cp-specimen-w-300', '--cp-specimen-w-250', '--cp-specimen-w-420'];

// Copied from print.test.js: the two literal patterns. Its numeric font-weight and line-height checks
// are not copied: the boards' library CSS declares weights 400 to 800 and line-height normal.
const LENGTH = /(^|[^\w.-])-?\d*\.?\d+(px|pt|in|cm|mm|em|rem|vh|vw)\b/;
const COLOUR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;
const sansVars = (value) => value.replace(/var\([^)]*\)/g, ' ');

const ALLOWED_RADII = ['var(--app-radius-control)', 'var(--app-radius-word)', 'var(--app-radius-box)', '50%'];
const RING_OUTLINE = 'var(--focus-outline-width) solid var(--app-text)';
const RING_OFFSETS = ['var(--focus-outline-offset)', 'var(--focus-outline-offset-inline)'];

function declarationsOf(rule) {
  return rule.declarations
    .split(';')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const colon = entry.indexOf(':');
      return { property: entry.slice(0, colon).trim(), value: entry.slice(colon + 1).trim().replace(/\s+/g, ' ') };
    });
}

// Split at depth 0 (outside parentheses and brackets) wherever `isSep(char)` holds.
function splitOutside(text, isSep) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && isSep(ch)) {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}
const partsOf = (selector) => splitOutside(selector, (ch) => ch === ',');
const compoundsOf = (part) => splitOutside(part, (ch) => /[\s>+~]/.test(ch));

const at = (rule) => `${rule.media ? `@media ${rule.media} ` : ''}${rule.selector}`;

// ---- CSS rules: each takes readAllRules output and returns the offences ----

const CSS_RULES = {
  'no length or colour literal, one var() font-family, no !important': (rules) => {
    const out = [];
    for (const rule of rules) {
      for (const { property, value } of declarationsOf(rule)) {
        const bare = sansVars(value);
        if (LENGTH.test(bare)) out.push(`length literal: ${at(rule)} { ${property}: ${value} }`);
        if (COLOUR.test(bare)) out.push(`colour literal: ${at(rule)} { ${property}: ${value} }`);
        if (property === 'font-family' && !/^var\(--[\w-]+\)$/.test(value)) out.push(`font-family not one var(): ${at(rule)}`);
        if (/!important/i.test(value)) out.push(`!important: ${at(rule)} { ${property}: ${value} }`);
      }
    }
    return out;
  },
  'every selector part names an sc- class': (rules) =>
    rules.flatMap((rule) => partsOf(rule.selector).filter((part) => !part.includes('.sc-')).map((part) => `no sc- class: ${at(rule)} (part "${part}")`)),
  'hover only inside @media (hover: hover)': (rules) =>
    rules.filter((rule) => partsOf(rule.selector).some((part) => part.includes(':hover')) && rule.media !== '(hover: hover)').map((rule) => `:hover outside (hover: hover): ${at(rule)}`),
  'radii from the allowed set, 0 only on the Sheet look': (rules) => {
    const out = [];
    for (const rule of rules) {
      for (const { property, value } of declarationsOf(rule)) {
        if (!/^border(-(top|bottom)-(left|right))?-radius$/.test(property)) continue;
        for (const token of value.split(/\s+/)) {
          const ok = ALLOWED_RADII.includes(token) || (token === '0' && rule.selector.includes('[data-look="sheet"]'));
          if (!ok) out.push(`radius ${token}: ${at(rule)} { ${property}: ${value} }`);
        }
      }
    }
    return out;
  },
  'every focus outline is in the ring tokens': (rules) => {
    const out = [];
    for (const rule of rules.filter((r) => /:focus(-visible)?(?![\w-])|\[data-state="focus"\]/.test(r.selector))) {
      for (const { property, value } of declarationsOf(rule)) {
        if (property === 'outline' && value !== RING_OUTLINE) out.push(`outline ${value}: ${at(rule)}`);
        if (property === 'outline-offset' && !RING_OFFSETS.includes(value)) out.push(`outline-offset ${value}: ${at(rule)}`);
      }
    }
    return out;
  },
  'no zero-specificity fallback corner (:where)': (rules) => rules.filter((rule) => rule.selector.includes(':where(')).map((rule) => `:where(: ${at(rule)}`),
  'data-look sits only on a compound that also holds an sc- class': (rules) =>
    rules.flatMap((rule) =>
      partsOf(rule.selector).flatMap((part) =>
        compoundsOf(part)
          .filter((compound) => compound.includes('data-look') && !compound.includes('.sc-'))
          .map((compound) => `data-look without an sc- class on its compound "${compound}": ${at(rule)}`),
      ),
    ),
};

// The page frame: no sc- selector, no literal outside the three specimen widths, each declared once.
function pageCssOffences(css) {
  const rules = readAllRules(css);
  const out = [];
  const declared = [];
  for (const rule of rules) {
    if (rule.selector.includes('.sc-')) out.push(`sc- selector: ${at(rule)}`);
    for (const { property, value } of declarationsOf(rule)) {
      if (property.startsWith('--cp-specimen-w-')) {
        declared.push(property);
        if (!SPECIMEN_WIDTHS.includes(property)) out.push(`specimen width not approved (A6): ${property}`);
        continue;
      }
      const bare = sansVars(value);
      if (LENGTH.test(bare)) out.push(`length literal: ${at(rule)} { ${property}: ${value} }`);
      if (COLOUR.test(bare)) out.push(`colour literal: ${at(rule)} { ${property}: ${value} }`);
    }
  }
  for (const name of SPECIMEN_WIDTHS) {
    if (declared.filter((d) => d === name).length > 1) out.push(`${name} declared more than once`);
  }
  return out;
}

// A specimen width named anywhere else: a library stylesheet or tokens.css, read as text.
const namesSpecimenWidth = (text) => /--cp-specimen-w-/.test(text);

// ---- JSX rules: each takes comment-stripped source ----

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|(^|[ \t])\/\/.*$/gm, (match, lead = '') => lead + match.slice(lead.length).replace(/[^\n]/g, ' '));
}

// The index just past the closing angle bracket of the tag whose name ends at `from` (a copy of
// tabindex-scan.test.js's file-local helper).
function tagEnd(source, from) {
  let depth = 0;
  for (let i = from; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (depth === 0 && (ch === '"' || ch === "'")) {
      const close = source.indexOf(ch, i + 1);
      if (close === -1) break;
      i = close;
    } else if (depth === 0 && ch === '>') return i + 1;
  }
  return source.length;
}

const rawHtmlProp = (clean) => (clean.includes('dangerouslySetInnerHTML') ? ['dangerouslySetInnerHTML'] : []);

function storeImports(clean) {
  const out = [];
  for (const m of clean.matchAll(/\bimport\b[^;'"]*?(?:\bfrom\s*)?(['"])([^'"]+)\1/g)) {
    if (/\/store\/|\/domain\/|\/data\/|CatalogContext|useRecipeData/.test(m[0])) out.push(m[0].replace(/\s+/g, ' '));
  }
  return out;
}

// A JSX element carrying a disabled attribute: the opening tag's text with every {...} emptied, so a
// handler that merely names `disabled` is not an attribute, then `disabled` after whitespace.
function disabledAttributes(clean) {
  const out = [];
  for (const m of clean.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    let text = clean.slice(m.index, tagEnd(clean, m.index + m[0].length));
    let depth = 0;
    let flat = '';
    for (const ch of text) {
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (depth === 0) flat += ch;
    }
    if (/\sdisabled(?=[\s=/>])/.test(flat)) out.push(`<${m[1]}> carries disabled`);
  }
  return out;
}

const importsOwnStylesheet = (name, clean) => new RegExp(`import\\s+['"]\\./${name}\\.css['"]`).test(clean);

// ---- the real files ----

const libraryFiles = readdirSync(LIBRARY_DIR).filter((name) => !name.includes('.test.'));
const libraryCss = libraryFiles.filter((name) => name.endsWith('.css'));
const libraryJs = libraryFiles.filter((name) => /\.(jsx|js)$/.test(name));
const libraryJsx = libraryFiles.filter((name) => name.endsWith('.jsx'));
const componentFiles = readdirSync(UI_DIR).filter((name) => /^Components.*\.(jsx|css)$/.test(name) && !name.includes('.test.'));
const pageJs = componentFiles.filter((name) => name.endsWith('.jsx'));
const pageCss = componentFiles.filter((name) => name.endsWith('.css'));
const readLib = (name) => readFileSync(path.join(LIBRARY_DIR, name), 'utf8');
const readUi = (name) => readFileSync(path.join(UI_DIR, name), 'utf8');

describe('the library CSS follows the port rules (D-18)', () => {
  it('finds the library stylesheets it should', () => {
    expect(libraryCss).toEqual(expect.arrayContaining(['base.css', 'Button.css']));
  });

  it.each(libraryCss)('%s parses: only top-level @media, nothing deeper', (name) => {
    expect(() => readAllRules(readLib(name))).not.toThrow();
  });

  describe.each(Object.entries(CSS_RULES))('%s', (_title, check) => {
    it.each(libraryCss)('%s has no offence', (name) => {
      expect(check(readAllRules(readLib(name)))).toEqual([]);
    });
  });
});

describe('each CSS rule can fail: planted fixtures (the check bites)', () => {
  const planted = (css, title) => CSS_RULES[title](readAllRules(css));

  it.each([
    ['.sc-x { margin: 12px; }', 'length literal'],
    ['.sc-x { padding: calc(var(--gap-s) + 2px); }', 'length literal'],
    ['.sc-x { color: #fff; }', 'colour literal'],
    ['.sc-x { color: rgb(0, 0, 0); }', 'colour literal'],
    ['.sc-x { font-family: Georgia, serif; }', 'font-family not one var()'],
    ['.sc-x { color: var(--app-text) !important; }', '!important'],
  ])('a planted %s is reported (%s)', (css, label) => {
    const found = planted(css, 'no length or colour literal, one var() font-family, no !important');
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]).toContain(label);
  });

  it('a value that only reads tokens, and weights and keywords, pass the literal rule', () => {
    const css = '.sc-x { font-weight: 800; line-height: normal; margin: calc(-1 * var(--app-pad-word)); font-family: var(--face-grotesk); max-width: 100%; }';
    expect(planted(css, 'no length or colour literal, one var() font-family, no !important')).toEqual([]);
  });

  it('a bare button, an attribute-only or a universal selector part is reported; .sc-link--back span passes', () => {
    const title = 'every selector part names an sc- class';
    expect(planted('button { color: var(--app-text); }', title)).toHaveLength(1);
    expect(planted('[hidden] { display: none; }', title)).toHaveLength(1);
    expect(planted('.sc-a, * { color: var(--app-text); }', title)).toHaveLength(1);
    expect(planted('.sc-link--back span { color: var(--app-text); }', title)).toEqual([]);
  });

  it(':hover outside the (hover: hover) block is reported; inside it is not', () => {
    const title = 'hover only inside @media (hover: hover)';
    expect(planted('.sc-x:hover { color: var(--app-text); }', title)).toHaveLength(1);
    expect(planted('@media (pointer: coarse) { .sc-x:hover { color: var(--app-text); } }', title)).toHaveLength(1);
    expect(planted('@media (hover: hover) { .sc-x:hover { color: var(--app-text); } }', title)).toEqual([]);
    expect(planted('.sc-x[data-state="hover"] { color: var(--app-text); }', title)).toEqual([]);
  });

  it('a 2px radius, an App radius of 0 and a corner longhand off the set are reported; the Sheet look may be 0', () => {
    const title = 'radii from the allowed set, 0 only on the Sheet look';
    expect(planted('.sc-x { border-radius: 2px; }', title)).toHaveLength(1);
    expect(planted('.sc-x { border-radius: 0; }', title)).toHaveLength(1);
    expect(planted('.sc-x { border-top-left-radius: var(--app-radius-rail); }', title)).toHaveLength(1);
    expect(planted('.sc-x[data-look="sheet"] { border-radius: 0; }', title)).toEqual([]);
    expect(planted('.sc-x { border-radius: var(--app-radius-control); } .sc-y { border-radius: 50%; } .sc-z { border-radius: var(--app-radius-word); }', title)).toEqual([]);
  });

  it('a focus outline in another colour, width or offset is reported; the ring tokens pass', () => {
    const title = 'every focus outline is in the ring tokens';
    expect(planted('.sc-x:focus-visible { outline: 2px solid var(--app-blue); }', title)).toHaveLength(1);
    expect(planted('.sc-x:focus { outline: var(--focus-outline-width) solid var(--app-blue-text); }', title)).toHaveLength(1);
    expect(planted('.sc-x[data-state="focus"] { outline-offset: var(--gap-s); }', title)).toHaveLength(1);
    expect(planted('.sc-x:focus-visible { outline: var(--focus-outline-width) solid var(--app-text); outline-offset: var(--focus-outline-offset-inline); }', title)).toEqual([]);
  });

  it('a :where( rule is reported', () => {
    expect(planted(':where(.sc-x) { border-radius: var(--app-radius-control); }', 'no zero-specificity fallback corner (:where)')).toHaveLength(1);
  });

  it('data-look on an ancestor compound is reported; on an sc- compound it is not', () => {
    const title = 'data-look sits only on a compound that also holds an sc- class';
    expect(planted('[data-look="sheet"] .sc-x { color: var(--app-text); }', title)).toHaveLength(1);
    expect(planted('.sc-x[data-look="sheet"] { color: var(--app-text); }', title)).toEqual([]);
  });

  it('a stylesheet with an at-rule other than a top-level @media does not parse', () => {
    expect(() => readAllRules('@supports (display: grid) { .sc-x { color: var(--app-text); } }')).toThrow();
  });
});

describe('ComponentsPage.css holds no literal outside the three approved specimen widths (A6, Mark 2026-11-30)', () => {
  it('finds the page stylesheet', () => {
    expect(pageCss).toContain('ComponentsPage.css');
  });

  it.each(pageCss)('%s has no sc- selector, no literal and no unapproved or repeated specimen width', (name) => {
    expect(pageCssOffences(readUi(name))).toEqual([]);
  });

  it('a fourth specimen name, a repeated one and any other px literal are reported; the three names, once each, pass', () => {
    expect(pageCssOffences('.cp-page { --cp-specimen-w-500: 500px; }')).toEqual(['specimen width not approved (A6): --cp-specimen-w-500']);
    expect(pageCssOffences('.cp-page { --cp-specimen-w-500: var(--gap-l); }')).toHaveLength(1);
    expect(pageCssOffences('.cp-page { --cp-specimen-w-420: 420px; --cp-specimen-w-420: 420px; }')).toEqual(['--cp-specimen-w-420 declared more than once']);
    expect(pageCssOffences('.cp-page { margin-top: 12px; }')).toHaveLength(1);
    expect(pageCssOffences('.cp-page { color: #fff; }')).toHaveLength(1);
    expect(pageCssOffences('.cp-page .sc-btn { color: var(--app-text); }')).toHaveLength(1);
    const ok = '.cp-page { --cp-specimen-w-300: 300px; --cp-specimen-w-250: 250px; --cp-specimen-w-420: 420px; width: var(--cp-specimen-w-300); }';
    expect(pageCssOffences(ok)).toEqual([]);
  });

  it('no library stylesheet, library script and not tokens.css names a specimen width', () => {
    for (const name of [...libraryCss, ...libraryJs]) expect(namesSpecimenWidth(readLib(name)), name).toBe(false);
    expect(namesSpecimenWidth(readFileSync(TOKENS_CSS, 'utf8')), 'styles/tokens.css').toBe(false);
  });

  it('a planted library stylesheet or tokens.css text naming a specimen width is reported', () => {
    expect(namesSpecimenWidth('.sc-x { width: var(--cp-specimen-w-300); }')).toBe(true);
    expect(namesSpecimenWidth(':root { --cp-specimen-w-420: 420px; }')).toBe(true);
    expect(namesSpecimenWidth(':root { --app-pad-word: 4px; }')).toBe(false);
  });
});

describe('the library and /components JSX follow the source rules (COMP-01, D-04, T-13-07, T-13-11)', () => {
  const real = [
    ...libraryJs.map((name) => ({ label: `ui/library/${name}`, clean: stripComments(readLib(name)) })),
    ...pageJs.map((name) => ({ label: `ui/${name}`, clean: stripComments(readUi(name)) })),
  ];

  it('finds the files it should', () => {
    const labels = real.map((f) => f.label);
    expect(labels).toEqual(expect.arrayContaining(['ui/library/Button.jsx', 'ui/ComponentsPage.jsx', 'ui/ComponentsActions.jsx']));
  });

  it.each(real.map((f) => [f.label, f]))('%s has no raw-HTML prop and no store, domain, data or catalog import', (_label, file) => {
    expect(rawHtmlProp(file.clean)).toEqual([]);
    expect(storeImports(file.clean)).toEqual([]);
  });

  it.each(libraryJsx.map((name) => [name, stripComments(readLib(name))]))('%s: no element carries a disabled attribute', (_name, clean) => {
    expect(disabledAttributes(clean)).toEqual([]);
  });

  it.each(libraryJsx.map((name) => [name, stripComments(readLib(name))]))('%s imports its own stylesheet', (name, clean) => {
    expect(importsOwnStylesheet(name.replace(/\.jsx$/, ''), clean)).toBe(true);
  });

  it('the JSX rules can fail: planted sources are reported', () => {
    expect(rawHtmlProp('<p dangerouslySetInnerHTML={{ __html: x }} />')).toHaveLength(1);
    expect(storeImports("import { repo } from '../store/repository.js';")).toHaveLength(1);
    expect(storeImports("import { x } from '../domain/balance.js';")).toHaveLength(1);
    expect(storeImports("import { x } from '../data/seed.js';")).toHaveLength(1);
    expect(storeImports("import { CatalogContext } from './CatalogContext.jsx';")).toHaveLength(1);
    expect(storeImports("import { useRecipeData } from './hooks.js';")).toHaveLength(1);
    expect(storeImports("import { useState } from 'react';\nimport './Heading.css';")).toEqual([]);
    expect(disabledAttributes('<button type="button" disabled>Go</button>')).toHaveLength(1);
    expect(disabledAttributes('<Button disabled={busy}>Go</Button>')).toHaveLength(1);
    expect(disabledAttributes('<button onClick={() => (disabled ? 1 : 2)}>Go</button>')).toEqual([]);
    expect(disabledAttributes('export function Button({ type, disabled, ...rest }) {}\n<button {...rest}>Go</button>')).toEqual([]);
    expect(importsOwnStylesheet('Heading', "import './base.css';")).toBe(false);
    expect(importsOwnStylesheet('Heading', "import './Heading.css';")).toBe(true);
  });
});
