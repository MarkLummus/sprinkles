// node --test .claude/hooks/check-list-row.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { problems } from './check-list-row.mjs';

const SLUG = 'BUn1EoVgfbMQ5dApdtBsBC';
const WRITE = 'mcp__claude-artifacts__db_write';
const NOW = Date.parse('2026-12-26T15:00:00.000Z');
const time = '2026-12-26T14:59:00.000Z';
const base = { title: 'A title', where: { label: 'Home' }, addedBy: 'claude', status: 'open', createdAt: time, updatedAt: time, owner: 'mark' };
const two = [{ id: 'a', label: 'A', recommended: true }, { id: 'b', label: 'B' }];
const triage = [{ id: 'fix', label: 'Fix it', recommended: true }, { id: 'defer', label: 'Defer' }, { id: 'not-a-bug', label: 'Not a bug' }];
const good = {
  'decide-x': { ...base, kind: 'decide', needs: 'answer', options: two },
  'look-x': { ...base, kind: 'look', needs: 'answer' },
  'check-x': { ...base, kind: 'check', needs: 'hands', detail: 'Set-up line.\n1. Tap Import. Expect: the files open.\n2. Close them.\nPass: they opened.' },
  'bug-x': { ...base, kind: 'bug', needs: 'answer', severity: 'minor', detail: 'Seen.', options: triage },
  'run-x': { ...base, kind: 'todo', needs: 'hands', title: 'Run: the milestone', detail: '/gsd-new-milestone' },
  'todo-x': { ...base, kind: 'todo', owner: 'claude' },
  'note-x': { ...base, kind: 'note', needs: 'answer' },
};
const call = (ops, slug = SLUG, tool = WRITE, more = {}) => problems(tool, { slug, ops }, { now: NOW, ...more });
const add = (id, data) => call([{ op: 'set', path: `items/${id}`, data }]);
const change = (data, op = { op: 'update', ifVersion: 3 }) => call([{ ...op, path: 'items/bug-x', data }]);

test('a bug may recommend Defer, or nothing', () => {
  for (const id of ['defer', null]) assert.deepEqual(add('bug-x', { ...good['bug-x'], options: triage.map((one) => ({ ...one, recommended: one.id === id })) }), []);
});
for (const [id, row] of Object.entries(good)) test(`a well-formed ${id} goes through`, () => assert.deepEqual(add(id, row), []));

const bad = [
  ['no owner', 'look-x', { owner: undefined }, /owner is missing/],
  ['waits on Mark without needs', 'look-x', { needs: undefined }, /needs "answer" or "hands"/],
  ['no where', 'look-x', { where: undefined }, /where needs a label/],
  ['an unknown kind', 'look-x', { kind: 'task' }, /kind must be/],
  ['an id of another kind', 'look-x', { kind: 'decide', options: two }, /starts with decide-/],
  ['a decide with no options', 'decide-x', { options: undefined }, /at least two options/],
  ['a decide with none recommended', 'decide-x', { options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }, /one of them recommended/],
  ['an option with no id', 'decide-x', { options: [{ label: 'A', recommended: true }, { id: 'b', label: 'B' }] }, /an id and a label/],
  ['two options with one id', 'decide-x', { options: [{ id: 'a', label: 'A', recommended: true }, { id: 'a', label: 'B' }] }, /unique/],
  ['a look with options', 'look-x', { options: two }, /decide row/],
  ['a check for an answer', 'check-x', { needs: 'answer' }, /needs "hands"/],
  ['a check titled Check:', 'check-x', { title: 'Check: the files' }, /no "Check:"/],
  ['a check with no steps', 'check-x', { detail: 'Tap Import.' }, /one per line/],
  ['a check with inline steps', 'check-x', { detail: '1. Do this: (1) tap (2) close.' }, /inline/],
  ['a check with a gap', 'check-x', { detail: '1. Tap.\n3. Close.' }, /without a gap/],
  ['a check of 13 steps', 'check-x', { detail: Array.from({ length: 13 }, (_, i) => `${i + 1}. Tap.`).join('\n') }, /split it/],
  ['a bug with no severity', 'bug-x', { severity: undefined }, /severity is missing/],
  ['a bug with other options', 'bug-x', { options: two }, /fix, defer, not-a-bug/],
  ['a Run row for quick', 'run-x', { detail: '/gsd-quick fix it' }, /itself/],
  ['a typed time in the future', 'look-x', { createdAt: '2026-12-26T18:00:00.000Z' }, /in the future/],
  ['an old time on a new row', 'look-x', { createdAt: '2026-12-26T09:00:00.000Z' }, /not the time now/],
  ['a date for a time', 'look-x', { updatedAt: '2026-12-26' }, /must come from date -u/],
  ['a new row that is done', 'look-x', { status: 'done' }, /status "open"/],
  ['a canvas link to no board', 'look-x', { links: [{ label: 'Board', url: 'https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq' }] }, /#artboard-/],
];
for (const [name, id, change, expected] of bad) {
  test(`refused: ${name}`, () => {
    const row = Object.fromEntries(Object.entries({ ...good[id], ...change }).filter(([, value]) => value !== undefined));
    assert.match(add(id, row).join('\n'), expected);
  });
}

test('changing a row: the version, the closing fields, the clock', () => {
  assert.deepEqual(change({ touched: false, handledAt: '2026-12-01T10:00:00.000Z' }), []);
  assert.deepEqual(change({ status: 'done', resolvedAt: time, reply: 'Fixed.' }), []);
  assert.match(change({ reply: 'x' }, { op: 'update' }).join(), /needs ifVersion/);
  assert.match(change({ status: 'done' }).join(), /resolvedAt.*reply/s);
  assert.match(change({ repliedAt: '2027-01-01T00:00:00.000Z' }).join(), /in the future/);
  assert.match(change(good['bug-x'], { op: 'set', ifVersion: 3 }).join(), /with update/);
  assert.match(call([{ op: 'delete', path: 'items/bug-x', ifVersion: 3 }]).join(), /never deleted/);
});

// The seven gaps of the external review, 2026-12-26. Its sixth asked for updatedAt on closing; the rule is the reverse.
const off = { __delete__: true };
const patch = (id, data, ifVersion = 3) => call([{ op: 'update', path: `items/${id}`, ifVersion, data }]).join('\n');
const gaps = [
  ['1. a bug answered Fix that stays with Mark', () => patch('bug-x', { answer: 'fix', reply: 'Queued.' }), /goes to Claude/],
  ['2. a Claude row with needs', () => patch('bug-x', { owner: 'claude', needs: 'answer' }), /has no needs/],
  ['2. a row given to Claude with its needs left on', () => patch('bug-x', { owner: 'claude' }), /has no needs/],
  ['3. an empty title', () => patch('bug-x', { title: '  ' }), /title can't be empty/],
  ['3. a title taken off', () => patch('bug-x', { title: off }), /title can't be empty/],
  ['3. a where taken off', () => patch('bug-x', { where: null }), /where needs a label/],
  ['4. a check that loses its steps', () => patch('check-x', { detail: 'Tap Import.' }), /one per line/],
  ['4. a check that loses its detail', () => patch('check-x', { detail: off }), /one per line/],
  ['5. a version of null', () => patch('bug-x', { reply: 'x' }, null), /ifVersion must be/],
  ['5. a version of null on a text edit', () => problems('mcp__claude-artifacts__db_str_replace', { slug: SLUG, path: 'items/bug-x', field: 'detail', ifVersion: null }).join(), /ifVersion/],
  ['6. updatedAt on closing', () => patch('bug-x', { status: 'done', resolvedAt: time, reply: 'Fixed.', updatedAt: time }), /only the page writes updatedAt/],
  ['7. the 30th of February', () => patch('bug-x', { repliedAt: '2026-02-30T10:00:00.000Z' }), /no such date/],
  ['7. month 13', () => patch('bug-x', { repliedAt: '2026-13-01T10:00:00.000Z' }), /no such date/],
];
for (const [name, found, expected] of gaps) test(`refused, gap ${name}`, () => assert.match(found(), expected));

const fields = [
  ['work of another word', () => patch('todo-x', { work: 'started' }), /work must be one of/],
  ['work on a row given to Mark', () => patch('todo-x', { owner: 'mark', needs: 'answer', work: 'queued' }), /Claude acts on/],
  ['closed with its work still queued', () => patch('bug-x', { status: 'done', resolvedAt: time, reply: 'x', work: 'queued' }), /built or live/],
  ['a new row that is built', () => add('todo-x', { ...good['todo-x'], work: 'built' }).join(), /queued or working/],
  ['a new row of Mark\'s with work', () => add('look-x', { ...good['look-x'], work: 'queued' }).join(), /Claude acts on/],
  ['blockedBy as a text', () => patch('check-x', { blockedBy: 'check-y' }), /list of row ids/],
  ['blockedBy with a title in it', () => patch('check-x', { blockedBy: ['Update waits'] }), /list of row ids/],
  ['a row blocked by itself', () => patch('check-x', { blockedBy: ['check-x'] }), /itself/],
  ['one blocker twice', () => patch('check-x', { blockedBy: ['check-y', 'check-y'] }), /twice/],
  ['another gate', () => patch('check-x', { gate: 'release' }), /gate must be/],
  ['another result', () => patch('check-x', { result: 'ok' }), /result must be/],
  ['a result on a bug', () => patch('bug-x', { result: 'passed' }), /only a check/],
  ['a check closed that could not be done', () => patch('check-x', { status: 'done', resolvedAt: time, reply: 'x', result: 'cant' }), /stays open/],
  ['Schedule, which the page no longer has', () => patch('bug-x', { status: 'scheduled' }), /status must be/],
];
for (const [name, found, expected] of fields) test(`refused: ${name}`, () => assert.match(found(), expected));

test('the moves of "Who acts next" go through', () => {
  for (const [id, data] of [
    ['bug-x', { answer: 'fix', owner: 'claude', needs: off, work: 'queued', reply: 'Queued.', repliedAt: time, inProgress: false }],
    ['bug-x', { work: 'working', inProgress: true, handledAt: time }],
    ['bug-x', { status: 'done', resolvedAt: time, work: 'built', reply: 'Built in abc1234.' }],
    ['bug-x', { work: 'live' }],
    ['bug-x', { answer: 'defer', status: 'parked' }],
    ['bug-x', { answer: 'fix', status: 'parked' }],
    ['check-x', { blockedBy: ['check-y', '7qvpxt0vpojqm3qia8zm'], gate: 'before' }],
    ['check-x', { status: 'done', resolvedAt: time, reply: 'Passed.', result: 'passed' }],
    ['check-x', { result: 'cant' }],
    ['check-x', { blockedBy: off, gate: off, result: off }],
  ]) assert.equal(patch(id, data), '', JSON.stringify(data));
  assert.deepEqual(add('todo-x', { ...good['todo-x'], work: 'queued', blockedBy: ['check-y'] }), []);
});

test('one bad write in a call of two refuses the call', () => {
  const found = call([{ op: 'set', path: 'items/look-x', data: good['look-x'] }, { op: 'set', path: 'items/look-y', data: {} }]);
  assert.ok(found.length > 0 && found.every((one) => one.startsWith('look-y:')));
});

test('the list is known by its id, its slug and its url; other pages are left alone', () => {
  const ops = [{ op: 'set', path: 'items/look-x', data: {} }];
  for (const slug of [SLUG, '54dc3401-e075-48ab-aa21-cb0ac73469d7', `https://claude.ai/artifact/${SLUG}`]) assert.ok(call(ops, slug).length > 0);
  assert.deepEqual(call(ops, '3183c3b0-df11-4abb-9cbd-3ac7b51b3637'), []);
  assert.deepEqual(call([{ op: 'set', path: 'settings/x', data: {} }]), []);
  assert.deepEqual(problems('mcp__claude-artifacts__db_query', { slug: SLUG, collection: 'items' }), []);
});

test('rows from files, and edits inside a text', () => {
  const files = (content) => problems('mcp__claude-artifacts__db_write_files', { slug: SLUG, files: [{ op: 'set', path: 'items/look-x', file_path: '/row.json' }] }, { now: NOW, read: () => content });
  assert.deepEqual(files(JSON.stringify(good['look-x'])), []);
  assert.match(files('{}').join(), /kind is missing/);
  assert.match(files('no json').join(), /could not be read/);
  const edit = (more) => problems('mcp__claude-artifacts__db_str_replace', { slug: SLUG, path: 'items/bug-x', field: 'detail', old_str: 'a', new_str: 'b', ...more });
  assert.deepEqual(edit({ ifVersion: 2 }), []);
  assert.match(edit({}).join(), /ifVersion/);
  assert.match(edit({ ifVersion: 2, field: 'status' }).join(), /only title/);
});

test('as a hook: exit 2 and the reasons, or exit 0 and silence', () => {
  const run = (input) => spawnSync(process.execPath, [fileURLToPath(new URL('./check-list-row.mjs', import.meta.url))], { input: JSON.stringify(input), encoding: 'utf8' });
  const refused = run({ tool_name: WRITE, tool_input: { slug: SLUG, ops: [{ op: 'set', path: 'items/look-x', data: {} }] } });
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /refused[\s\S]*look-x: kind is missing[\s\S]*rows\.md/);
  const other = run({ tool_name: WRITE, tool_input: { slug: 'another', ops: [] } });
  assert.deepEqual([other.status, other.stderr], [0, '']);
});
