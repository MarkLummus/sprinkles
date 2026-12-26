// node --test .claude/skills/marks-list/scripts/health.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { health } from './health.mjs';

const NOW = Date.parse('2026-12-26T15:00:00.000Z');
const time = '2026-12-26T14:00:00.000Z';
const base = { title: 'A title', where: { label: 'Home' }, addedBy: 'claude', status: 'open', createdAt: time, updatedAt: time };
const triage = [{ id: 'fix', label: 'Fix it' }, { id: 'defer', label: 'Defer' }, { id: 'not-a-bug', label: 'Not a bug' }];
const bug = { ...base, kind: 'bug', owner: 'mark', needs: 'answer', severity: 'minor', detail: 'Seen.', options: triage };
const queued = { ...bug, title: 'Queued', owner: 'claude', needs: undefined, answer: 'fix', work: 'queued', touched: false };
const check = { ...base, kind: 'check', owner: 'mark', needs: 'hands', title: 'A check', detail: '1. Tap.' };
const done = { ...base, title: 'Closed', kind: 'todo', owner: 'claude', status: 'done', resolvedAt: time, reply: 'x' };

const FILES = ['.planning/todos/pending/a.md', '.planning/todos/completed/b.md'];
const look = (rows) => health(Object.entries(rows).map(([id, data]) => ({ id, updatedAt: time, data })), { now: NOW, exists: (file) => FILES.includes(file) });
const errors = (rows) => look(rows).errors.join('\n');
const maybes = (rows) => look(rows).maybes.join('\n');

test('a clean List has nothing to say, with rows from before the new fields', () => {
  const rows = {
    'bug-new': { ...bug, title: 'New' },
    'bug-queued': queued,
    'bug-parked-with-fix': { ...bug, title: 'Parked', status: 'parked', answer: 'fix', touched: false },
    'bug-just-answered': { ...bug, title: 'Answered', answer: 'fix', touched: true },
    'bug-other-no-note': { ...bug, title: 'Other', answer: 'other', touched: false },
    'check-a': { ...check, gate: 'before' },
    'check-b': { ...check, title: 'Second', blockedBy: ['check-a', 'todo-done'] },
    'todo-old': { ...base, title: 'Old', kind: 'todo', owner: 'claude' },
    'todo-done': done,
    'decide-old': { kind: 'decide', title: 'From October', status: 'done' },
    '7qvpxt0vpojqm3qia8zm': { kind: 'todo', title: 'Mark typed this', status: 'open', addedBy: 'mark', owner: 'mark', needs: 'hands', touched: true, createdAt: time, updatedAt: time },
    khxuyubps7b5u0xlxhcm: { kind: 'todo', title: 'With a file', status: 'parked', addedBy: 'mark', owner: 'mark', needs: 'hands', where: { label: '.planning/todos/pending/a.md' } },
  };
  assert.deepEqual(look(rows), { errors: [], maybes: [] });
});

const wrong = [
  ['an answered bug still with Mark', { 'bug-x': { ...bug, answer: 'fix', touched: false } }, /bug-x: answered "fix" and processed, but still waits on Mark/],
  ['an answer in the note', { 'bug-x': { ...bug, answer: 'other', note: 'Do it', touched: false } }, /still waits on Mark/],
  ['a Claude row with needs', { 'bug-x': { ...queued, needs: 'answer' } }, /has no needs/],
  ['a row with no owner', { 'todo-x': { ...base, kind: 'todo' } }, /owner is missing/],
  ['closed, its work queued', { 'todo-x': { ...done, work: 'queued' } }, /closed.*built or live/],
  ['live and still open', { 'todo-x': { ...base, kind: 'todo', owner: 'claude', work: 'live' } }, /live, but the row is open/],
  ['passed and still open', { 'check-x': { ...check, result: 'passed' } }, /passed, but the row is open/],
  ['parked while worked on', { 'bug-x': { ...queued, status: 'parked', work: 'working' } }, /parked.*working/],
  ['a blocker that is not there', { 'check-x': { ...check, blockedBy: ['check-gone'] } }, /blocked by check-gone, which is not on the List/],
  ['a missing todo file', { 'todo-x': { ...base, kind: 'todo', owner: 'claude', where: { label: 'See .planning/todos/pending/gone.md' } } }, /gone\.md is not there/],
];
for (const [name, rows, expected] of wrong) test(`an error: ${name}`, () => assert.match(errors(rows), expected));

test('a ring of blockers is one error, however many rows hang on it', () => {
  const rows = { 'check-a': { ...check, blockedBy: ['check-b'] }, 'check-b': { ...check, title: 'B', blockedBy: ['check-c'] }, 'check-c': { ...check, title: 'C', blockedBy: ['check-a'] }, 'check-d': { ...check, title: 'D', blockedBy: ['check-a'] } };
  assert.deepEqual(look(rows).errors, ['check-a: blocked in a ring: check-a, check-b, check-c']);
});

const unsure = [
  ['a claim two hours old', { 'bug-x': { ...bug, inProgress: true, handledAt: '2026-12-26T12:30:00.000Z', touched: false } }, /claimed since 2026-12-26T12:30/],
  ['built and open', { 'todo-x': { ...base, kind: 'todo', owner: 'claude', work: 'built' } }, /built, and the row is open/],
  ['a parked blocker', { 'check-x': { ...check, blockedBy: ['check-y'] }, 'check-y': { ...check, title: 'Y', status: 'parked' } }, /blocked by check-y, which is parked/],
  ['worked on while blocked', { 'bug-x': { ...queued, work: 'working', blockedBy: ['check-y'] }, 'check-y': check }, /working, but blocked by check-y/],
  ['two rows with one title', { 'bug-x': bug, 'bug-y': { ...bug, title: 'a  Title.' } }, /same title as bug-x/],
  ['a todo file already moved', { 'todo-x': { ...base, kind: 'todo', owner: 'claude', where: { label: '.planning/todos/pending/b.md' } } }, /b\.md is in completed/],
];
for (const [name, rows, expected] of unsure) {
  test(`a maybe, never an error: ${name}`, () => {
    assert.match(maybes(rows), expected);
    assert.equal(errors(rows), '');
  });
}

test('work that nobody has touched for a day is a maybe, by the server\'s own time', () => {
  const at = (updatedAt) => health([{ id: 'bug-x', updatedAt, data: { ...queued, work: 'working' } }], { now: NOW, exists: () => true });
  assert.match(at('2026-12-25T10:00:00.123456Z').maybes.join(), /working, unchanged since 2026-12-25/);
  assert.deepEqual(at('2026-12-26T10:00:00.123456Z').maybes, []);
});

test('as a command: silent and 0 when clean, 1 with errors, 2 when it did not read the whole List', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'list-health-'));
  const run = (rows, ...args) => {
    const file = path.join(dir, 'rows.txt');
    fs.writeFileSync(file, rows.map(([id, data]) => JSON.stringify({ notice: 'data', id, version: 1, updatedAt: time, data })).join('\n'));
    const { status, stdout, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL('./health.mjs', import.meta.url)), file, ...args], { encoding: 'utf8' });
    return { status, stdout, stderr };
  };
  try {
    assert.deepEqual(run([['todo-done', done]]), { status: 0, stdout: '', stderr: '' });
    const bad = run([['todo-done', done], ['bug-x', { ...bug, answer: 'fix', touched: false }]]);
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /^Errors: 1\n- bug-x: /);
    const built = [['todo-done', done], ['todo-x', { ...base, kind: 'todo', owner: 'claude', work: 'built' }]];
    assert.deepEqual(run(built), { status: 0, stdout: '', stderr: '' });
    assert.match(run(built, '--maybe').stdout, /^Maybe: 1\n- todo-x: /);
    for (const rows of [[], [['bug-x', bug]]]) assert.equal(run(rows).status, 2);
    assert.match(run(Array.from({ length: 1000 }, (_, i) => [`todo-${i}`, done])).stderr, /cursor/);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
