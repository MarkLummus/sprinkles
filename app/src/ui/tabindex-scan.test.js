// Guards two rules. First: every link, button, radio, checkbox and select the
// app renders is an explicit Tab stop, a literal tabIndex={0} on the tag.
// Second (D-19): raw buttons, checkboxes, radios and selects live only in the
// four shared components (Button.jsx, Checkbox.jsx, Radio.jsx, Select.jsx),
// which carry the first rule for every caller; the one allowlisted button
// below is the exemption. Select.jsx also carries the iPad's Tab fix for a
// menu (bug-p12-tab-stuck-on-style-menu), so a raw select anywhere else would
// bring that bug back.
// WebKit without the
// tab-to-highlight preference (every browser on the iPad) Tabs only into text
// entry and into controls that carry an explicit tabindex; Chromium Tabs to
// every native control, so a Chromium run cannot prove the rule. The
// evidence and the exemption are in .planning/notes/2026-10-01-engineering-notes.md.
//
// The per-component tests keep pinning exact tag counts on rendered markup;
// this file pins presence everywhere, by reading every non-test .jsx under
// app/src as text. Known blind spots: an input whose type is computed and a
// tag built at runtime, neither of which a text scan sees.
//
// Phase 13 (COMP-03, D-09 to D-12) adds the guard for new pages: a file that is not on
// FROZEN_EXISTING_JSX and not under ui/library/ may hold no raw control, no raw heading, no
// react-router Link and no import of an old shared control, and a stylesheet outside the library
// may name no sc- class and, when it is new, may select only by its own classes. Known blind
// spots of a text scan, not closed here: a tag or component name computed at runtime, a control
// reached through a re-export or an alias of a library file, a namespace import used as
// <R.Link>, a library class name borrowed on a plain div in a new page, and an inherited
// property (colour, font) a new page's class sets on an ancestor of a library element. The scan
// reads .jsx files and stylesheets only.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The components that may hold a raw button, checkbox, radio or select (D-19):
// the four shared ones, and the library Button (Phase 13, D-05), which holds its
// own raw button beside them and never renders or imports ui/Button.jsx, and the library Bar button
// (Phase 15, decision 41), which holds its own raw button for the shell bar's Update, and the library Bar
// list (Phase 16, decision 45), whose Import and Export rows are its own raw buttons.
const SHARED_CONTROL_FILES = [
  'ui/Button.jsx',
  'ui/Checkbox.jsx',
  'ui/Radio.jsx',
  'ui/Select.jsx',
  'ui/library/Button.jsx',
  'ui/library/BarButton.jsx',
  'ui/library/BarList.jsx',
];

// The one exemption, to both rules. A stale entry fails the real-tree test,
// so it cannot outlive its tag.
const ALLOWLIST = [
  {
    file: 'ui/GraduatedRule.jsx',
    name: 'button',
    contains: 'tabIndex={tabIndex ?? 0}',
    reason:
      'FormulationNote passes -1 while the sheet is recording or developing, keeping the six figure rules off the Tab path there (they stay clickable); the default is 0 in every other state. FormulationNote.test.jsx pins both on rendered markup.',
  },
];

// The existing destinations at the phase-13 start (D-09), commit d640fb72: the non-test .jsx files
// under app/src. A file that is not on this list and not under ui/library/ is new, and the new-file
// rules below bind it. An entry is never added after the start. Regenerate with
//   git ls-tree -r --name-only d640fb72 -- app/src | grep '\.jsx$' | grep -v '\.test\.' | sed 's#^app/src/##'
// sorted by JavaScript's default order. The provenance check (this list equals d640fb72's tree)
// runs outside the app suite, in plan 13-04's verify and in 13-check.sh, so this suite reads no git
// object and runs on a shallow checkout or a source archive.
const PHASE_START = 'd640fb72';
const FROZEN_COUNT = 50;
const FROZEN_EXISTING_JSX = [
  'main.jsx',
  'router.jsx',
  'ui/Authored.jsx',
  'ui/AxisMark.jsx',
  'ui/BasisNote.jsx',
  'ui/BatchRow.jsx',
  'ui/Button.jsx',
  'ui/CatalogContext.jsx',
  'ui/Checkbox.jsx',
  'ui/CreationPage.jsx',
  'ui/CreationRoute.jsx',
  'ui/CreationSetup.jsx',
  'ui/CreationSteps.jsx',
  'ui/DerivedAdvisories.jsx',
  'ui/DeskOnly.jsx',
  'ui/EditRoute.jsx',
  'ui/FieldFeedback.jsx',
  'ui/FoldRow.jsx',
  'ui/FormulationNote.jsx',
  'ui/GoToBatch.jsx',
  'ui/GraduatedRule.jsx',
  'ui/Headnote.jsx',
  'ui/IngredientPicker.jsx',
  'ui/IngredientTable.jsx',
  'ui/IngredientsPlace.jsx',
  'ui/MarkOneField.jsx',
  'ui/Method.jsx',
  'ui/NotebookPlace.jsx',
  'ui/NotebookRedirects.jsx',
  'ui/PageNotice.jsx',
  'ui/PenFoot.jsx',
  'ui/Placeholder.jsx',
  'ui/PrintLogPages.jsx',
  'ui/PrintSheet.jsx',
  'ui/PrintSheetPages.jsx',
  'ui/Radio.jsx',
  'ui/RecipeBand.jsx',
  'ui/RecipeHistory.jsx',
  'ui/RecipeList.jsx',
  'ui/RecipePage.jsx',
  'ui/RecipeSheet.jsx',
  'ui/Segmented.jsx',
  'ui/Select.jsx',
  'ui/SheetCodeSearch.jsx',
  'ui/Shell.jsx',
  'ui/StepMoves.jsx',
  'ui/StepReading.jsx',
  'ui/UprightRail.jsx',
  'ui/VersionRow.jsx',
  'ui/catalog.fixtures.jsx',
];

// The seven stylesheets under app/src at the phase start (D-11, COMP-04): they keep their element
// rules. Every other stylesheet outside ui/library/ is new in this milestone.
const EXISTING_STYLESHEETS = [
  'styles/app.css',
  'styles/fonts.css',
  'styles/home.css',
  'styles/notebook.css',
  'styles/print.css',
  'styles/shell.css',
  'styles/tokens.css',
];

const LIBRARY_PREFIX = 'ui/library/';

const isNewFile = (label) => !FROZEN_EXISTING_JSX.includes(label) && !label.startsWith(LIBRARY_PREFIX);

// The five old shared controls a new file may not import (D-10); the library holds their
// replacements.
const OLD_SHARED_CONTROLS = ['ui/Button.jsx', 'ui/Checkbox.jsx', 'ui/Radio.jsx', 'ui/Select.jsx', 'ui/Segmented.jsx'];

// Blank every comment with spaces, keeping each newline and the string
// length, so a match index maps back to the raw line. One pass, so a comment
// opener inside another comment is not read twice; a line comment must begin
// the line or follow whitespace, so a URL's double slash survives.
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|(^|[ \t])\/\/.*$/gm, (match, lead = '') =>
    lead + match.slice(lead.length).replace(/[^\n]/g, ' '),
  );
}

// The index just past the closing angle bracket of the tag whose name ends at
// `from`. A greater-than sign inside braces (an arrow function) or inside a
// quoted attribute string does not end the tag.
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

// Every in-scope tag: an a, Link, NavLink, button or select, or an input
// whose literal type is radio or checkbox.
function inScopeTags(file, source) {
  const clean = stripComments(source);
  const tags = [];
  for (const match of clean.matchAll(/<(a|Link|NavLink|button|select|input)(?=[\s/>])/g)) {
    const text = clean.slice(match.index, tagEnd(clean, match.index + match[0].length));
    const name = match[1];
    if (name === 'input' && !/\btype=(?:"(?:radio|checkbox)"|'(?:radio|checkbox)')/.test(text)) continue;
    const line = clean.slice(0, match.index).split('\n').length;
    tags.push({ file, line, name, text });
  }
  return tags;
}

function scanSource(file, source) {
  return inScopeTags(file, source).filter((tag) => !tag.text.includes('tabIndex={0}'));
}

// The second rule: any in-scope button, select, or radio/checkbox input,
// found in a file that is not one of the shared components. A tabIndex={0}
// does not save it; the call site should render the shared component instead.
function rawControlsOutsideShared(file, source) {
  if (SHARED_CONTROL_FILES.includes(file)) return [];
  return inScopeTags(file, source).filter((tag) => ['button', 'select', 'input'].includes(tag.name));
}

function applyAllowlist(found, allowlist) {
  const used = new Set();
  const violations = found.filter((tag) => {
    const entry = allowlist.find((e) => e.file === tag.file && e.name === tag.name && tag.text.includes(e.contains));
    if (entry) used.add(entry);
    return !entry;
  });
  return { violations, stale: allowlist.filter((e) => !used.has(e)) };
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// Every import specifier of a source: `import x from '...'`, side-effect `import '...'` and
// `export ... from '...'`. Each hit is { spec, clause, index }.
function importSpecs(clean) {
  const found = [];
  const imports = /\bimport\s*(?:([^'";]*?)\bfrom\s*)?(['"])([^'"]+)\2/g;
  for (const m of clean.matchAll(imports)) found.push({ spec: m[3], clause: m[1] ?? '', index: m.index });
  const exports = /\bexport\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s*from\s*(['"])([^'"]+)\1/g;
  for (const m of clean.matchAll(exports)) found.push({ spec: m[2], clause: '', index: m.index });
  return found;
}

// The new-file rules (D-10): over a file that is neither on the frozen list nor under ui/library/.
// Each hit is { file, line, name, rule }.
function newFileViolations(label, source) {
  const clean = stripComments(source);
  const hits = [];
  for (const m of clean.matchAll(/<(a|button|input|select|textarea|h[1-6])(?=[\s/>])/g)) {
    hits.push({ file: label, line: lineOf(clean, m.index), name: m[1], rule: 'raw control or heading' });
  }
  for (const m of clean.matchAll(/<(Link|NavLink)(?=[\s/>])/g)) {
    hits.push({ file: label, line: lineOf(clean, m.index), name: m[1], rule: 'react-router Link used directly' });
  }
  for (const { spec, clause, index } of importSpecs(clean)) {
    if ((spec === 'react-router' || spec === 'react-router/dom') && /\b(Link|NavLink)\b/.test(clause)) {
      hits.push({ file: label, line: lineOf(clean, index), name: clause.match(/\b(Link|NavLink)\b/)[1], rule: 'react-router Link imported' });
    }
    if (spec.startsWith('.')) {
      let resolved = path.posix.normalize(path.posix.join(path.posix.dirname(label), spec));
      if (path.posix.extname(resolved) === '') resolved += '.jsx';
      if (OLD_SHARED_CONTROLS.includes(resolved)) {
        hits.push({ file: label, line: lineOf(clean, index), name: resolved, rule: 'old shared control import' });
      }
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

// Blank every CSS comment with spaces, keeping each newline, so a match index maps back to the
// raw line (css-source.js's stripCssComments drops the newlines inside a comment).
const blankCssComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

// Every selector prelude: the text before a `{` that does not start with `@`, with its line. Used
// instead of readAllRules because fonts.css holds an @font-face block that readAllRules refuses.
function selectorPreludes(css) {
  const clean = blankCssComments(css);
  const out = [];
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const text = m[1];
    const lead = text.length - text.trimStart().length;
    const prelude = text.trim();
    if (!prelude || prelude.startsWith('@')) continue;
    out.push({ prelude, line: lineOf(clean, m.index + lead) });
  }
  return out;
}

// Split a string at depth 0 (outside parentheses and brackets) wherever `isSep(char)` holds.
function splitOutside(text, isSep) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && isSep(ch)) {
      if (cur) parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
}

// D-11: no stylesheet outside ui/library/ has a selector naming an sc- class. The prelude is read,
// never a declaration, so var(--app-notebook-desc-leading) cannot be mistaken for one.
function stylesheetPrefixViolations(label, css) {
  if (label.startsWith(LIBRARY_PREFIX)) return [];
  return selectorPreludes(css)
    .filter(({ prelude }) => /\.sc-/.test(prelude))
    .map(({ prelude, line }) => ({ file: label, line, selector: prelude }));
}

// COMP-01: a new stylesheet selects only by its own classes. Every compound of every selector part
// must hold a class and must not start with an element type or the universal selector, so
// `.new-page button` cannot restyle a library control by where it sits.
function pageStylesheetViolations(label, css) {
  if (label.startsWith(LIBRARY_PREFIX) || EXISTING_STYLESHEETS.includes(label)) return [];
  const hits = [];
  for (const { prelude, line } of selectorPreludes(css)) {
    for (const part of splitOutside(prelude, (ch) => ch === ',')) {
      for (const compound of splitOutside(part.trim(), (ch) => /[\s>+~]/.test(ch))) {
        const withoutAttributes = compound.replace(/\[[^\]]*\]/g, '');
        if (/^[A-Za-z*]/.test(compound) || !/\.[\w-]/.test(withoutAttributes)) {
          hits.push({ file: label, line, selector: prelude, compound, rule: 'page stylesheet selects by element or without a class' });
        }
      }
    }
  }
  return hits;
}

// The frozen list's own checks, with no git object read: the count, the order, a duplicate, and a
// stale entry (one whose file is gone).
function frozenListProblems(list, existingLabels, count = FROZEN_COUNT) {
  const problems = [];
  if (list.length !== count) problems.push(`the list has ${list.length} entries, not ${count}`);
  if (list.some((entry, i) => i > 0 && list[i - 1] === entry)) problems.push('the list has a duplicate entry');
  if (list.join('\n') !== [...list].sort().join('\n')) problems.push('the list is not sorted');
  for (const entry of list) if (!existingLabels.includes(entry)) problems.push(`stale entry: ${entry} has no file`);
  return problems;
}

describe('the scan can fail: in-memory fixtures, no component read', () => {
  const kinds = [
    ['anchor', 'a', '<a href="/x">go</a>', '<a href="/x" tabIndex={0}>go</a>'],
    ['Link', 'Link', '<Link to="/x">go</Link>', '<Link to="/x" tabIndex={0}>go</Link>'],
    ['NavLink', 'NavLink', '<NavLink to="/x">go</NavLink>', '<NavLink to="/x" tabIndex={0}>go</NavLink>'],
    ['button', 'button', '<button type="button">go</button>', '<button type="button" tabIndex={0}>go</button>'],
    ['radio input', 'input', '<input type="radio" name="g" />', '<input type="radio" name="g" tabIndex={0} />'],
    ['checkbox input', 'input', '<input type="checkbox" />', '<input type="checkbox" tabIndex={0} />'],
    ['select', 'select', '<select><option>a</option></select>', '<select tabIndex={0}><option>a</option></select>'],
  ];

  it.each(kinds)('a %s without tabIndex is reported with file, line and tag name', (_kind, name, untagged) => {
    const found = scanSource('ui/Fixture.jsx', `const a = 1;\nconst b = (\n  ${untagged}\n);\n`);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'ui/Fixture.jsx', line: 3, name });
  });

  it.each(kinds)('a %s carrying tabIndex={0} is not reported', (_kind, _name, _untagged, tagged) => {
    expect(scanSource('ui/Fixture.jsx', `const x = (\n  ${tagged}\n);\n`)).toEqual([]);
  });

  it('a literal tabIndex={-1} on an in-scope tag is reported, since the rule is a literal zero', () => {
    const found = scanSource('ui/Fixture.jsx', '<button type="button" tabIndex={-1}>go</button>');
    expect(found).toHaveLength(1);
  });

  it('an arrow-function handler does not cut the tag short: tabIndex after it passes, absence is reported', () => {
    const tagged = '<button type="button" onClick={() => go(1)} tabIndex={0}>go</button>';
    const untagged = '<button type="button" onClick={() => go(1)}>go</button>';
    expect(scanSource('ui/Fixture.jsx', tagged)).toEqual([]);
    expect(scanSource('ui/Fixture.jsx', untagged)).toHaveLength(1);
  });

  it('a greater-than sign in an attribute string does not cut the tag short', () => {
    const tagged = '<Link to="/x" title="a > b" tabIndex={0}>go</Link>';
    const untagged = '<Link to="/x" title="a > b">go</Link>';
    expect(scanSource('ui/Fixture.jsx', tagged)).toEqual([]);
    expect(scanSource('ui/Fixture.jsx', untagged)).toHaveLength(1);
  });

  it('text, number, date and file inputs, textarea and look-alike names are never reported', () => {
    const source = [
      '<input type="text" />',
      '<input type="number" />',
      '<input type="date" />',
      '<input type="file" tabIndex={-1} />',
      '<input type={kind} />',
      '<textarea />',
      '<selection>x</selection>',
      '<Select>x</Select>',
      '<abbr>x</abbr>',
      '<article>x</article>',
      '<LinkButton>x</LinkButton>',
      '<NavLinkGroup>x</NavLinkGroup>',
    ].join('\n');
    expect(scanSource('ui/Fixture.jsx', source)).toEqual([]);
  });

  it('tags inside block, line and JSX comments are ignored', () => {
    const source = [
      '/* <button>old</button> */',
      '// <Link to="/x">old</Link>',
      '{/* <a href="/x">old</a> */}',
      'const x = 1; // <button>trailing</button>',
    ].join('\n');
    expect(scanSource('ui/Fixture.jsx', source)).toEqual([]);
  });

  it('a double slash inside a URL string does not hide the tag, and the line stays right', () => {
    const found = scanSource('ui/Fixture.jsx', 'x;\n<a href="http://x.test">go</a>\n');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ line: 2, name: 'a' });
  });

  it('a raw button outside the shared components is reported by the second rule even with tabIndex={0}; inside Button.jsx it is not', () => {
    const raw = '<button type="button" tabIndex={0}>go</button>';
    const found = rawControlsOutsideShared('ui/Fixture.jsx', `const a = 1;\n${raw}\n`);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'ui/Fixture.jsx', line: 2, name: 'button' });
    expect(rawControlsOutsideShared('ui/Button.jsx', raw)).toEqual([]);
  });

  it('a raw radio or checkbox input outside the shared components is reported by the second rule; Checkbox.jsx and Radio.jsx hold theirs', () => {
    const radio = '<input type="radio" name="g" tabIndex={0} />';
    const checkbox = '<input type="checkbox" tabIndex={0} />';
    expect(rawControlsOutsideShared('ui/Fixture.jsx', radio)).toHaveLength(1);
    expect(rawControlsOutsideShared('ui/Fixture.jsx', checkbox)).toHaveLength(1);
    expect(rawControlsOutsideShared('ui/Radio.jsx', radio)).toEqual([]);
    expect(rawControlsOutsideShared('ui/Checkbox.jsx', checkbox)).toEqual([]);
  });

  it('a raw select outside the shared components is reported by the second rule even with tabIndex={0}; Select.jsx holds its own', () => {
    const raw = '<select className="ink-field" tabIndex={0}>\n  <option>a</option>\n</select>';
    const found = rawControlsOutsideShared('ui/Fixture.jsx', `const a = 1;\n${raw}\n`);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'ui/Fixture.jsx', line: 2, name: 'select' });
    expect(rawControlsOutsideShared('ui/Select.jsx', raw)).toEqual([]);
  });

  it('the shared components, links and text inputs are not reported by the second rule', () => {
    const source = [
      '<Button>go</Button>',
      '<Checkbox />',
      '<Radio />',
      '<Select className="ink-field"><option>a</option></Select>',
      '<a href="/x" tabIndex={0}>go</a>',
      '<Link to="/x" tabIndex={0}>go</Link>',
      '<input type="text" />',
    ].join('\n');
    expect(rawControlsOutsideShared('ui/Fixture.jsx', source)).toEqual([]);
  });

  it('comment stripping keeps the length and every newline', () => {
    const source = 'a /* one\ntwo */ b\n// three\nc';
    const stripped = stripComments(source);
    expect(stripped).toHaveLength(source.length);
    expect(stripped.split('\n')).toHaveLength(source.split('\n').length);
  });

  describe('allowlist', () => {
    const entry = { file: 'ui/A.jsx', name: 'button', contains: 'tabIndex={tabIndex ?? 0}', reason: 'r' };
    const tag = (file, extra) => ({ file, line: 1, name: 'button', text: `<button ${extra}>` });

    it('exempts a tag matching file, name and string', () => {
      const out = applyAllowlist([tag('ui/A.jsx', 'tabIndex={tabIndex ?? 0}')], [entry]);
      expect(out).toEqual({ violations: [], stale: [] });
    });

    it('does not exempt the same tag in another file', () => {
      const found = [tag('ui/B.jsx', 'tabIndex={tabIndex ?? 0}')];
      expect(applyAllowlist(found, [entry]).violations).toEqual(found);
    });

    it('does not exempt a tag of that name lacking the string', () => {
      const found = [tag('ui/A.jsx', 'tabIndex={-1}')];
      expect(applyAllowlist(found, [entry]).violations).toEqual(found);
    });

    it('returns an entry that exempts nothing as stale', () => {
      expect(applyAllowlist([], [entry])).toEqual({ violations: [], stale: [entry] });
    });
  });
});

describe('the real tree: every link, button, radio, checkbox and select under app/src is an explicit Tab stop', () => {
  const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const labels = readdirSync(srcDir, { recursive: true })
    .map((p) => p.split(path.sep).join('/'))
    .filter((p) => p.endsWith('.jsx') && !p.includes('.test.'))
    .sort();
  const read = (label) => readFileSync(path.join(srcDir, label), 'utf8');

  it('reads router.jsx, ui/RecipePage.jsx and ui/Method.jsx, and sees in-scope tags', () => {
    expect(labels).toEqual(expect.arrayContaining(['router.jsx', 'ui/RecipePage.jsx', 'ui/Method.jsx']));
    const seen = labels.flatMap((label) => inScopeTags(label, read(label)));
    expect(seen.length).toBeGreaterThan(0);
  });

  const outcome = () =>
    applyAllowlist(
      labels.flatMap((label) => scanSource(label, read(label))),
      ALLOWLIST,
    );

  it('leaves no violation after the allowlist', () => {
    const lines = outcome().violations.map((v) => `${v.file}:${v.line} <${v.name}> lacks tabIndex={0}`);
    expect(lines).toEqual([]);
  });

  it('leaves no stale allowlist entry', () => {
    const lines = outcome().stale.map((e) => `${e.file} <${e.name}> ${e.contains}`);
    expect(lines).toEqual([]);
  });
});

describe('the real tree: raw controls stay inside the shared components', () => {
  const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const labels = readdirSync(srcDir, { recursive: true })
    .map((p) => p.split(path.sep).join('/'))
    .filter((p) => p.endsWith('.jsx') && !p.includes('.test.'))
    .sort();
  const read = (label) => readFileSync(path.join(srcDir, label), 'utf8');

  it('reads the shared components', () => {
    expect(labels).toEqual(expect.arrayContaining(SHARED_CONTROL_FILES));
  });

  it('raw buttons, checkboxes, radios and selects appear only in Button.jsx, Checkbox.jsx, Radio.jsx, Select.jsx and the one allowlisted rule', () => {
    const outcome = applyAllowlist(
      labels.flatMap((label) => rawControlsOutsideShared(label, read(label))),
      ALLOWLIST,
    );
    const lines = outcome.violations.map((v) => `${v.file}:${v.line} raw <${v.name}> outside the shared controls`);
    expect(lines).toEqual([]);
    expect(outcome.stale.map((e) => `${e.file} <${e.name}> ${e.contains}`)).toEqual([]);
  });
});

describe('the new-file scan can fail: in-memory fixtures (D-10, D-12)', () => {
  const flagged = (source, label = 'ui/NewPage.jsx') => newFileViolations(label, source);

  it.each([
    ['button', '<button type="button">Go</button>'],
    ['a', '<a href="/x">Go</a>'],
    ['input', '<input type="text" />'],
    ['select', '<select><option>a</option></select>'],
    ['textarea', '<textarea />'],
    ['h2', '<h2>Words</h2>'],
  ])('a raw %s in a new file is reported with file, line and tag', (name, markup) => {
    const found = flagged(`const a = 1;\nconst b = (\n  ${markup}\n);\n`);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'ui/NewPage.jsx', line: 3, name, rule: 'raw control or heading' });
  });

  it('a raw control carrying tabIndex={0} is still reported', () => {
    expect(flagged('<button type="button" tabIndex={0}>Go</button>')).toHaveLength(1);
  });

  it.each([
    ['Link', '<Link to="/x">Go</Link>'],
    ['NavLink', '<NavLink to="/x">Go</NavLink>'],
  ])('a %s tag in a new file is reported', (name, markup) => {
    const found = flagged(markup);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ name, rule: 'react-router Link used directly' });
  });

  it.each([
    ["import { Link } from 'react-router';", 'Link'],
    ["import { NavLink } from 'react-router';", 'NavLink'],
    ["import { Outlet, Link as RouterLink } from 'react-router/dom';", 'Link'],
  ])('%s is reported', (source, name) => {
    const found = flagged(source);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ name, rule: 'react-router Link imported' });
  });

  it('importing other names from react-router is not reported', () => {
    expect(flagged("import { Outlet, useNavigate } from 'react-router';")).toEqual([]);
  });

  it.each([
    ['ui/NewPage.jsx', "import { Button } from './Button.jsx';", 'ui/Button.jsx'],
    ['ui/NewPage.jsx', "import { Button } from './Button';", 'ui/Button.jsx'],
    ['ui/NewPage.jsx', "import Checkbox from './Checkbox.jsx';", 'ui/Checkbox.jsx'],
    ['ui/NewPage.jsx', "export { Radio } from './Radio.jsx';", 'ui/Radio.jsx'],
    ['ui/NewPage.jsx', "import { Select } from './Select.jsx';", 'ui/Select.jsx'],
    ['ui/sub/Page.jsx', "import { Segmented } from '../Segmented.jsx';", 'ui/Segmented.jsx'],
  ])('%s: %s resolves to an old shared control and is reported', (label, source, resolved) => {
    const found = flagged(source, label);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ name: resolved, rule: 'old shared control import' });
  });

  it('the library Button, a library import by relative path and other imports are not reported', () => {
    const source = [
      "import { Button } from './library/Button.jsx';",
      "import { Button as B2 } from '../library/Button.jsx';",
      "import './NewPage.css';",
      "import { useState } from 'react';",
    ].join('\n');
    expect(flagged(source, 'ui/NewPage.jsx')).toEqual([]);
    expect(flagged("import { Button } from './Button.jsx';", 'ui/sub/Page.jsx')).toEqual([]);
  });

  it('tags inside comments are ignored, look-alike names are not reported', () => {
    const source = ['/* <button>old</button> */', '// <h2>old</h2>', '<Heading kind="section">x</Heading>', '<abbr>x</abbr>', '<article>x</article>'].join('\n');
    expect(flagged(source)).toEqual([]);
  });

  it('isNewFile: a frozen file and a library file are not new; any other file is', () => {
    expect(isNewFile('ui/RecipePage.jsx')).toBe(false);
    expect(isNewFile('ui/library/Heading.jsx')).toBe(false);
    expect(isNewFile('ui/ComponentsPage.jsx')).toBe(true);
    expect(isNewFile('ui/NewPage.jsx')).toBe(true);
  });
});

describe('the stylesheet scan can fail: in-memory fixtures (D-11, COMP-01)', () => {
  it.each([
    '.x .sc-btn { color: var(--app-text); }',
    '.x.sc-btn { color: var(--app-text); }',
    '@media (hover: hover) {\n  .x .sc-btn:hover { color: var(--app-text); }\n}',
    '.a, .sc-btn { color: var(--app-text); }',
  ])('an sc- selector outside the library is reported: %s', (css) => {
    const found = stylesheetPrefixViolations('ui/planted.css', css);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'ui/planted.css' });
  });

  it('a declaration that holds sc- inside a longer word is not mistaken for a selector', () => {
    expect(stylesheetPrefixViolations('ui/planted.css', '.x { line-height: var(--app-notebook-desc-leading); }')).toEqual([]);
  });

  it('an @font-face block does not trip the prelude reader, and the line is right after a multi-line comment', () => {
    const css = '/* one\ntwo */\n@font-face { font-family: X; src: url(x.woff2); }\n.y .sc-btn { color: red; }\n';
    const found = stylesheetPrefixViolations('styles/fonts.css', css);
    expect(found).toHaveLength(1);
    expect(found[0].line).toBe(4);
  });

  it.each([
    '.new-page button { color: var(--app-text); }',
    '.new-page > * { color: var(--app-text); }',
    '[data-look="sheet"] { color: var(--app-text); }',
    '.new-page :hover { color: var(--app-text); }',
    'button { color: var(--app-text); }',
    '.a, input { color: var(--app-text); }',
    '.new-page + a { color: var(--app-text); }',
  ])('a new page stylesheet is reported for %s', (css) => {
    const found = pageStylesheetViolations('ui/NewPage.css', css);
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]).toMatchObject({ file: 'ui/NewPage.css', line: 1, rule: 'page stylesheet selects by element or without a class' });
  });

  it('a page stylesheet selecting by its own classes is not reported, hover and media included', () => {
    const css = [
      '.new-page { color: var(--app-text); }',
      '.new-page .new-page__row:hover { color: var(--app-text); }',
      '.new-page > .new-page__row[data-x="y"] { color: var(--app-text); }',
      '.new-page:not(.is-off) .new-page__row { color: var(--app-text); }',
      '@media (hover: hover) {\n  .new-page__row:hover { color: var(--app-text); }\n}',
    ].join('\n');
    expect(pageStylesheetViolations('ui/NewPage.css', css)).toEqual([]);
  });

  it('the same element selector in an existing stylesheet, or any selector in a library one, is outside these rules', () => {
    expect(pageStylesheetViolations('styles/app.css', 'button { color: red; }')).toEqual([]);
    expect(pageStylesheetViolations('ui/library/Button.css', 'button { color: red; }')).toEqual([]);
    expect(stylesheetPrefixViolations('ui/library/Button.css', '.sc-btn { color: red; }')).toEqual([]);
    expect(pageStylesheetViolations('ui/NewPage.css', 'button { color: red; }')).toHaveLength(1);
  });
});

describe(`the frozen list holds the ${FROZEN_COUNT} existing destinations at ${PHASE_START}, checked without git`, () => {
  const labels = ['a.jsx', 'b.jsx', 'c.jsx'];

  it('a matching, sorted list of the right count has no problem', () => {
    expect(frozenListProblems(['a.jsx', 'b.jsx', 'c.jsx'], labels, 3)).toEqual([]);
  });

  it('a stale entry, a duplicate, an unsorted list and a wrong count are each reported', () => {
    expect(frozenListProblems(['a.jsx', 'b.jsx', 'gone.jsx'], labels, 3)).toEqual(['stale entry: gone.jsx has no file']);
    expect(frozenListProblems(['a.jsx', 'a.jsx', 'b.jsx'], labels, 3)).toEqual(['the list has a duplicate entry']);
    expect(frozenListProblems(['b.jsx', 'a.jsx', 'c.jsx'], labels, 3)).toEqual(['the list is not sorted']);
    expect(frozenListProblems(['a.jsx', 'b.jsx'], labels, 3)).toEqual(['the list has 2 entries, not 3']);
  });
});

describe('the real tree: new files take their controls and headings from the library, and new stylesheets stay in their own classes', () => {
  const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const all = readdirSync(srcDir, { recursive: true }).map((p) => p.split(path.sep).join('/'));
  const jsxLabels = all.filter((p) => p.endsWith('.jsx') && !p.includes('.test.')).sort();
  const cssLabels = all.filter((p) => p.endsWith('.css')).sort();
  const read = (label) => readFileSync(path.join(srcDir, label), 'utf8');
  const say = (v) => `${v.file}:${v.line} ${v.rule ?? 'sc- selector'}: ${v.name ?? v.compound ?? v.selector}`;

  it('the frozen list has the right count, order, no duplicate and no stale entry', () => {
    expect(frozenListProblems(FROZEN_EXISTING_JSX, jsxLabels)).toEqual([]);
  });

  it('no new .jsx file holds a raw control or heading, a react-router Link or an old shared control import', () => {
    const newFiles = jsxLabels.filter(isNewFile);
    expect(newFiles).toEqual(expect.arrayContaining(['ui/ComponentsPage.jsx', 'ui/ComponentsActions.jsx']));
    expect(newFiles.flatMap((label) => newFileViolations(label, read(label))).map(say)).toEqual([]);
  });

  it('no stylesheet outside ui/library/ names an sc- class', () => {
    const outside = cssLabels.filter((label) => !label.startsWith(LIBRARY_PREFIX));
    expect(cssLabels.some((label) => label.startsWith(LIBRARY_PREFIX))).toBe(true);
    expect(outside).toEqual(expect.arrayContaining(['ui/ComponentsPage.css', 'styles/app.css']));
    expect(outside.flatMap((label) => stylesheetPrefixViolations(label, read(label))).map(say)).toEqual([]);
  });

  it('no new stylesheet outside ui/library/ selects by an element type, the universal selector or without a class', () => {
    const fresh = cssLabels.filter((label) => !label.startsWith(LIBRARY_PREFIX) && !EXISTING_STYLESHEETS.includes(label));
    expect(fresh).toContain('ui/ComponentsPage.css');
    expect(fresh.flatMap((label) => pageStylesheetViolations(label, read(label))).map(say)).toEqual([]);
  });

  it('every EXISTING_STYLESHEETS entry has a file', () => {
    for (const label of EXISTING_STYLESHEETS) expect(cssLabels, label).toContain(label);
  });
});
