// A comment says why. A line number or a plan, quick, bug or decision id in one goes stale, and the commit and
// .planning hold the history. This ratchet keeps each source file at or under the number of citations stored for it
// in comment-counts.json; `npm --prefix app run comment-counts` lowers those numbers and never raises one.
// Tests are not counted: a regression test names the bug it guards.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { citationsIn, lowered, scan, sourceFiles } from '../scripts/comment-counts.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ADVICE =
  'A comment says why. Take out the line number or the plan, quick, bug or decision id; the commit and .planning ' +
  'hold the history. For a renamed file, rename its key in app/tests/comment-counts.json. After taking some out: ' +
  'npm --prefix app run comment-counts.';

// `found` is each file's citations, `stored` each file's number.
const over = (found, stored) =>
  Object.entries(found)
    .filter(([file, citations]) => citations.length > (stored[file] ?? 0))
    .map(([file, citations]) => ({ file, citations, stored: stored[file] ?? 0 }));

const report = (failures) =>
  [
    ...failures.map(
      ({ file, citations, stored }) =>
        `${file}: ${citations.length} ${citations.length === 1 ? 'citation' : 'citations'} in comments, ` +
        `${stored} stored: ${citations.join(', ')}`,
    ),
    ADVICE,
  ].join('\n');

describe('counting the citations in comments', () => {
  it.each([
    ['a file and line', '// see app.css:12', 'app.css:12'],
    ['a range of lines', '// sketch 007, lines 12 to 20', 'lines 12'],
    ['one line', '/* board line 304 */', 'line 304'],
    ['a plan id with dots', '// held since 03.5-12', '03.5-12'],
    ['a plan id without dots', '// held since 14-06', '14-06'],
    ['a quick id', '// since 261220-pyf', '261220-pyf'],
    ['a bug slug', '// (bug-pen-saves-blank-lead-in)', 'bug-pen-saves-blank-lead-in'],
    ['a decide slug', '// (decide-page-notice-shape)', 'decide-page-notice-shape'],
    ['a decision letter and number', '// (D-19)', 'D-19'],
    ['a decision by its number', '/* sketch 011 decision 33 */', 'decision 33'],
  ])('%s is one citation', (_name, source, citation) => {
    expect(citationsIn(source)).toEqual([citation]);
  });

  it('counts two in one comment as two', () => {
    expect(citationsIn('// D-19 and 14-06')).toEqual(['D-19', '14-06']);
  });

  it.each([
    ['a date', '// Mark accepted this on 2026-12-24'],
    ['a count of lines', '// the helper takes 4 lines'],
    ['a requirement, threat or review id', '/* SYNC-06, T-17-04, WR-02 */'],
    ['an id in a string', "const label = 'D-19 line 12';"],
    ['an id in code', 'const sum = D-19;'],
    ['a URL', "const help = 'https://example.test/bug-p12-tab-stuck';"],
  ])('%s is none', (_name, source) => {
    expect(citationsIn(source)).toEqual([]);
  });

  it.each([
    ['a block comment', '/* settled by decision\n   33 */'],
    ['a starred block comment', '/**\n * settled by decision\n * 33\n */'],
    ['two line comments', '  // settled by decision\n  // 33'],
  ])('counts an id broken over two lines of %s', (_name, source) => {
    expect(citationsIn(source)).toHaveLength(1);
  });
});

describe('the check', () => {
  it('fails a file over its number', () => {
    expect(over({ 'a.js': ['D-1', 'D-2'] }, { 'a.js': 1 })).toEqual([{ file: 'a.js', citations: ['D-1', 'D-2'], stored: 1 }]);
  });

  it('passes a file at or under its number', () => {
    expect(over({ 'a.js': ['D-1'], 'b.js': ['D-2'] }, { 'a.js': 1, 'b.js': 3 })).toEqual([]);
  });

  it('fails a file with no entry and one citation', () => {
    expect(over({ 'new.js': ['D-1'] }, {})).toEqual([{ file: 'new.js', citations: ['D-1'], stored: 0 }]);
  });

  it('passes an entry whose file is gone', () => {
    expect(over({}, { 'gone.js': 2 })).toEqual([]);
  });

  it('names the file, both numbers, the citations and what to do', () => {
    const text = report([{ file: 'src/ui/X.jsx', citations: ['decision 33', 'D-19'], stored: 1 }]);
    expect(text).toContain('src/ui/X.jsx: 2 citations in comments, 1 stored: decision 33, D-19');
    expect(text).toContain('npm --prefix app run comment-counts');
  });
});

describe('the command', () => {
  it('lowers a number, drops an entry at 0 or without its file, and never raises or adds one', () => {
    const stored = { 'lower.js': 5, 'none.js': 2, 'gone.js': 1, 'higher.js': 1 };
    const counts = { 'lower.js': 3, 'higher.js': 4, 'new.js': 2 };
    expect(lowered(stored, counts)).toEqual({ 'higher.js': 1, 'lower.js': 3 });
  });
});

describe('the real tree', () => {
  it('reads every source folder and the root configs, and no test', () => {
    const files = sourceFiles(APP);
    expect(files).toEqual(
      expect.arrayContaining([
        'src/main.jsx',
        'src/styles/app.css',
        'worker/index.js',
        'worker-dev/index.js',
        'sw/sw.js',
        'scripts/comment-counts.mjs',
        'vite.config.js',
      ]),
    );
    expect(files.filter((file) => file.includes('.test.') || file.startsWith('tests/'))).toEqual([]);
  });

  it('holds no more citations in any file than are stored for it', () => {
    const stored = JSON.parse(readFileSync(path.join(APP, 'tests/comment-counts.json'), 'utf8'));
    const failures = over(scan(APP), stored);
    if (failures.length > 0) expect.fail(report(failures));
    expect(failures).toEqual([]);
  });
});
