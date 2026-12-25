// What a device does with one pulled record (Phase 17, SYNC-06, SYNC-08, CLASH-01), one
// named test per row of the device table. Runs under Vitest's default node environment:
// a pure function, no store, no component, no framework.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { decidePulled } from './mergeApply.js';

const BASE_BODY = { id: 'v1', versionLabel: 'base' };
const STORE_BODY = { id: 'v1', versionLabel: 'from another device' };
const LOCAL_EDIT = { id: 'v1', versionLabel: 'edited here' };

// A device that holds the record as the store last gave it, nothing guarded, nothing waiting.
function input(overrides = {}) {
  return {
    local: BASE_BODY,
    base: BASE_BODY,
    baseRev: 2,
    incoming: { rev: 3, seq: 9, body: STORE_BODY },
    guarded: false,
    waitingOnVersion: false,
    problems: [],
    sent: null,
    answer: false,
    ...overrides,
  };
}

const decided = (overrides) => decidePulled(input(overrides));

describe('decidePulled: skip comes first', () => {
  it('skips an incoming rev at or below the base rev, also when the incoming body equals the local body', () => {
    expect(decided({ incoming: { rev: 2, seq: 5, body: STORE_BODY } })).toEqual({ action: 'skip', heldFor: null });
    expect(decided({ incoming: { rev: 1, seq: 4, body: STORE_BODY } })).toEqual({ action: 'skip', heldFor: null });
    expect(decided({ incoming: { rev: 1, seq: 4, body: BASE_BODY } })).toEqual({ action: 'skip', heldFor: null });
  });

  it('skips before it sets aside, holds or adopts', () => {
    const stale = { rev: 2, seq: 5, body: STORE_BODY };
    expect(decided({ incoming: stale, problems: ['bad shape'] }).action).toBe('skip');
    expect(decided({ incoming: stale, guarded: true }).action).toBe('skip');
    expect(decided({ incoming: stale, local: LOCAL_EDIT }).action).toBe('skip');
  });

  it('lets a held store answer at the base rev through to the later rows, and skips one below it', () => {
    const late = { rev: 2, seq: 5, body: STORE_BODY };
    expect(decided({ incoming: late, answer: true, guarded: true })).toEqual({ action: 'hold', heldFor: 'guard' });
    expect(decided({ incoming: late, answer: true, local: LOCAL_EDIT })).toEqual({ action: 'hold', heldFor: 'waiting' });
    expect(decided({ incoming: late, answer: true })).toEqual({ action: 'apply', heldFor: null });
    expect(decided({ incoming: { rev: 1, seq: 4, body: STORE_BODY }, answer: true }).action).toBe('skip');
  });

  it('does not skip a record the device holds with no base', () => {
    expect(decided({ base: null, baseRev: undefined, incoming: { rev: 1, seq: 1, body: STORE_BODY }, local: LOCAL_EDIT }).action).toBe('hold');
  });
});

describe('decidePulled: set aside (D-08, SYNC-08)', () => {
  it('sets aside a record with problems, whatever else would hold it', () => {
    expect(decided({ problems: ['Sheet code taken'] })).toEqual({ action: 'setAside', heldFor: null });
    expect(decided({ problems: ['x'], guarded: true }).action).toBe('setAside');
    expect(decided({ problems: ['x'], local: LOCAL_EDIT }).action).toBe('setAside');
    expect(decided({ problems: ['x'], local: null, base: null }).action).toBe('setAside');
  });
});

describe('decidePulled: a guarded record holds (SYNC-06, K05)', () => {
  it('holds a guarded record the device holds, equal to its base', () => {
    expect(decided({ guarded: true })).toEqual({ action: 'hold', heldFor: 'guard' });
  });

  it('holds a guarded record with a waiting change, naming the guard', () => {
    expect(decided({ guarded: true, local: LOCAL_EDIT })).toEqual({ action: 'hold', heldFor: 'guard' });
  });

  it('holds a record the device lacks when it is guarded', () => {
    expect(decided({ guarded: true, local: null, base: null })).toEqual({ action: 'hold', heldFor: 'guard' });
  });

  it('holds a guarded record before it would adopt an equal body', () => {
    expect(decided({ guarded: true, incoming: { rev: 3, seq: 9, body: BASE_BODY } }).action).toBe('hold');
  });
});

describe('decidePulled: apply', () => {
  it('applies a record the device lacks', () => {
    expect(decided({ local: null, base: null })).toEqual({ action: 'apply', heldFor: null });
  });

  it('applies when the local body equals the base, nothing guards it and no waiting batch is on it', () => {
    expect(decided()).toEqual({ action: 'apply', heldFor: null });
  });
});

describe('decidePulled: adopt', () => {
  it('adopts an incoming body equal to the local body, also when the local body differs from its base', () => {
    expect(decided({ local: STORE_BODY })).toEqual({ action: 'adopt', heldFor: null });
    expect(decided({ local: { versionLabel: 'from another device', id: 'v1' }, base: BASE_BODY })).toEqual({ action: 'adopt', heldFor: null });
  });

  it('adopts the device\'s own save landing after a lost reply while a second save waits (K34)', () => {
    const second = { id: 'v1', versionLabel: 'second save' };
    expect(decided({ local: second, sent: STORE_BODY })).toEqual({ action: 'adopt', heldFor: null });
  });

  it('adopts the device\'s own save landing after a lost reply when the local body was reverted to the old base (K35)', () => {
    expect(decided({ local: BASE_BODY, sent: STORE_BODY })).toEqual({ action: 'adopt', heldFor: null });
  });

  it('does not adopt when the incoming body is neither the local body nor what was sent', () => {
    expect(decided({ local: LOCAL_EDIT, sent: { id: 'v1', versionLabel: 'something else' } }).action).toBe('hold');
  });
});

describe('decidePulled: a record with an unanswered send counts as waiting (plan 17-19, A2)', () => {
  const SENT_BODY = { id: 'v1', versionLabel: 'sent and never answered' };
  const THIRD_BODY = { id: 'v1', versionLabel: 'another device after the send' };

  it('holds a third body at a newer rev while the local body equals its base and a send is unanswered, naming waiting', () => {
    expect(decided({ local: BASE_BODY, sent: SENT_BODY, incoming: { rev: 3, seq: 9, body: THIRD_BODY } })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });

  it('still adopts the echo of the sent body (K35) and a body equal to the record, before the waiting row', () => {
    expect(decided({ local: BASE_BODY, sent: SENT_BODY, incoming: { rev: 3, seq: 9, body: SENT_BODY } }).action).toBe('adopt');
    expect(decided({ local: BASE_BODY, sent: SENT_BODY, incoming: { rev: 3, seq: 9, body: BASE_BODY } }).action).toBe('adopt');
  });

  it('still names the guard when the record is guarded', () => {
    expect(decided({ local: BASE_BODY, sent: SENT_BODY, guarded: true, incoming: { rev: 3, seq: 9, body: THIRD_BODY } })).toEqual({
      action: 'hold',
      heldFor: 'guard',
    });
  });

  it('still skips an incoming rev at or below the base rev, and applies with no send on the record', () => {
    expect(decided({ local: BASE_BODY, sent: SENT_BODY, incoming: { rev: 2, seq: 9, body: THIRD_BODY } }).action).toBe('skip');
    expect(decided({ local: BASE_BODY, sent: null, incoming: { rev: 3, seq: 9, body: THIRD_BODY } }).action).toBe('apply');
  });
});

describe('decidePulled: holds that are not a guard', () => {
  it('holds a waiting local change, naming it', () => {
    expect(decided({ local: LOCAL_EDIT })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });

  it('holds a local record that has no base yet as a waiting change', () => {
    expect(decided({ base: null, baseRev: undefined, local: LOCAL_EDIT, incoming: { rev: 1, seq: 1, body: STORE_BODY } })).toEqual({
      action: 'hold',
      heldFor: 'waiting',
    });
  });

  it('holds the version a waiting local batch or next version was made from, naming it', () => {
    expect(decided({ waitingOnVersion: true })).toEqual({ action: 'hold', heldFor: 'madeFrom' });
  });

  it('names the waiting change before what was made from the version when both hold', () => {
    expect(decided({ waitingOnVersion: true, local: LOCAL_EDIT }).heldFor).toBe('waiting');
  });
});

describe('decidePulled: a record an Import added here (261225-041)', () => {
  const FILE = { id: 'v1', versionLabel: 'from the file' };
  const added = (overrides) => decided({ base: null, baseRev: 0, local: FILE, added: FILE, incoming: { rev: 1, seq: 9, body: STORE_BODY }, ...overrides });

  it('an unchanged one gives way to the store', () => {
    expect(added({})).toEqual({ action: 'apply', heldFor: null });
  });

  it('holds, as waiting, while the maker has made a batch or a next version from it', () => {
    expect(added({ waitingOnVersion: true })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });

  it('holds one the maker has changed', () => {
    expect(added({ local: LOCAL_EDIT })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });

  it('adopts an incoming body equal to the file body when no send is out', () => {
    expect(added({ local: LOCAL_EDIT, incoming: { rev: 1, seq: 9, body: FILE } })).toEqual({ action: 'adopt', heldFor: null });
    expect(added({ local: LOCAL_EDIT, sent: LOCAL_EDIT, incoming: { rev: 1, seq: 9, body: FILE } })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });

  it('a guard still holds, a failed check still sets aside and an equal body still adopts', () => {
    expect(added({ guarded: true })).toEqual({ action: 'hold', heldFor: 'guard' });
    expect(added({ problems: ['bad'] })).toEqual({ action: 'setAside', heldFor: null });
    expect(added({ incoming: { rev: 1, seq: 9, body: FILE } })).toEqual({ action: 'adopt', heldFor: null });
    expect(added({ local: LOCAL_EDIT, incoming: { rev: 1, seq: 9, body: LOCAL_EDIT } })).toEqual({ action: 'adopt', heldFor: null });
  });

  it('once it has a base the mark changes nothing', () => {
    expect(decided({ added: BASE_BODY, waitingOnVersion: true })).toEqual({ action: 'hold', heldFor: 'madeFrom' });
    expect(decided({ added: LOCAL_EDIT, local: LOCAL_EDIT })).toEqual({ action: 'hold', heldFor: 'waiting' });
  });
});

describe('decidePulled: purity and reach', () => {
  it('decides the same input twice with equal output and changes none of it', () => {
    const args = input({ local: LOCAL_EDIT });
    const before = structuredClone(args);
    expect(decidePulled(args)).toEqual(decidePulled(args));
    expect(args).toEqual(before);
  });

  it('never answers a merge: the device is not a merger', () => {
    const actions = new Set();
    for (const guarded of [false, true]) {
      for (const local of [null, BASE_BODY, LOCAL_EDIT, STORE_BODY]) {
        for (const waitingOnVersion of [false, true]) {
          for (const rev of [1, 2, 3]) {
            actions.add(decided({ guarded, local, waitingOnVersion, incoming: { rev, seq: rev, body: STORE_BODY } }).action);
          }
        }
      }
    }
    expect([...actions].sort()).toEqual(['adopt', 'apply', 'hold', 'skip']);
  });

  it('imports nothing but canonical.js', () => {
    const source = readFileSync(new URL('./mergeApply.js', import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    const specifiers = [...source.matchAll(/from\s+(['"])([^'"]+)\1/g)].map((match) => match[2]);
    expect(specifiers).toEqual(['./canonical.js']);
  });
});
