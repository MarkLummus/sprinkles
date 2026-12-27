// The sync state's words, as tables (Phase 17, SYNC-05). Pure: runs under Vitest's default node environment,
// importing no store, no component and no framework. Every phrase is copied from sketch 021's boards
// (five-states.html, this-device-page.html, notices.html).
import { describe, it, expect } from 'vitest';
import { barLine, pageBlock, resultLine, entryWords, heldWords, spokenLine, clockTime, SENDING_DELAY_MS } from './syncState.js';

const none = { behind: false, signedOut: false, failed: false, lookAt: 0, offline: false, sending: false, waiting: 0 };
const bar = (over) => barLine({ ...none, ...over });

describe('barLine, the lines a device sees before any sending exists', () => {
  it('says 3 changes waiting when 3 wait', () => {
    expect(bar({ waiting: 3 })).toEqual({ state: 'waiting', first: '3 changes waiting', second: null });
  });

  it('says 1 change waiting for one', () => {
    expect(bar({ waiting: 1 })).toEqual({ state: 'waiting', first: '1 change waiting', second: null });
  });

  it('says Up to date when nothing waits and nothing else is true', () => {
    expect(bar({})).toEqual({ state: 'up-to-date', first: 'Up to date', second: null });
  });

  it('gives the count in full for 1, 2 and 1234', () => {
    expect(bar({ waiting: 1 }).first).toBe('1 change waiting');
    expect(bar({ waiting: 2 }).first).toBe('2 changes waiting');
    expect(bar({ waiting: 1234 }).first).toBe('1234 changes waiting');
  });
});

describe('barLine, every phrase in the board order', () => {
  // Each row has every later condition also true, with waiting 2 so Couldn't send can hold. Offline is true
  // in every row but the Sign in again and Couldn't send rows, which offline hides (K08).
  const everyLater = { behind: true, signedOut: true, failed: true, lookAt: 3, offline: true, sending: true, waiting: 2 };
  const rows = [
    ['Sign in again', { ...everyLater, offline: false }, { state: 'attention', first: 'Sign in again', second: '2 waiting' }],
    ['Update needed', { ...everyLater, signedOut: false }, { state: 'attention', first: 'Update needed', second: '2 waiting' }],
    ["Couldn't send", { ...everyLater, signedOut: false, behind: false, offline: false }, { state: 'attention', first: "Couldn't send", second: '2 waiting' }],
    ['3 things to look at', { ...everyLater, signedOut: false, behind: false, failed: false }, { state: 'attention', first: '3 things to look at', second: '2 waiting' }],
    ['Offline', { ...none, offline: true, sending: true, waiting: 2 }, { state: 'offline', first: 'Offline', second: '2 waiting' }],
    ['Sending', { ...none, sending: true, waiting: 2 }, { state: 'sending', first: 'Sending', second: null }],
    ['2 changes waiting', { ...none, waiting: 2 }, { state: 'waiting', first: '2 changes waiting', second: null }],
    ['Up to date', { ...none }, { state: 'up-to-date', first: 'Up to date', second: null }],
  ];
  for (const [name, input, want] of rows) {
    it(`${name} wins over every phrase after it`, () => {
      expect(barLine(input)).toEqual(want);
    });
  }

  it('says Offline, not Sign in again or Couldn\'t send, when offline is true with both true', () => {
    expect(bar({ offline: true, signedOut: true, failed: true, waiting: 2 })).toEqual({
      state: 'offline',
      first: 'Offline',
      second: '2 waiting',
    });
  });

  it('says 3 things to look at before Offline, with the wait as the second phrase', () => {
    expect(bar({ offline: true, lookAt: 3, waiting: 2 })).toEqual({
      state: 'attention',
      first: '3 things to look at',
      second: '2 waiting',
    });
  });

  // Moved on purpose: plan 17-18 moved this test (Mark's decision of 2026-12-16, sketch 021 decisions 15 to 17): plan
  // 17-02 let a failed run with nothing waiting fall through to Up to date; it now reads Couldn't check, which
  // takes Couldn't send's place in the order. It still never says Couldn't send, and Offline still wins.
  it('does not say Couldn\'t send for a failed run with nothing waiting (K09); it says Couldn\'t check', () => {
    expect(bar({ failed: true, waiting: 0 })).toEqual({ state: 'attention', first: "Couldn't check", second: null });
    expect(bar({ failed: true, waiting: 0, offline: true }).first).toBe('Offline');
    expect(bar({ failed: true, waiting: 0, lookAt: 1 })).toEqual({ state: 'attention', first: "Couldn't check", second: null });
  });

  it("answers Couldn't check with the attention state and no second phrase, whatever lookAt is", () => {
    for (const lookAt of [0, 1, 3, 1234]) {
      expect(bar({ failed: true, waiting: 0, lookAt })).toEqual({ state: 'attention', first: "Couldn't check", second: null });
    }
  });

  it('says Update needed with 1 waiting as the second phrase', () => {
    expect(bar({ behind: true, waiting: 1 })).toEqual({ state: 'attention', first: 'Update needed', second: '1 waiting' });
  });

  it('carries no second phrase for Sending, waiting and Up to date whatever waiting is', () => {
    expect(bar({ sending: true, waiting: 5 }).second).toBeNull();
    expect(bar({ sending: true, waiting: 0 }).second).toBeNull();
    expect(bar({ waiting: 5 }).second).toBeNull();
    expect(bar({ waiting: 0 }).second).toBeNull();
  });

  it('carries no second phrase after an attention or offline phrase when nothing waits', () => {
    expect(bar({ signedOut: true }).second).toBeNull();
    expect(bar({ behind: true }).second).toBeNull();
    expect(bar({ offline: true }).second).toBeNull();
    expect(bar({ lookAt: 1 }).second).toBeNull();
  });

  it('answers Sending for a check, sending true with waiting 0', () => {
    expect(bar({ sending: true, waiting: 0 })).toEqual({ state: 'sending', first: 'Sending', second: null });
  });

  it('says 1 thing to look at for one and N things for the rest, count in full', () => {
    expect(bar({ lookAt: 1 }).first).toBe('1 thing to look at');
    expect(bar({ lookAt: 1234 }).first).toBe('1234 things to look at');
  });

  it('says 3 things to look at · 12 waiting as the board draws its longest line', () => {
    const line = bar({ lookAt: 3, waiting: 12 });
    expect(`${line.first} · ${line.second}`).toBe('3 things to look at · 12 waiting');
  });

  it('never caps a count', () => {
    expect(bar({ waiting: 100 }).first).toBe('100 changes waiting');
    expect(bar({ waiting: 99999 }).first).toBe('99999 changes waiting');
  });
});

describe('pageBlock, the State block per state', () => {
  const block = (over) => pageBlock({ signedOut: false, failed: false, lookAt: 0, offline: false, sending: false, waiting: 0, sendingCount: 0, lastSentAt: null, lastCheckedAt: null, now: new Date(2026, 11, 12, 14, 2).getTime(), ...over });
  const at1402 = new Date(2026, 11, 12, 14, 2).getTime();
  const at1340 = new Date(2026, 11, 12, 13, 40).getTime();

  it('up: Up to date, Last sent HH:MM., Send now outline', () => {
    expect(block({ lastSentAt: at1402 })).toEqual({
      mark: 'up-to-date',
      lead: 'Up to date',
      detail: 'Last sent 14:02.',
      label: 'Send now',
      variant: 'outline',
      busy: false,
    });
  });

  it('up with lastSentAt null: the line is Nothing to send.', () => {
    expect(block({ lastSentAt: null }).detail).toBe('Nothing to send.');
    expect(block({ lastSentAt: null }).lead).toBe('Up to date');
  });

  it('waiting: N changes waiting, Saved on this device, not yet sent., Send now filled', () => {
    expect(block({ waiting: 3 })).toEqual({
      mark: 'waiting',
      lead: '3 changes waiting',
      detail: 'Saved on this device, not yet sent.',
      label: 'Send now',
      variant: 'filled',
      busy: false,
    });
    expect(block({ waiting: 1 }).lead).toBe('1 change waiting');
  });

  it('sending with sendingCount 3: Sending, Sending 3 changes., Sending busy, outline', () => {
    expect(block({ sending: true, waiting: 3, sendingCount: 3 })).toEqual({
      mark: 'sending',
      lead: 'Sending',
      detail: 'Sending 3 changes.',
      label: 'Sending',
      variant: 'outline',
      busy: true,
    });
  });

  it('sending with sendingCount 1: Sending 1 change.', () => {
    expect(block({ sending: true, waiting: 1, sendingCount: 1 }).detail).toBe('Sending 1 change.');
  });

  it('sending a check (sendingCount 0) keeps the up line under Sending and never says 0 (K91)', () => {
    const withTime = block({ sending: true, sendingCount: 0, lastSentAt: at1402 });
    expect(withTime).toEqual({
      mark: 'sending',
      lead: 'Sending',
      detail: 'Last sent 14:02.',
      label: 'Sending',
      variant: 'outline',
      busy: true,
    });
    const never = block({ sending: true, sendingCount: 0, lastSentAt: null });
    expect(never.detail).toBe('Nothing to send.');
    expect(never.busy).toBe(true);
    expect(JSON.stringify([withTime, never])).not.toMatch(/\b0 change/);
  });

  it('offline: Offline, the kept-on-this-device line, Send now outline, with waiting 2 and with waiting 0 (K12)', () => {
    const want = {
      mark: 'offline',
      lead: 'Offline',
      detail: 'Changes are kept on this device and send when the connection returns.',
      label: 'Send now',
      variant: 'outline',
      busy: false,
    };
    expect(block({ offline: true, waiting: 2 })).toEqual(want);
    expect(block({ offline: true, waiting: 0 })).toEqual(want);
  });

  it('signin: Sign in again, the ran-out line, Sign in again filled', () => {
    expect(block({ signedOut: true, waiting: 3 })).toEqual({
      mark: 'attention',
      lead: 'Sign in again',
      detail: 'Your sign-in ran out. Your changes are safe on this device and send once you sign in.',
      label: 'Sign in again',
      variant: 'filled',
      busy: false,
    });
  });

  it("failed: Couldn't send N changes, Sprinkles will try again line, Send now filled", () => {
    expect(block({ failed: true, waiting: 3 })).toEqual({
      mark: 'attention',
      lead: "Couldn't send 3 changes",
      detail: 'Sprinkles will try again. Your changes are safe on this device.',
      label: 'Send now',
      variant: 'filled',
      busy: false,
    });
    expect(block({ failed: true, waiting: 1 }).lead).toBe("Couldn't send 1 change");
  });

  // Moved on purpose: plan 17-18 moved this test (Mark's decision of 2026-12-16, sketch 021 decisions 15 to 17): a failed
  // run with nothing waiting no longer reads Up to date. It still never says Couldn't send, and now says
  // Couldn't check.
  it('failed with waiting 0 is not given: never Couldn\'t send 0 changes (K09); the block is Couldn\'t check', () => {
    const b = block({ failed: true, waiting: 0, lastSentAt: at1402, lastCheckedAt: at1340, now: at1402 });
    expect(b.lead).toBe("Couldn't check for changes");
    expect(JSON.stringify(b)).not.toMatch(/Couldn't send/);
  });

  it("Couldn't check: the attention mark, the lead, the line ending Last checked 13:40., Check now filled, not busy", () => {
    expect(block({ failed: true, waiting: 0, lastCheckedAt: at1340, now: at1402 })).toEqual({
      mark: 'attention',
      lead: "Couldn't check for changes",
      detail: 'Sprinkles will try again. Changes from other devices may not be here yet. Last checked 13:40.',
      label: 'Check now',
      variant: 'filled',
      busy: false,
    });
  });

  it('look: N things to look at, Nothing is lost line, Send now outline, with waiting 3 too', () => {
    const want = {
      mark: 'attention',
      lead: '3 things to look at',
      detail: 'Nothing is lost. Each is listed below.',
      label: 'Send now',
      variant: 'outline',
      busy: false,
    };
    expect(block({ lookAt: 3 })).toEqual(want);
    expect(block({ lookAt: 3, waiting: 3 })).toEqual(want);
    expect(block({ lookAt: 1 }).lead).toBe('1 thing to look at');
  });

  it("variant is a lookup by state: only waiting, signin, failed and Couldn't check are filled", () => {
    expect(block({}).variant).toBe('outline');
    expect(block({ waiting: 4 }).variant).toBe('filled');
    expect(block({ signedOut: true }).variant).toBe('filled');
    expect(block({ failed: true, waiting: 4 }).variant).toBe('filled');
    expect(block({ failed: true, waiting: 0 }).variant).toBe('filled');
    expect(block({ lookAt: 2, waiting: 4 }).variant).toBe('outline');
    expect(block({ offline: true, waiting: 4 }).variant).toBe('outline');
    expect(block({ sending: true, waiting: 4, sendingCount: 4 }).variant).toBe('outline');
  });

  it('busy is true only in the sending state', () => {
    expect(block({ sending: true, sendingCount: 2, waiting: 2 }).busy).toBe(true);
    for (const over of [{}, { waiting: 2 }, { offline: true }, { signedOut: true }, { failed: true, waiting: 2 }, { failed: true, waiting: 0 }, { lookAt: 1 }]) {
      expect(block(over).busy).toBe(false);
    }
  });

  it('says Offline, not Sign in again or Couldn\'t send, when offline', () => {
    expect(block({ offline: true, signedOut: true, failed: true, waiting: 2 }).lead).toBe('Offline');
  });
});

describe("Couldn't check, a failed run with nothing waiting (plan 17-18, sketch 021 decisions 15 to 17)", () => {
  const block = (over) => pageBlock({ signedOut: false, failed: true, lookAt: 0, offline: false, sending: false, waiting: 0, sendingCount: 0, lastSentAt: null, lastCheckedAt: null, now: new Date(2026, 11, 12, 14, 2).getTime(), ...over });
  const local = (d, h, m, ms = 0) => new Date(2026, 11, d, h, m, 0, ms).getTime();
  const TRIES = 'Sprinkles will try again. Changes from other devices may not be here yet.';

  it('ends the line with Last checked 13:40. when the last check was on the same local day as now', () => {
    expect(block({ lastCheckedAt: local(12, 13, 40), now: local(12, 14, 2) }).detail).toBe(`${TRIES} Last checked 13:40.`);
  });

  it('ends the line with Last checked 12 Dec. when the last check was on an earlier local day', () => {
    expect(block({ lastCheckedAt: local(12, 13, 40), now: local(13, 9, 5) }).detail).toBe(`${TRIES} Last checked 12 Dec.`);
    expect(block({ lastCheckedAt: local(2, 8, 0), now: local(12, 9, 0) }).detail).toBe(`${TRIES} Last checked 2 Dec.`);
  });

  it('has its two sentences only when lastCheckedAt is null', () => {
    expect(block({ lastCheckedAt: null }).detail).toBe(TRIES);
  });

  it('reads a check at 23:59 on the day before now as the earlier day, with its date and no time', () => {
    expect(block({ lastCheckedAt: local(11, 23, 59), now: local(12, 0, 1) }).detail).toBe(`${TRIES} Last checked 11 Dec.`);
  });

  it('reads a check at 00:00 on the same day as now as Last checked 00:00.', () => {
    expect(block({ lastCheckedAt: local(12, 0, 0), now: local(12, 23, 59) }).detail).toBe(`${TRIES} Last checked 00:00.`);
  });

  it('reads a lastCheckedAt on a later local day than now as any other day, with the date', () => {
    expect(block({ lastCheckedAt: local(13, 9, 0), now: local(12, 9, 0) }).detail).toBe(`${TRIES} Last checked 13 Dec.`);
  });

  it("wins over N things to look at: Couldn't check, no second phrase, in the bar and the page block", () => {
    expect(barLine({ ...none, failed: true, lookAt: 3 })).toEqual({ state: 'attention', first: "Couldn't check", second: null });
    expect(block({ lookAt: 3 }).lead).toBe("Couldn't check for changes");
  });

  it('is hidden by Offline, shadowed by Sign in again and by Update needed', () => {
    expect(barLine({ ...none, failed: true, offline: true }).first).toBe('Offline');
    expect(block({ offline: true }).lead).toBe('Offline');
    expect(barLine({ ...none, failed: true, signedOut: true }).first).toBe('Sign in again');
    expect(block({ signedOut: true }).lead).toBe('Sign in again');
    expect(barLine({ ...none, failed: true, behind: true }).first).toBe('Update needed');
  });

  it('holds while a run is in progress: Couldn\'t check, not Sending, and the block is not busy', () => {
    expect(barLine({ ...none, failed: true, sending: true })).toEqual({ state: 'attention', first: "Couldn't check", second: null });
    const b = block({ sending: true });
    expect(b.lead).toBe("Couldn't check for changes");
    expect(b.busy).toBe(false);
  });

  it("failed with waiting 1 answers Couldn't send with Send now; the same input with waiting 0 answers Couldn't check with Check now", () => {
    expect(barLine({ ...none, failed: true, waiting: 1 }).first).toBe("Couldn't send");
    const send = block({ waiting: 1 });
    expect(send.lead).toBe("Couldn't send 1 change");
    expect(send.label).toBe('Send now');
    const check = block({ waiting: 0 });
    expect(check.lead).toBe("Couldn't check for changes");
    expect(check.label).toBe('Check now');
  });

  it('failed false with waiting 0 answers Up to date with Send now outline, as before', () => {
    expect(block({ failed: false, lastSentAt: local(12, 14, 2) })).toEqual({
      mark: 'up-to-date',
      lead: 'Up to date',
      detail: 'Last sent 14:02.',
      label: 'Send now',
      variant: 'outline',
      busy: false,
    });
    expect(barLine({ ...none }).first).toBe('Up to date');
  });

  it('Check now is the label of this state only', () => {
    const states = [
      block({ failed: false }),
      block({ failed: false, waiting: 3 }),
      block({ failed: false, sending: true, sendingCount: 2, waiting: 2 }),
      block({ failed: false, offline: true }),
      block({ failed: false, signedOut: true }),
      block({ failed: false, lookAt: 2 }),
      block({ waiting: 2 }),
    ];
    for (const b of states) expect(b.label).not.toBe('Check now');
    expect(block({}).label).toBe('Check now');
  });

  it('Up to date is never answered for a failed run with nothing waiting, over every combination of the other inputs', () => {
    const bools = [false, true];
    for (const sending of bools) {
      for (const offline of bools) {
        for (const signedOut of bools) {
          for (const behind of bools) {
            for (const lookAt of [0, 2]) {
              const input = { behind, signedOut, failed: true, lookAt, offline, sending, waiting: 0 };
              expect(barLine(input).first, JSON.stringify(input)).not.toBe('Up to date');
              expect(barLine(input).state, JSON.stringify(input)).not.toBe('up-to-date');
              const page = pageBlock({ ...input, sendingCount: 0, lastSentAt: null, lastCheckedAt: null, now: 0 });
              expect(page.lead, JSON.stringify(input)).not.toBe('Up to date');
              expect(page.mark, JSON.stringify(input)).not.toBe('up-to-date');
            }
          }
        }
      }
    }
  });

  it("holds exactly the board's strings for the new state, by value", () => {
    const bar = barLine({ ...none, failed: true });
    const page = block({ lastCheckedAt: local(12, 13, 40), now: local(12, 14, 2) });
    expect([bar.first, page.lead, page.label]).toEqual(["Couldn't check", "Couldn't check for changes", 'Check now']);
    expect(page.detail).toBe("Sprinkles will try again. Changes from other devices may not be here yet. Last checked 13:40.");
  });

  it('never says Couldn\'t send anywhere in the Couldn\'t check answers', () => {
    const all = [barLine({ ...none, failed: true }), block({ lastCheckedAt: local(12, 13, 40) }), block({ lastCheckedAt: null })];
    expect(JSON.stringify(all)).not.toMatch(/Couldn't send/);
  });
});

describe('resultLine', () => {
  it('says Sent 1 change. and Sent 3 changes.', () => {
    expect(resultLine({ kind: 'sent', count: 1 })).toBe('Sent 1 change.');
    expect(resultLine({ kind: 'sent', count: 3 })).toBe('Sent 3 changes.');
  });

  it('says Nothing to send. Checked HH:MM. with the time', () => {
    const at = new Date(2026, 11, 12, 14, 2).getTime();
    expect(resultLine({ kind: 'nothing', at })).toBe('Nothing to send. Checked 14:02.');
  });

  it('says No connection. Changes stay on this device. when offline', () => {
    expect(resultLine({ kind: 'offline' })).toBe('No connection. Changes stay on this device.');
  });

  it('throws on a kind it does not know, a caller bug', () => {
    expect(() => resultLine({ kind: 'failed' })).toThrow();
  });
});

describe('entryWords, the four To look at kinds', () => {
  const CLASH = 'Changed on two devices. The last change was kept; the other is saved as a copy.';
  const UNSENT = 'Could not be sent. Everything else went. It is still on this device.';
  const SET_ASIDE = 'Came from another device but could not be added here. Everything else came.';

  it('clash on a batch: Batch D Mon, recipe; Open batch', () => {
    expect(entryWords({ kind: 'clash', tbl: 'batches', recipeName: 'Pineapple', churnDate: '2026-11-12' })).toEqual({
      what: 'Batch 12 Nov, Pineapple',
      happened: CLASH,
      open: 'Open batch',
    });
  });

  it('clash on a version: recipe, version N; Open version', () => {
    expect(entryWords({ kind: 'clash', tbl: 'versions', recipeName: 'Pineapple', versionLabel: 'v2', ordinal: 2 })).toEqual({
      what: 'Pineapple, version 2',
      happened: CLASH,
      open: 'Open version',
    });
  });

  it('clash on a recipe: named by the recipe, Open recipe', () => {
    expect(entryWords({ kind: 'clash', tbl: 'recipes', recipeName: 'Pineapple' })).toEqual({
      what: 'Pineapple',
      happened: CLASH,
      open: 'Open recipe',
    });
  });

  it('late with lock batch: the version has a batch', () => {
    expect(entryWords({ kind: 'late', tbl: 'versions', lock: 'batch', recipeName: 'Pineapple', versionLabel: 'v2', ordinal: 2 })).toEqual({
      what: 'Pineapple, version 2',
      happened: 'Edit arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy.',
      open: 'Open version',
    });
  });

  it('late with lock child: the version has a next version', () => {
    expect(entryWords({ kind: 'late', tbl: 'versions', lock: 'child', recipeName: 'Pineapple', versionLabel: 'v2', ordinal: 2 })).toEqual({
      what: 'Pineapple, version 2',
      happened: 'Edit arrived late. Version 2 has a next version, so it stays as it was. The edit is saved as a copy.',
      open: 'Open version',
    });
  });

  it('late on a version with ordinal 2 and label v2 says version 2 and Version 2; with no ordinal the label stands in both places (K13)', () => {
    const withOrdinal = entryWords({ kind: 'late', tbl: 'versions', lock: 'batch', recipeName: 'Pineapple', versionLabel: 'v2', ordinal: 2 });
    expect(withOrdinal.what).toBe('Pineapple, version 2');
    expect(withOrdinal.happened).toBe('Edit arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy.');
    const noOrdinal = entryWords({ kind: 'late', tbl: 'versions', lock: 'batch', recipeName: null, versionLabel: 'v2', ordinal: null });
    expect(noOrdinal.what).toBe('v2');
    expect(noOrdinal.happened).toBe('Edit arrived late. v2 has a batch, so it stays as it was. The edit is saved as a copy.');
  });

  it('late on a version with no number and no label says This version, never null (bug-sync-late-edit-line-says-null)', () => {
    for (const versionLabel of [null, '']) {
      const facts = { kind: 'late', tbl: 'versions', recipeName: null, versionLabel, ordinal: null };
      expect(entryWords({ ...facts, lock: 'batch' }).happened).toBe(
        'Edit arrived late. This version has a batch, so it stays as it was. The edit is saved as a copy.',
      );
      expect(entryWords({ ...facts, lock: 'child' }).happened).toBe(
        'Edit arrived late. This version has a next version, so it stays as it was. The edit is saved as a copy.',
      );
    }
  });

  it('unsent on a batch: Batch D Mon, recipe; Open batch', () => {
    expect(entryWords({ kind: 'unsent', tbl: 'batches', recipeName: 'Mexican Chocolate', churnDate: '2026-11-09' })).toEqual({
      what: 'Batch 9 Nov, Mexican Chocolate',
      happened: UNSENT,
      open: 'Open batch',
    });
  });

  it("setAside on a version with a recipe name: the recipe and the version's own label, no link (decide-sync-set-aside-version-name)", () => {
    expect(entryWords({ kind: 'setAside', tbl: 'versions', recipeName: 'Pineapple', versionLabel: 'audit aside', ordinal: null })).toEqual({
      what: 'Pineapple, audit aside',
      happened: SET_ASIDE,
      open: null,
    });
  });

  it('setAside on a version without a recipe name: the label, no link', () => {
    expect(entryWords({ kind: 'setAside', tbl: 'versions', recipeName: null, versionLabel: 'v3', ordinal: null })).toEqual({
      what: 'v3',
      happened: SET_ASIDE,
      open: null,
    });
  });

  it('setAside on a version with no label: the recipe alone, and This version where neither is known', () => {
    for (const versionLabel of [null, '']) {
      expect(entryWords({ kind: 'setAside', tbl: 'versions', recipeName: 'Pineapple', versionLabel, ordinal: null }).what).toBe('Pineapple');
      expect(entryWords({ kind: 'setAside', tbl: 'versions', recipeName: null, versionLabel, ordinal: null }).what).toBe('This version');
    }
  });

  it('setAside on a batch without a recipe name: Batch D Mon alone', () => {
    expect(entryWords({ kind: 'setAside', tbl: 'batches', recipeName: null, churnDate: '2026-11-09' })).toEqual({
      what: 'Batch 9 Nov',
      happened: SET_ASIDE,
      open: null,
    });
  });

  it('throws on a kind it does not know, a caller bug', () => {
    expect(() => entryWords({ kind: 'lost', tbl: 'batches' })).toThrow();
  });
});

describe('spokenLine, the polite line once per change of words', () => {
  const up = bar({});
  const w1 = bar({ waiting: 1 });
  const w3 = bar({ waiting: 3 });
  const sending = bar({ sending: true, waiting: 3 });
  const offline3 = bar({ offline: true, waiting: 3 });
  const offline0 = bar({ offline: true });
  const signin = bar({ signedOut: true });

  it('with previous null says a waiting line and not Up to date (DS4)', () => {
    expect(spokenLine(null, bar({ waiting: 2 }), { visibleWait: false })).toBe('2 changes waiting.');
    expect(spokenLine(null, up, { visibleWait: false })).toBeNull();
    expect(spokenLine(null, up, { visibleWait: true })).toBeNull();
  });

  it('says 3 changes waiting. after Up to date', () => {
    expect(spokenLine(up, w3, { visibleWait: false })).toBe('3 changes waiting.');
  });

  it('never says Sending', () => {
    expect(spokenLine(w3, sending, { visibleWait: false })).toBeNull();
    expect(spokenLine(up, sending, { visibleWait: true })).toBeNull();
    expect(spokenLine(null, sending, { visibleWait: false })).toBeNull();
  });

  it('does not say Up to date. after 1 change waiting when the wait was not visible', () => {
    expect(spokenLine(w1, up, { visibleWait: false })).toBeNull();
  });

  it('says Up to date. after Offline', () => {
    expect(spokenLine(offline3, up, { visibleWait: false })).toBe('Up to date.');
    expect(spokenLine(offline0, up, { visibleWait: false })).toBe('Up to date.');
  });

  it('says Up to date. after an attention line', () => {
    expect(spokenLine(signin, up, { visibleWait: false })).toBe('Up to date.');
    expect(spokenLine(bar({ behind: true }), up, { visibleWait: false })).toBe('Up to date.');
  });

  it('says Up to date. after a wait the maker could see', () => {
    expect(spokenLine(w3, up, { visibleWait: true })).toBe('Up to date.');
  });

  it('says Up to date. after Offline when Sending stood between (bug-sync-up-to-date-not-said-after-slow-send)', () => {
    expect(spokenLine(offline3, sending, { visibleWait: false })).toBeNull();
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: offline3 })).toBe('Up to date.');
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: offline0 })).toBe('Up to date.');
  });

  it('says Up to date. after an attention line when Sending stood between', () => {
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: signin })).toBe('Up to date.');
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: bar({ behind: true }) })).toBe('Up to date.');
  });

  it('does not say Up to date. after Sending unless the line before it was Offline, attention or a wait the maker could see', () => {
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: w1 })).toBeNull();
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: up })).toBeNull();
    expect(spokenLine(sending, up, { visibleWait: false })).toBeNull();
    expect(spokenLine(sending, up, { visibleWait: false, beforeSending: null })).toBeNull();
    expect(spokenLine(sending, up, { visibleWait: true, beforeSending: w3 })).toBe('Up to date.');
  });

  it('reads beforeSending only when the line before Up to date is Sending', () => {
    expect(spokenLine(w1, up, { visibleWait: false, beforeSending: offline3 })).toBeNull();
  });

  it('says nothing when the words did not change', () => {
    expect(spokenLine(w3, bar({ waiting: 3 }), { visibleWait: true })).toBeNull();
    expect(spokenLine(up, bar({}), { visibleWait: true })).toBeNull();
    expect(spokenLine(signin, bar({ signedOut: true }), { visibleWait: false })).toBeNull();
  });

  it('says Offline · 3 waiting. with the middle dot', () => {
    expect(spokenLine(w3, offline3, { visibleWait: false })).toBe('Offline · 3 waiting.');
    expect(spokenLine(w3, offline3, { visibleWait: false })).toContain('·');
  });

  it('says Sign in again. and Update needed.', () => {
    expect(spokenLine(up, signin, { visibleWait: false })).toBe('Sign in again.');
    expect(spokenLine(up, bar({ behind: true }), { visibleWait: false })).toBe('Update needed.');
  });

  it("says Couldn't check. once when the bar's words become it, after Up to date or a wait", () => {
    const check = bar({ failed: true });
    expect(spokenLine(up, check, { visibleWait: false })).toBe("Couldn't check.");
    expect(spokenLine(w3, check, { visibleWait: false })).toBe("Couldn't check.");
    expect(spokenLine(null, check, { visibleWait: false })).toBe("Couldn't check.");
  });

  it("says nothing while Couldn't check stands, over many failed tries", () => {
    const check = bar({ failed: true });
    expect(spokenLine(check, bar({ failed: true }), { visibleWait: false })).toBeNull();
    expect(spokenLine(check, bar({ failed: true, sending: true }), { visibleWait: true })).toBeNull();
  });

  it("says Up to date. when the line after Couldn't check is Up to date", () => {
    expect(spokenLine(bar({ failed: true }), up, { visibleWait: false })).toBe('Up to date.');
  });

  it('says again when only the count moves', () => {
    expect(spokenLine(w1, w3, { visibleWait: false })).toBe('3 changes waiting.');
  });
});

describe('clockTime and SENDING_DELAY_MS', () => {
  it('reads 24-hour local HH:MM, padded', () => {
    expect(clockTime(new Date(2026, 11, 12, 9, 5).getTime())).toBe('09:05');
  });

  it('keeps the minutes as they stand and never rounds up (14:02:59 is 14:02)', () => {
    expect(clockTime(new Date(2026, 11, 12, 14, 2, 59, 999).getTime())).toBe('14:02');
  });

  it('reads midnight as 00:00', () => {
    expect(clockTime(new Date(2026, 11, 12, 0, 0).getTime())).toBe('00:00');
  });

  it('SENDING_DELAY_MS is 500', () => {
    expect(SENDING_DELAY_MS).toBe(500);
  });
});

describe('sketch 021 words, no departure (prohibition)', () => {
  it('has no 99+ cap anywhere in the answers', () => {
    const all = [bar({ waiting: 1234 }), bar({ lookAt: 1234, waiting: 1234 }), bar({ offline: true, waiting: 1234 })];
    expect(JSON.stringify(all)).not.toMatch(/99\+/);
  });
});

// Held behind a draft (quick 261218-t4l, sketch 021 decisions 19 to 22): a change from another device that a
// kept draft or an open pen holds back is its own line, in Up to date's place only.
describe('barLine, a change held behind a draft (261218-t4l)', () => {
  it('says 1 change not shown, in the ring, with no second phrase', () => {
    expect(bar({ held: 1 })).toEqual({ state: 'held', first: '1 change not shown', second: null });
  });

  it('gives the count in full', () => {
    expect(bar({ held: 3 }).first).toBe('3 changes not shown');
    expect(bar({ held: 1234 }).first).toBe('1234 changes not shown');
  });

  it('is beaten by every other line, so each answers what it answers without it', () => {
    const everyLater = { behind: true, signedOut: true, failed: true, lookAt: 3, offline: true, sending: true, waiting: 2 };
    const rows = [
      { ...everyLater, offline: false },
      { ...everyLater, signedOut: false },
      { ...everyLater, signedOut: false, behind: false, offline: false },
      { ...everyLater, signedOut: false, behind: false, failed: false },
      { ...none, offline: true, sending: true, waiting: 2 },
      { ...none, sending: true, waiting: 2 },
      { ...none, waiting: 2 },
      { ...none, failed: true },
    ];
    for (const input of rows) expect(barLine({ ...input, held: 3 }), JSON.stringify(input)).toEqual(barLine(input));
  });

  it('reads Up to date for held 0 and for held left out', () => {
    const up = { state: 'up-to-date', first: 'Up to date', second: null };
    expect(bar({ held: 0 })).toEqual(up);
    expect(bar({})).toEqual(up);
  });

  it('never reads Up to date with a held change, over every combination of the other inputs', () => {
    const bools = [false, true];
    for (const sending of bools) {
      for (const offline of bools) {
        for (const signedOut of bools) {
          for (const behind of bools) {
            for (const failed of bools) {
              for (const lookAt of [0, 2]) {
                for (const waiting of [0, 2]) {
                  const input = { behind, signedOut, failed, lookAt, offline, sending, waiting, held: 1 };
                  expect(barLine(input).first, JSON.stringify(input)).not.toBe('Up to date');
                  expect(barLine(input).state, JSON.stringify(input)).not.toBe('up-to-date');
                }
              }
            }
          }
        }
      }
    }
  });
});

describe('pageBlock, heldWords and spokenLine for a change held behind a draft (261218-t4l)', () => {
  const block = (over) => pageBlock({ signedOut: false, failed: false, lookAt: 0, offline: false, sending: false, waiting: 0, sendingCount: 0, lastSentAt: null, lastCheckedAt: null, now: 0, ...over });

  it('one held change: the ring, the one-line detail and Send now outline', () => {
    expect(block({ held: 1 })).toEqual({
      mark: 'waiting',
      lead: '1 change not shown',
      detail: 'Nothing is lost. It waits until you save or cancel your draft.',
      label: 'Send now',
      variant: 'outline',
      busy: false,
    });
  });

  it('four held changes: the count in full and the line for each', () => {
    const four = block({ held: 4 });
    expect(four.lead).toBe('4 changes not shown');
    expect(four.detail).toBe('Nothing is lost. Each waits until you save or cancel its draft.');
  });

  it('every other state keeps its block over a held change', () => {
    for (const over of [{ lookAt: 3 }, { waiting: 2 }, { offline: true }, { sending: true, sendingCount: 2 }, { failed: true }, { signedOut: true }]) {
      expect(block({ ...over, held: 3 }), JSON.stringify(over)).toEqual(block(over));
    }
  });

  it('heldWords names a version, a batch and a recipe as To look at names them, and says what happened and the link', () => {
    expect(heldWords({ tbl: 'versions', recipeName: 'Standard Base', versionLabel: 'v2', ordinal: 2, churnDate: null })).toEqual({
      what: 'Standard Base, version 2',
      happened: 'Changed on another device.',
      open: 'Go to draft',
    });
    expect(heldWords({ tbl: 'versions', recipeName: null, versionLabel: 'v2', ordinal: null, churnDate: null }).what).toBe('v2');
    expect(heldWords({ tbl: 'batches', recipeName: 'Pineapple', versionLabel: 'v1', ordinal: 1, churnDate: '2025-11-12' }).what).toBe('Batch 12 Nov, Pineapple');
    expect(heldWords({ tbl: 'recipes', recipeName: 'Olive Oil', versionLabel: null, ordinal: null, churnDate: null }).what).toBe('Olive Oil');
  });

  describe('spokenLine', () => {
    const up = bar({});
    const h1 = bar({ held: 1 });
    const h2 = bar({ held: 2 });
    const sending = bar({ sending: true });
    const w1 = bar({ waiting: 1 });
    const said = (previous, next, over = {}) => spokenLine(previous, next, { visibleWait: false, ...over });

    it('says a held line once when the words become it', () => {
      expect(said(up, h1)).toBe('1 change not shown.');
      expect(said(h1, h2)).toBe('2 changes not shown.');
      expect(said(h1, h1)).toBeNull();
      expect(said(h1, w1)).toBe('1 change waiting.');
    });

    it('says nothing for a first render, a reload or a reopening', () => {
      expect(said(null, h1)).toBeNull();
    });

    it('says nothing again after Sending when the line before it was the same', () => {
      expect(said(sending, h1, { beforeSending: h1 })).toBeNull();
      expect(said(sending, h1, { beforeSending: up })).toBe('1 change not shown.');
      expect(said(sending, h1, { beforeSending: null })).toBeNull();
    });

    it('never says Up to date when the hold ends', () => {
      expect(said(h1, up, { visibleWait: false })).toBeNull();
      expect(said(h1, up, { visibleWait: true })).toBeNull();
      expect(said(sending, up, { beforeSending: h1, visibleWait: true })).toBeNull();
    });
  });
});
