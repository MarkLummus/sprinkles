// node --test .claude/hooks/reply-length.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { warning } from './reply-length.mjs';

const mark = (text) => ({ type: 'user', origin: { kind: 'human' }, message: { content: text } });
const agent = { type: 'user', isMeta: true, origin: { kind: 'peer' }, message: { content: 'An agent is done.' } };
const result = { type: 'user', message: { content: [{ type: 'tool_result', content: 'x' }] } };
const say = (count, stop = 'end_turn', more = {}) => ({ type: 'assistant', message: { stop_reason: stop, content: [{ type: 'text', text: 'word '.repeat(count) }] }, ...more });

test('short replies say nothing', () => {
  assert.equal(warning([]), '');
  assert.equal(warning([mark('Go'), say(60), mark('Yes')]), '');
  assert.equal(warning([mark('Go'), say(20), agent, say(20), agent, say(20), mark('Yes')]), '');
});

test('a reply over 100 words is named with its length', () => {
  assert.match(warning([mark('Go'), say(236), mark('Yes')]), /1 of 1 .* over 100 words \(longest 236\)/);
  assert.equal(warning([mark('Go'), say(100), mark('Yes')]), '');
});

test('many replies to one message of his are named, however short', () => {
  assert.match(warning([mark('Go'), ...Array.from({ length: 4 }, () => [agent, say(20)]).flat(), mark('Yes')]), /4 replies \(80 words\)/);
});

test('only what followed his last message but the present one counts', () => {
  assert.equal(warning([mark('Go'), say(400), mark('Shorter'), say(20), mark('Yes')]), '');
  // The present prompt may not be in the transcript yet.
  assert.match(warning([mark('Go'), say(400)]), /longest 400/);
  assert.equal(warning([mark('Go'), say(400), mark('Shorter'), say(20)]), '');
});

test('words between tool calls, tool results and subagents are not replies', () => {
  assert.equal(warning([mark('Go'), say(300, 'tool_use'), result, say(300, 'end_turn', { isSidechain: true }), say(20), mark('Yes')]), '');
});

test('a reply written over several lines of the transcript is one reply', () => {
  const part = (count) => ({ ...say(count), message: { ...say(count).message, id: 'msg_1' } });
  assert.match(warning([mark('Go'), part(80), part(80), mark('Yes')]), /1 of 1 .*longest 160/);
});

test('as a hook: exit 0 always, and silence when it cannot read', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reply-')), 't.jsonl');
  fs.writeFileSync(file, [mark('Go'), say(236)].map((one) => JSON.stringify(one)).join('\n') + '\n{"half');
  const run = (input) => spawnSync(process.execPath, [fileURLToPath(new URL('./reply-length.mjs', import.meta.url))], { input, encoding: 'utf8' });
  const long = run(JSON.stringify({ transcript_path: file, prompt: 'Yes' }));
  assert.deepEqual([long.status, /longest 236/.test(long.stdout)], [0, true]);
  for (const input of ['', '{}', JSON.stringify({ transcript_path: '/none', prompt: 'Yes' })]) {
    const { status, stdout, stderr } = run(input);
    assert.deepEqual([status, stdout, stderr], [0, '', '']);
  }
  fs.rmSync(path.dirname(file), { recursive: true });
});
