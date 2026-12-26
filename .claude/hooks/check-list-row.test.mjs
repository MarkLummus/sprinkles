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
