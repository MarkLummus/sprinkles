// Phase 17 (SYNC-03 to SYNC-08, CLASH-01 to CLASH-03, SIGN-04): the sync engine. One run pulls what other devices
// wrote, sends what waits on this device, applies the store's answers and pulls once more, under a lock so two tabs
// do not race, with a few quick tries on a failure. The engine keeps no timer between runs (D-13, roadmap decision 7);
// the provider's one timer (DeviceState.jsx), which serves the wait after a Save or a click and a series of tries
// after a run that did not go through or another window's Save, is the only timer between events.
//
// The engine shows nothing itself: it answers a snapshot (getState) that the Shell and the This device page word
// through domain/syncState.js. Every write to the device goes through the repository (the seam), every request
// through client.js (the one network module); this file names neither the database nor a request function. A
// module under app/src/central imports nothing from app/src/ui: the pens arrive as functions the provider passes.
//
// The module does nothing at import beyond declaring. createSync makes its read of the device, its store-change
// subscription and (by default) its channel when it is called, and dispose gives them back.
import { canonical, fingerprint } from '../domain/canonical.js';
import { sendOrder } from '../domain/merge.js';
import { SENDING_DELAY_MS } from '../domain/syncState.js';
import { getChanges, postChanges } from './client.js';

// The Web Lock every tab's engine asks for; plans 17-13 to 17-15 hold it in a real browser.
export const SYNC_LOCK_NAME = 'sprinkles-sync';
const CHANNEL_NAME = 'sprinkles-sync';

// At most three tries a request, at 0, about 1 s and about 4 s (research A8, D-13); each has 10 s (client.js).
const TRY_WAITS_MS = [1000, 3000];
// The lease outlasts three 10 s tries and their waits (X33).
const LEASE_MS = 60000;
const PULL_LIMIT = 25;
const MAX_CHANGES_PER_SEND = 10;
// The Worker takes at most 50 changes in one request.
const MAX_CHANGES_PER_REQUEST = 50;
const MAX_CHUNK_BYTES = 256 * 1024;
// A change whose own JSON text is over this is never sent: the request is capped at 1 MiB (R10).
const MAX_CHANGE_BYTES = 1000000;
const MAX_CLEARS_PER_SEND = 100;

const BUSY = Symbol('busy');
const encoder = new TextEncoder();
const byteLength = (text) => encoder.encode(text).length;
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const defaultLocks = () => globalThis.navigator?.locks ?? null;
const defaultChannel = () => (typeof globalThis.BroadcastChannel === 'function' ? new globalThis.BroadcastChannel(CHANNEL_NAME) : null);

// The stop a request makes when it gives up: the run ends with this kind, except that a send answered failed is
// passed over and the rest go on.
class RunStop {
  constructor(end) {
    this.end = end;
  }
}

// The SHA-256 hex of the canonical text of tbl, id, baseRev and body; where crypto.subtle is missing (an http LAN
// address) 'f:' and the domain fingerprint of the same text. A fingerprint collision would answer one change with
// another's stored result (flagged in the plan; T-17-28). madeFrom is left out on purpose (N22).
async function opKeyOf({ tbl, id, baseRev, body }) {
  const text = canonical({ tbl, id, baseRev, body });
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return `f:${fingerprint(text)}`;
  const digest = await subtle.digest('SHA-256', encoder.encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// A change as the repository records it sent and answered: the wire's own texts.
const sentOf = ({ wire }) => ({ tbl: wire.tbl, id: wire.id, opKey: wire.opKey, body: wire.body });

// One waiting change as the wire holds it: the texts of the body, a batch's base, and the madeFrom of a batch or a
// new version.
function toWire(change, opKey) {
  const wire = { opKey, tbl: change.tbl, id: change.id, baseRev: change.baseRev, body: JSON.stringify(change.body) };
  if (change.tbl === 'batches') wire.base = change.base ? JSON.stringify(change.base) : null;
  const made = change.madeFrom;
  if (made !== undefined) wire.madeFrom = made.body ? { versionId: made.versionId, body: JSON.stringify(made.body) } : null;
  return wire;
}

const bodyKey = (change) => `${change.tbl}:${change.id}:${canonical(change.body)}`;

// The changes cut into sends: in sendOrder, each at most 10 changes and about 256 KB, a new recipe in one send with its
// new versions, a version's batches free to follow in a later one since the store accepts a batch whose version it
// holds (K45). A unit is what stays together. One over 50 changes (the Worker's cap) or 256 KB is cut in its own order,
// so a parent goes before its next versions, and the recipe always goes with its first version: the store refuses a
// recipe that comes with none.
function cutSends(entries) {
  const byChange = new Map(entries.map((entry) => [entry.change, entry]));
  const ordered = sendOrder(entries.map((entry) => entry.change)).map((change) => byChange.get(change));
  const newRecipes = new Set(ordered.filter((entry) => entry.change.tbl === 'recipes' && entry.change.baseRev === 0).map((entry) => entry.change.id));
  const units = [];
  const unitOfRecipe = new Map();
  for (const entry of ordered) {
    const { change } = entry;
    if (change.tbl === 'versions' && change.baseRev === 0 && newRecipes.has(change.body?.recipeId)) {
      unitOfRecipe.get(change.body.recipeId).push(entry);
      continue;
    }
    const unit = [entry];
    units.push(unit);
    if (change.tbl === 'recipes' && change.baseRev === 0) unitOfRecipe.set(change.id, unit);
  }
  const sends = [];
  let current = { entries: [], bytes: 0 };
  const flush = () => {
    if (current.entries.length > 0) sends.push(current.entries);
    current = { entries: [], bytes: 0 };
  };
  for (const unit of units) {
    const bytes = unit.reduce((sum, entry) => sum + entry.bytes, 0);
    if (current.entries.length > 0 && (current.entries.length + unit.length > MAX_CHANGES_PER_SEND || current.bytes + bytes > MAX_CHUNK_BYTES)) flush();
    for (const [index, entry] of unit.entries()) {
      if (index > 1 && (current.entries.length >= MAX_CHANGES_PER_REQUEST || current.bytes + entry.bytes > MAX_CHUNK_BYTES)) flush();
      current.entries.push(entry);
      current.bytes += entry.bytes;
    }
  }
  flush();
  return sends;
}

const keyOf = ({ change }) => `${change.tbl}:${change.id}`;

// The smallest sends the store can take, in the order given: each change alone, but a new recipe with the version that
// follows it, since the store refuses a recipe that comes with none.
function partsOf(entries) {
  const parts = [];
  for (const [index, entry] of entries.entries()) {
    const before = entries[index - 1]?.change;
    const { tbl, body } = entry.change;
    if (tbl === 'versions' && before?.tbl === 'recipes' && before.baseRev === 0 && body.recipeId === before.id) parts.at(-1).push(entry);
    else parts.push([entry]);
  }
  return parts;
}

// The records a change the store does not hold is made from. It goes after them.
function madeFromKeys({ change: { tbl, baseRev, body } }) {
  if (baseRev > 0) return [];
  if (tbl === 'versions') return [`recipes:${body.recipeId}`, `versions:${body.parentVersionId}`];
  return tbl === 'batches' ? [`versions:${body.versionId}`] : [];
}

// The applied lists of a ran message as they are kept: only text ids, whatever the message carries.
const idsOf = (list) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []);

const INITIAL_APPLIED = Object.freeze({ revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] });

export function createSync({
  repository,
  client = { getChanges, postChanges },
  openPens = () => [],
  tabPens = () => [],
  now = () => Date.now(),
  sleep = defaultSleep,
  locks = defaultLocks(),
  channel = defaultChannel(),
} = {}) {
  let state = {
    running: false,
    sending: false,
    sendingCount: 0,
    waiting: 0,
    lookAt: 0,
    held: [],
    offline: false,
    signedOut: false,
    failed: false,
    behind: false,
    lastSentAt: null,
    lastCheckedAt: null,
    lastResult: null,
    applied: INITIAL_APPLIED,
  };
  const listeners = new Set();
  let disposed = false;
  // Three sequences, so a newer read of one part does not drop an older read of another: the counts (readSeq), the
  // held list (heldSeq) and the device row (deviceSeq) each have their own. A count is dropped only once a newer one
  // has landed (readLanded), so a Save's own count shows while a run's later one is still out; a held list or a device
  // row is dropped as soon as a newer read of it has begun. A run's end re-counts what waits and must
  // not throw away a re-read's answer about the device row, as it did once the provider's open run could end busy
  // before the first re-read landed (plan 17-13); a counts-only recount after a store change of this tab no longer
  // throws away a held read that is out (bug-sync-held-line-stale-after-save-during-read).
  let readSeq = 0;
  let readLanded = 0;
  let heldSeq = 0;
  let deviceSeq = 0;
  // One run at a time in this tab: a run asked for while one is in progress is the one in progress, and asks for one
  // more run after it (coalesced).
  let current = null;
  let again = false;
  // The changes the runs of the chain in progress have sent, so a run joined while one is out answers for both
  // (bug-sync-send-now-says-nothing-to-send).
  let chainSent = 0;
  // The maker's writes heard in this tab (a Save, a Clear, an import), and how many of them the run in progress has
  // taken in: those made before it started or before it last read what waits (bug-save-as-check-ends-waits).
  let saves = 0;
  let savesTaken = 0;

  const same = (a, b) => (a !== null && b !== null && typeof a === 'object' && typeof b === 'object' ? canonical(a) === canonical(b) : Object.is(a, b));

  // One new snapshot object when any field changes, the same object otherwise (K44).
  function setState(patch) {
    if (disposed) return;
    let next = null;
    for (const key of Object.keys(patch)) {
      if (!same(state[key], patch[key])) {
        next ??= { ...state };
        next[key] = patch[key];
      }
    }
    if (next === null) return;
    state = next;
    for (const listener of [...listeners]) listener();
  }

  // ---- reading the device -------------------------------------------------------------------------------------

  // The repository's counts and the list of what a draft or a pen holds back (quick 261218-t4l), the list read under
  // every tab's pens as a pull's hold is. A read is dropped part by part, by the rules above, so an old answer never
  // lands over a newer one. A store change of this tab (recountOnChange) re-counts with no
  // held read and leaves the held list, and any held read that is out, as they stand: a save never makes or ends a
  // hold, a pull or a pen's close does, and each of those reads it.
  async function readCounts({ withHeld = true } = {}) {
    const mine = (readSeq += 1);
    const mineHeld = withHeld ? (heldSeq += 1) : null;
    const [waiting, entries, held] = await Promise.all([
      repository.waitingCount(),
      repository.lookAtEntries(),
      withHeld ? guarded((pens) => repository.heldBehindDrafts({ openPens: pens })) : null,
    ]);
    const answer = {};
    if (mine > readLanded) {
      readLanded = mine;
      answer.waiting = waiting;
      answer.lookAt = entries.length;
    }
    if (withHeld && mineHeld === heldSeq) answer.held = held;
    return Object.keys(answer).length > 0 ? answer : null;
  }

  // The one re-read of the counts and the device row, in one snapshot change and one notify (F5): used at
  // createSync and when another tab's run is taken in (plan 17-13, F3). Only the provider's opening read ({ opening:
  // true }) also takes the sign-in state the last run found, so a reload while signed out shows Sign in again from the
  // first known state; a re-read on another tab's ran message leaves signedOut alone
  // (bug-p17-second-tab-keeps-old-offline-or-signin stays parked).
  async function reread({ opening = false } = {}) {
    const mine = (readSeq += 1);
    const mineHeld = (heldSeq += 1);
    const mineDevice = (deviceSeq += 1);
    try {
      const [waiting, entries, held, device] = await Promise.all([
        repository.waitingCount(),
        repository.lookAtEntries(),
        guarded((pens) => repository.heldBehindDrafts({ openPens: pens })),
        repository.deviceSyncState(),
      ]);
      const patch = {};
      if (mine > readLanded) {
        readLanded = mine;
        patch.waiting = waiting;
        patch.lookAt = entries.length;
      }
      if (mineHeld === heldSeq) patch.held = held;
      if (mineDevice === deviceSeq) {
        patch.lastSentAt = device?.lastSentAt ?? null;
        patch.lastCheckedAt = device?.lastCheckedAt ?? null;
        patch.failed = device?.failed === true;
        if (opening) patch.signedOut = device?.signedOut === true;
      }
      setState(patch);
    } catch {
      // The device could not be read now; the snapshot stays as it was and the next read tries again.
    }
  }

  async function recountOnChange() {
    try {
      const counts = await readCounts({ withHeld: false });
      if (counts) setState(counts);
    } catch {
      // As reread: the next store change or run end reads again.
    }
  }

  const stopStoreChange = repository.subscribeStoreChange((event) => {
    if (event?.saved === true) saves += 1;
    recountOnChange();
  });
  reread();

  // ---- the pens (A25) -------------------------------------------------------------------------------------------

  // Just before each repository call that takes a guard: every tab's pens now, and a function that joins them with
  // this tab's pens as they stand at the moment the repository calls it, at each record's decision (plan 17-19).
  async function guarded(call) {
    const others = [...((await openPens()) ?? [])];
    return call(() => new Set([...others, ...(tabPens() ?? [])]));
  }

  // ---- the lock ---------------------------------------------------------------------------------------------------

  function makeOwner() {
    return globalThis.crypto?.randomUUID?.() ?? `${now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function withLease(work) {
    const owner = makeOwner();
    let took;
    try {
      took = await repository.takeSyncLease(owner, now(), LEASE_MS);
    } catch {
      return work(); // Neither a lock nor a lease can be had: the run goes ahead (A9). The store's op log and CAS keep it safe.
    }
    if (!took) return BUSY;
    try {
      return await work();
    } finally {
      try {
        await repository.releaseSyncLease(owner);
      } catch {
        // The lease expires by itself.
      }
    }
  }

  async function withLock(work) {
    if (locks && typeof locks.request === 'function') {
      let entered = false;
      try {
        return await locks.request(SYNC_LOCK_NAME, { ifAvailable: true }, async (lock) => {
          entered = true;
          return lock === null ? BUSY : work();
        });
      } catch (error) {
        if (entered) throw error;
        // The lock query itself failed: use the lease.
      }
    }
    return withLease(work);
  }

  // ---- one run ----------------------------------------------------------------------------------------------------

  async function recipeOf(change) {
    if (change.tbl === 'recipes') return change.id;
    if (change.tbl === 'versions') return change.body?.recipeId ?? null;
    const version = await repository.getVersion(change.body?.versionId);
    return version?.recipeId ?? null;
  }

  async function execute() {
    const acc = { wrote: false, touched: false, recipeIds: new Set(), keptRecipeIds: new Set(), heldRecipeIds: new Set() };
    const sentKeys = new Set();
    const sentClears = new Set();
    const progress = { sentCount: 0, sentChanges: 0 };
    let displayTimer = null;
    let displayStarted = false;

    const addRefs = (set, refs) => {
      for (const ref of refs ?? []) if (ref?.recipeId) set.add(ref.recipeId);
    };
    const take = (result) => {
      if (!result) return;
      if (result.applied?.length > 0) acc.wrote = true;
      if (result.held?.length > 0) acc.wrote = true;
      if (result.setAside?.length > 0) acc.touched = true; // a pull that set a record aside moves To look at
      addRefs(acc.recipeIds, result.applied);
      addRefs(acc.heldRecipeIds, result.held);
      for (const kept of result.kept ?? []) {
        acc.wrote = true;
        if (kept.clearedAt) continue; // arrives already cleared: it only leaves To look at (K66)
        if (kept.why === 'clash') {
          if (kept.recipeId) acc.keptRecipeIds.add(kept.recipeId);
        } else if (kept.recipeId) {
          acc.recipeIds.add(kept.recipeId);
        }
      }
    };

    // The display timer is set at the run's first request and the run clears it at its end (K43, K91).
    async function beginDisplay() {
      if (displayStarted) return;
      displayStarted = true;
      displayTimer = setTimeout(() => {
        displayTimer = null;
        setState({ sending: true });
      }, SENDING_DELAY_MS);
      try {
        setState({ sendingCount: await repository.waitingCount() });
      } catch {
        // The count is for the words only.
      }
    }

    // A request, tried up to three times: offline and failed are tried again, the rest end the run at once. `once`
    // gives a failed answer no second try, so looking for the change at fault adds no waiting.
    async function tried(call, { once = false } = {}) {
      await beginDisplay();
      let last;
      for (let attempt = 0; attempt <= TRY_WAITS_MS.length; attempt += 1) {
        if (attempt > 0) await sleep(TRY_WAITS_MS[attempt - 1]);
        const answer = await call();
        if (answer.ok) return answer;
        last = answer;
        if (answer.kind !== 'offline' && (answer.kind !== 'failed' || once)) break;
      }
      throw new RunStop(last.kind);
    }

    async function pullAll({ after, only, moveCursor }) {
      let cursor = after;
      for (;;) {
        const answer = await tried(() => client.getChanges({ after: cursor, limit: PULL_LIMIT, ...(only ? { only } : {}) }));
        const page = answer.data;
        take(await guarded((pens) => repository.applyPulled(page, { openPens: pens, moveCursor })));
        if (!page.next) return;
        if (!(page.cursor > cursor)) throw new RunStop('failed'); // a page that does not move on would loop for ever
        cursor = page.cursor;
      }
    }

    async function sendOne(sendEntries, clears, options) {
      const sent = sendEntries.map(sentOf);
      if (sent.length > 0) await repository.markSent(sent);
      const answer = await tried(() => client.postChanges({ changes: sendEntries.map(({ wire }) => wire), clears }), options);
      const { results, clears: cleared } = answer.data;
      if (sent.length > 0) take(await guarded((pens) => repository.applySent(sent, results, { openPens: pens })));
      let storeWrote = cleared.some((entry) => entry.cleared);
      for (const [index, result] of results.entries()) {
        if (result.outcome !== 'refused') progress.sentCount += 1;
        if (result.outcome !== 'refused' && result.outcome !== 'same') storeWrote = true;
        if (result.outcome === 'clash' && result.keptIds?.length > 0) {
          const recipeId = await recipeOf(sendEntries[index].change);
          if (recipeId) acc.keptRecipeIds.add(recipeId);
          acc.wrote = true;
        }
      }
      progress.sentChanges += results.length;
      return storeWrote;
    }

    // A refusal made here, for changes the store gave no answer of its own: each is listed under To look at.
    async function refuseHere(entries, reason) {
      const sent = entries.map(sentOf);
      const refused = sent.map(({ opKey }) => ({ opKey, outcome: 'refused', reason }));
      take(await guarded((pens) => repository.applySent(sent, refused, { openPens: pens })));
      progress.sentChanges += entries.length;
    }

    // The store still answers: a repeat of a send it took is answered from its log and writes nothing.
    async function stillTakes(send) {
      try {
        await tried(() => client.postChanges({ changes: send.map(({ wire }) => wire), clears: [] }), { once: true });
        return true;
      } catch (error) {
        if (!(error instanceof RunStop) || error.end !== 'failed') throw error;
        return false;
      }
    }

    // Every change, in passes. A send the store fails does not end the run: the rest go on, and what is left goes again
    // in its smallest parts until a pass gets nothing more through. What is made from a change still here waits for it.
    // `outage` says something failed that nothing shows to be the change's own fault.
    async function sendAll(entries) {
      // A recipe the store holds is in the way of nothing.
      const unsent = new Set(entries.filter(({ change }) => change.tbl !== 'recipes' || change.baseRev === 0).map(keyOf));
      const isListed = (part) => part.some(({ change }) => change.failed);
      // One listed by an earlier run goes first and alone, so it takes no other change with it.
      const listed = partsOf(cutSends(entries).flat()).filter(isListed);
      const apart = new Set(listed.flat());
      let sends = [...listed, ...cutSends(entries.filter((entry) => !apart.has(entry)))];
      let storeWrote = false;
      let failures = 0; // of changes no earlier run listed
      let anyFailed = false;
      let lastTaken = null; // the last send the store took after a failure
      for (;;) {
        const left = [];
        const failed = [];
        let taken = false;
        for (const send of sends) {
          const going = [];
          for (const part of partsOf(send)) {
            const here = new Set([...going, ...part].map(keyOf));
            const waits = part.some((entry) => madeFromKeys(entry).some((key) => unsent.has(key) && !here.has(key)));
            (waits ? left : going).push(...part);
          }
          if (going.length === 0) continue;
          try {
            if (await sendOne(going, [], { once: failures > 0 || isListed(going) })) storeWrote = true;
            for (const entry of going) unsent.delete(keyOf(entry));
            taken = true;
            if (anyFailed) lastTaken = going;
          } catch (error) {
            if (!(error instanceof RunStop) || error.end !== 'failed') throw error;
            // At once, listed or not: the next run then offers the record as it stands.
            await repository.markSent(going.map(sentOf), { failed: true });
            anyFailed = true;
            left.push(...going);
            failed.push(going);
            if (isListed(going)) continue;
            failures += 1;
            // The store takes nothing at all: one whole send and each of its changes is enough to know.
            if (!lastTaken && failures > MAX_CHANGES_PER_SEND) return { storeWrote, outage: true };
          }
        }
        const parts = partsOf(left);
        if (!taken && parts.length === sends.length) {
          const known = failed.every(isListed) || (lastTaken !== null && (await stillTakes(lastTaken)));
          // Of a new recipe and its version, the recipe is named.
          if (known) await refuseHere(failed.map(([first]) => first), 'failed');
          return { storeWrote, outage: !known };
        }
        sends = parts;
      }
    }

    let end = 'ok';
    try {
      const device = await repository.deviceSyncState();
      // Once per device, the kept copies older than the cursor: an only=kept page's cursor is a kept row's seq and may
      // lie past records this device has not pulled, so the cursor is left as it is and the ordinary pull still asks
      // after it (K14, plan 17-06's one rule).
      if (!device?.keptPulled) {
        await pullAll({ after: 0, only: 'kept', moveCursor: false });
        await repository.recordSyncOutcome({ keptPulled: true });
      }
      await pullAll({ after: (await repository.deviceSyncState())?.cursor ?? 0, moveCursor: true });
      take(await guarded((pens) => repository.retrySetAside({ openPens: pens })));

      // What waits, as the repository lists it: an unanswered send as it was sent, a failed one as the record now is.
      savesTaken = saves;
      const waitingNow = await repository.waitingChanges();
      const entries = [];
      const tooBig = [];
      for (const change of waitingNow) {
        const wire = toWire(change, await opKeyOf(change));
        const bytes = byteLength(JSON.stringify(wire));
        sentKeys.add(bodyKey(change));
        (bytes > MAX_CHANGE_BYTES ? tooBig : entries).push({ change, wire, bytes });
      }
      if (tooBig.length > 0) await refuseHere(tooBig, 'toolarge');
      const clears = await repository.pendingClears();
      for (const keptId of clears) sentClears.add(keptId);
      if (entries.length > 0) setState({ sendingCount: entries.length });
      let { storeWrote, outage } = await sendAll(entries);
      // The clears go after the changes, so one that fails holds no change back.
      try {
        const pendingClears = [...clears];
        while (pendingClears.length > 0) {
          if (await sendOne([], pendingClears.splice(0, MAX_CLEARS_PER_SEND))) storeWrote = true;
        }
      } catch (error) {
        if (!(error instanceof RunStop) || error.end !== 'failed') throw error;
        outage = true;
      }

      // Kept copies and restores arrive in the same run.
      if (storeWrote) await pullAll({ after: (await repository.deviceSyncState())?.cursor ?? 0, moveCursor: true });
      take(await guarded((pens) => repository.applyHeld({ openPens: pens })));
      if (outage) end = 'failed';
    } catch (error) {
      end = error instanceof RunStop ? error.end : 'failed';
    } finally {
      if (displayTimer !== null) clearTimeout(displayTimer);
    }
    return { end, acc, sentKeys, sentClears, progress };
  }

  // What the run's end leaves on the device row and in the snapshot.
  async function settle({ end, acc, sentKeys, sentClears, progress }) {
    let row = null;
    try {
      if (end === 'ok') {
        row = await repository.recordSyncOutcome({
          lastCheckedAt: now(),
          ...(progress.sentCount > 0 ? { lastSentAt: now() } : {}),
          failed: false,
          signedOut: false,
        });
      } else if ((end === 'failed' || end === 'updating') && state.failed !== true) {
        row = await repository.recordSyncOutcome({ failed: true });
      } else if (end === 'signedOut') {
        row = await repository.recordSyncOutcome({ signedOut: true });
      }
    } catch {
      row = null;
    }
    const failedChanged = row !== null && (row.failed === true) !== state.failed;

    // A Save or a Clear that this run did not take in asks for one more run, whatever way the run ends
    // (bug-sync-clear-during-sync-waits, bug-save-as-check-ends-waits). On an ok end what waits decides it, which also
    // finds the newer body behind an unanswered send, that no save announces. A save can land during any read here, so
    // they are made again until none did. From the last comparison to setState with `running: again` below there is no
    // await, and there must be none: a save heard after it finds `running` false and starts the debounce itself.
    // Only a maker's write repeats the pass, so a run's own writes cannot.
    let newWork;
    let counts;
    let seen;
    do {
      seen = saves;
      newWork = seen !== savesTaken;
      if (end === 'ok') {
        try {
          newWork =
            (await repository.waitingChanges()).some((change) => !sentKeys.has(bodyKey(change))) ||
            (await repository.pendingClears()).some((keptId) => !sentClears.has(keptId));
        } catch {
          // The comparison above stands.
        }
      }
      try {
        counts = await readCounts();
      } catch {
        counts = null;
      }
    } while (seen !== saves);

    chainSent += progress.sentCount;
    let lastResult = null;
    if (chainSent > 0) lastResult = { kind: 'sent', count: chainSent };
    else if (end === 'ok') {
      if (progress.sentChanges === 0) lastResult = { kind: 'nothing', at: now() };
    } else if (end === 'offline') {
      lastResult = { kind: 'offline' };
    }

    const patch = {
      sending: false,
      sendingCount: 0,
      running: again,
      lastResult,
      ...(counts ?? {}),
    };
    if (end !== 'busy') {
      patch.offline = end === 'offline';
      patch.signedOut = end === 'signedOut';
    }
    if (end === 'tooOld') patch.behind = true;
    if (row !== null) {
      deviceSeq += 1; // a re-read of the device row begun before this write is older than it
      patch.failed = row.failed === true;
      patch.lastSentAt = row.lastSentAt ?? null;
      patch.lastCheckedAt = row.lastCheckedAt ?? null;
    }
    if (acc.wrote) {
      patch.applied = {
        revision: state.applied.revision + 1,
        recipeIds: [...acc.recipeIds],
        keptRecipeIds: [...acc.keptRecipeIds],
        heldRecipeIds: [...acc.heldRecipeIds],
      };
    }
    setState(patch);
    // Another tab of this device reads the same database and does not hear this tab's store changes, so every run that
    // wrote anything says so: an answer to a send (a send-only run too), a pull, a hold, a kept row, a record set aside,
    // or a changed failed state (E27, F3). A run that wrote here, or sent any change, carries the three lists, ids only,
    // and they are empty when it wrote nothing on this device: the Save it sent was written in this tab, the other tab's
    // store-change signal never heard it, so the other tab reads its lists again, with no notice and no request
    // (bug-sync-save-missing-from-other-tab). A run that only set a record aside or changed the failed state carries
    // none, and the other tab only re-reads.
    if (acc.wrote || acc.touched || progress.sentChanges > 0 || failedChanged) {
      channel?.postMessage(
        acc.wrote || progress.sentChanges > 0
          ? { type: 'ran', applied: { recipeIds: [...acc.recipeIds], keptRecipeIds: [...acc.keptRecipeIds], heldRecipeIds: [...acc.heldRecipeIds] } }
          : { type: 'ran' },
      );
    }
    return { end, newWork };
  }

  async function runOnce() {
    if (state.behind) {
      // A device that is behind makes no request (N39).
      return settle({ end: 'tooOld', acc: { wrote: false, recipeIds: new Set(), keptRecipeIds: new Set(), heldRecipeIds: new Set() }, sentKeys: new Set(), sentClears: new Set(), progress: { sentCount: 0, sentChanges: 0 } });
    }
    const outcome = await withLock(execute);
    if (outcome === BUSY) {
      return settle({ end: 'busy', acc: { wrote: false, recipeIds: new Set(), keptRecipeIds: new Set(), heldRecipeIds: new Set() }, sentKeys: new Set(), sentClears: new Set(), progress: { sentCount: 0, sentChanges: 0 } });
    }
    return settle(outcome);
  }

  function run() {
    if (disposed) return Promise.resolve({ end: 'busy', newWork: false });
    if (current) {
      again = true;
      return current;
    }
    chainSent = 0;
    savesTaken = saves;
    current = (async () => {
      try {
        let result;
        do {
          again = false;
          result = await runOnce();
        } while (again);
        return result;
      } finally {
        current = null;
        again = false;
        setState({ running: false });
      }
    })();
    // After the assignment, so a subscriber that asks for a run on this notification meets this one.
    setState({ running: true });
    return current;
  }

  // Another tab's run, taken in (plan 17-13): the one re-read of the counts and the device row (so the bar, This device
  // and a failed state that changed follow it), then applied raised with the lists the message carries, and no request.
  async function takeRan(message) {
    if (disposed || message?.type !== 'ran') return;
    await reread();
    if (disposed) return;
    const lists = message.applied;
    if (lists !== null && typeof lists === 'object') {
      setState({
        applied: {
          revision: state.applied.revision + 1,
          recipeIds: idsOf(lists.recipeIds),
          keptRecipeIds: idsOf(lists.keptRecipeIds),
          heldRecipeIds: idsOf(lists.heldRecipeIds),
        },
      });
    }
  }

  if (channel) channel.onmessage = (event) => void takeRan(event?.data).catch(() => {});

  // A pen's close lets its held change in, re-reads what is held (a hold can end with nothing landing, which raises no
  // store change) and tells the other tabs, which re-read on the ran message (K48, quick 261218-t4l). The provider
  // calls the engine and never the repository for a pen's close, so the revision rises.
  async function applyHeld() {
    const before = state.held;
    const result = await guarded((pens) => repository.applyHeld({ openPens: pens }));
    const recipeIds = new Set();
    for (const ref of result?.applied ?? []) if (ref?.recipeId) recipeIds.add(ref.recipeId);
    const landed = (result?.applied?.length ?? 0) > 0;
    let counts = null;
    try {
      counts = await readCounts();
    } catch {
      // The counts could not be read now; the snapshot keeps them and the next read tries again.
    }
    const patch = counts ?? {};
    if (landed) patch.applied = { revision: state.applied.revision + 1, recipeIds: [...recipeIds], keptRecipeIds: [], heldRecipeIds: [] };
    setState(patch);
    if (landed) channel?.postMessage({ type: 'ran', applied: { recipeIds: [...recipeIds], keptRecipeIds: [], heldRecipeIds: [] } });
    else if (counts === null || !same(before, state.held)) channel?.postMessage({ type: 'ran' });
    return result;
  }

  function dispose() {
    disposed = true;
    listeners.clear();
    if (channel) channel.onmessage = null;
    stopStoreChange?.();
    channel?.close?.();
  }

  return {
    run,
    applyHeld,
    // The snapshot useSyncExternalStore reads: the same object until something in it changes.
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // The one re-read of the counts and the device row (taken when another tab's ran message arrives, plan 17-13). With
    // { opening: true }, the provider's opening read, it also takes the stored sign-in state.
    reread,
    dispose,
  };
}
