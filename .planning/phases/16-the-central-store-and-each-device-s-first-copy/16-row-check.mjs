// 16-01: the row check over 16-device-checks.md (Phase 15's, pointed at this phase's file). Every row file this phase writes passes it before the
// orchestrator is handed a row (plan 16-01 and every later plan of phase 16 that adds a row run it).
//
// Per row (a section headed `## N. <id>`):
//   - the id is unique, starts with the row's `kind:` word and a hyphen (a todo may start `run-`), and
//     holds no phase marker (`p15`, or `p` and a number between hyphens): the phase goes in the phase field;
//   - a decide row's options (lines under `- options:` written `  - \`<id>\`: <label>`) have unique ids and
//     exactly one line ending `(recommended)`;
//   - the numbered lines in its text fences number at most ten. A row whose fences are each introduced by a
//     line starting `If ` counts each such version on its own (and prints a NOTE).
// For the whole file: no email address, no 32-character hex run standing as a word (an account id; a
// 40-character commit hash or a 64-character digest does not match), and no CLOUDFLARE_API_TOKEN text.
//
// Usage: node 16-row-check.mjs [file] | node 16-row-check.mjs --selftest
// Output: PASS row <id> per row, NOTE row <id> holds <n> versions, FAIL row <id>: <why>; the last line is
// ROWS PASS <n> rows, else ROWS FAIL <m> lines. Exit 0 or 1 to match. --selftest ends SELFTEST PASS.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = path.join(HERE, '16-device-checks.md');
const MAX_STEPS = 10;

const field = (body, name) => {
  const match = body.match(new RegExp(`^- ${name.replace('.', '\\.')}: \`?([^\`\\n]*?)\`?\\s*$`, 'm'));
  return match ? match[1].trim() : '';
};

// The text fences of a body: each with the last non-empty line before it.
function fencesOf(body) {
  const lines = body.split('\n');
  const fences = [];
  let before = '';
  for (let i = 0; i < lines.length; i += 1) {
    if (/^```/.test(lines[i])) {
      const start = i + 1;
      let end = start;
      while (end < lines.length && !/^```/.test(lines[end])) end += 1;
      fences.push({ before, lines: lines.slice(start, end) });
      i = end;
      before = '';
    } else if (lines[i].trim() !== '') {
      before = lines[i];
    }
  }
  return fences;
}

const stepsIn = (lines) => lines.filter((line) => /^\d+\.\s/.test(line)).length;

export function splitRows(text) {
  const parts = text.split(/^## (\d+)\. (\S+)[ \t]*$/m);
  const rows = [];
  for (let i = 1; i < parts.length; i += 3) rows.push({ n: parts[i], heading: parts[i + 1], body: parts[i + 2] });
  return rows;
}

// Returns { rows: [{ id, problems: [], notes: [] }], fileProblems: [] }.
export function checkText(text) {
  const out = { rows: [], fileProblems: [] };
  const seen = new Set();
  for (const row of splitRows(text)) {
    const problems = [];
    const notes = [];
    const id = field(row.body, 'id') || row.heading;
    const kind = field(row.body, 'kind');
    if (id !== row.heading) problems.push(`heading ${row.heading} and id ${id} differ`);
    if (seen.has(id)) problems.push('duplicate id');
    seen.add(id);
    const kindOk = kind !== '' && (id.startsWith(`${kind}-`) || (kind === 'todo' && id.startsWith('run-')));
    if (!kindOk) problems.push(`id does not start with its kind word (${kind || 'no kind'}-)`);
    if (/(^|-)p\d+(-|$)/.test(id)) problems.push('id holds a phase marker; the phase goes in the phase field');

    if (kind === 'decide') {
      const options = [...row.body.matchAll(/^ {2}- `([^`]+)`: (.*)$/gm)];
      if (options.length === 0) problems.push('a decide row has no options');
      const ids = options.map((o) => o[1]);
      if (new Set(ids).size !== ids.length) problems.push('option ids are not unique');
      const recommended = options.filter((o) => /\(recommended\)\s*$/.test(o[2])).length;
      if (recommended !== 1) problems.push(`${recommended} options marked recommended, want exactly one`);
    }

    const fences = fencesOf(row.body);
    const versions = fences.filter((f) => /^If /.test(f.before));
    if (versions.length >= 2) {
      notes.push(`holds ${versions.length} versions`);
      for (const [index, f] of versions.entries()) {
        const n = stepsIn(f.lines);
        if (n > MAX_STEPS) problems.push(`version ${index + 1} (${f.before.trim()}) has ${n} numbered steps, at most ${MAX_STEPS}`);
      }
    } else {
      const n = stepsIn(fences.flatMap((f) => f.lines));
      if (n > MAX_STEPS) problems.push(`${n} numbered steps, at most ${MAX_STEPS}`);
    }
    out.rows.push({ id, problems, notes });
  }
  if (/@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/.test(text)) out.fileProblems.push('an email address');
  if (/\b[0-9a-f]{32}\b/i.test(text)) out.fileProblems.push('a 32-character hex run (an account id)');
  if (text.includes('CLOUDFLARE_API_TOKEN')) out.fileProblems.push('the text CLOUDFLARE_API_TOKEN');
  return out;
}

function report(result, log) {
  let bad = 0;
  for (const row of result.rows) {
    for (const note of row.notes) log(`NOTE row ${row.id} ${note}`);
    if (row.problems.length === 0) log(`PASS row ${row.id}`);
    for (const problem of row.problems) {
      bad += 1;
      log(`FAIL row ${row.id}: ${problem}`);
    }
  }
  for (const problem of result.fileProblems) {
    bad += 1;
    log(`FAIL file: ${problem}`);
  }
  return bad;
}

// Three small rows: a clean one, one with eleven steps, one whose id holds a phase marker.
const SELFTEST_ROWS = {
  clean: [
    '## 1. check-clean-row',
    '',
    '- id: `check-clean-row`',
    '- kind: `check`',
    '',
    'detail:',
    '',
    '```text',
    '1. Open the page.',
    'Expect: it opens.',
    '2. Close it.',
    '```',
  ].join('\n'),
  elevenSteps: [
    '## 1. check-eleven-steps',
    '',
    '- id: `check-eleven-steps`',
    '- kind: `check`',
    '',
    'detail:',
    '',
    '```text',
    ...Array.from({ length: 11 }, (_, i) => `${i + 1}. Step ${i + 1}.`),
    '```',
  ].join('\n'),
  phaseMarker: [
    '## 1. todo-p15-marked',
    '',
    '- id: `todo-p15-marked`',
    '- kind: `todo`',
    '',
    'detail:',
    '',
    '```text',
    '1. Do it.',
    '```',
  ].join('\n'),
};

function selftest() {
  const outcomes = {};
  for (const [name, text] of Object.entries(SELFTEST_ROWS)) {
    const result = checkText(text);
    outcomes[name] = result.rows.reduce((n, r) => n + r.problems.length, 0) + result.fileProblems.length;
  }
  const ok = outcomes.clean === 0 && outcomes.elevenSteps > 0 && outcomes.phaseMarker > 0;
  console.log(`${outcomes.clean === 0 ? 'PASS' : 'FAIL'} selftest the clean row passes (${outcomes.clean} problems)`);
  console.log(`${outcomes.elevenSteps > 0 ? 'PASS' : 'FAIL'} selftest the eleven-step row is refused (${outcomes.elevenSteps} problems)`);
  console.log(`${outcomes.phaseMarker > 0 ? 'PASS' : 'FAIL'} selftest the phase-marker id is refused (${outcomes.phaseMarker} problems)`);
  console.log(ok ? 'SELFTEST PASS' : 'SELFTEST FAIL');
  return ok ? 0 : 1;
}

const args = process.argv.slice(2);
if (args.includes('--selftest')) {
  process.exit(selftest());
}
const file = args.find((a) => !a.startsWith('--')) ?? DEFAULT_FILE;
const result = checkText(readFileSync(file, 'utf8'));
const bad = report(result, console.log);
if (result.rows.length === 0) {
  console.log('ROWS FAIL 1 lines');
  process.exit(1);
}
if (bad === 0) {
  console.log(`ROWS PASS ${result.rows.length} rows`);
  process.exit(0);
}
console.log(`ROWS FAIL ${bad} lines`);
process.exit(1);
