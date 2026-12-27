// Phase 17 (SYNC-06, K50, A25): the pens this device has open. A pen (a version's editing form, a batch's amend
// form, the Rename form) registers the key of the record it edits while it is open (`versions:<id>`, `batches:<id>`,
// `recipes:<id>`, see penKey), so a change pulled from another device for that record waits until the pen closes
// instead of landing under it. The registry never reads a key; it only keeps them.
//
// Two answers: openPenVersionIds() is this tab's set, read at the moment it is called (the repository calls it at
// each record's decision, so a pen opened an instant before a write is held); devicePenVersionIds() also asks the
// Web Locks of every tab of the device, so a pen open in another tab holds its record here too. The module
// imports only the editing place's wait, so the pens reach the engine through the provider, never through the central code.
import { SILENT_MS, wait } from './editingPlace.js';

const LOCK_PREFIX = 'sprinkles-pen:';
// Held for its life by every window that keeps Rename behind the editing place (17.1), so that an older one shows.
const NEW_WINDOW = 'sprinkles-new-window';
// A tab's life lock (261220-pyf): held for as long as the tab lives, so another tab can learn that it has gone.
const TAB_PREFIX = 'sprinkles-tab:';

// The key of a record, in the form of the repository's syncMeta key (metaKey in store/repository.js), which its guard reads.
export function penKey(tbl, id) {
  return `${tbl}:${id}`;
}

// key -> { count, release }: how many pens hold the key in this tab, and the call that lets go of its lock.
const open = new Map();
const listeners = new Set();

function tellListeners() {
  for (const listener of [...listeners]) listener();
}

const locksNow = () => globalThis.navigator?.locks ?? null;

// The locks this tab asked for and has not yet seen settle: { released, settled }. `settled` is the promise of the
// request's own end. A lock this tab has let go of stays in the lock list until its request settles, so the list is
// asked for only after every let-go request here has settled (devicePenVersionIds).
const myLocks = new Set();

// Asks for the shared lock `name` and holds it until `release` is called. A refused request is no pen the other tabs
// can see; this tab's set still holds the key, and the kept draft guards it from its first keystroke written.
function holdLock(name) {
  const locks = locksNow();
  if (!locks || typeof locks.request !== 'function') return () => {};
  const mine = { name, granted: false, released: false, settled: Promise.resolve() };
  let letGo = () => {};
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  const forget = () => {
    myLocks.delete(mine);
  };
  const ask = () => {
    mine.granted = false;
    try {
      mine.settled = Promise.resolve(
        locks.request(name, { mode: 'shared' }, () => {
          mine.granted = true;
          return held;
        }),
      ).then(forget, () => {
        forget();
        // Taken from an open pen: WebKit does it to a page in its back/forward cache, and tells it when it is back.
        if (mine.granted && !mine.released) ask();
      });
      myLocks.add(mine);
    } catch {
      // The request was refused at once: this tab holds no lock to wait for.
    }
  };
  ask();
  return () => {
    mine.released = true;
    letGo();
  };
}

// Registers an open pen for a record key and returns its own unregister. The key is in this tab's set before the
// function returns and before the lock is asked for (A25).
export function registerOpenPen(key) {
  let entry = open.get(key);
  if (entry) {
    entry.count += 1;
  } else {
    entry = { count: 1, release: () => {} };
    open.set(key, entry);
  }
  tellListeners();
  if (entry.count === 1) entry.release = holdLock(LOCK_PREFIX + key);
  let done = false;
  return function unregisterOpenPen() {
    if (done) return;
    done = true;
    entry.count -= 1;
    if (entry.count > 0) return;
    if (open.get(key) === entry) open.delete(key);
    entry.release();
    tellListeners();
  };
}

// The record keys of the pens open in this tab now.
export function openPenVersionIds() {
  return new Set(open.keys());
}

// The record keys of the pens open in any tab of this device: this tab's set joined with every held sprinkles-pen
// lock. With no Web Locks it is this tab's set (K50).
export async function devicePenVersionIds() {
  const ids = openPenVersionIds();
  const locks = locksNow();
  if (!locks || typeof locks.query !== 'function') return ids;
  try {
    // A lock this tab has let go of still shows in the list until its request settles; wait for that, so a pen this
    // tab has just closed is no pen. Every listed pen lock then counts, this tab's own and every other tab's.
    await Promise.all([...myLocks].filter((mine) => mine.released).map((mine) => mine.settled));
    const snapshot = await locks.query();
    for (const lock of snapshot?.held ?? []) {
      if (typeof lock?.name === 'string' && lock.name.startsWith(LOCK_PREFIX)) ids.add(lock.name.slice(LOCK_PREFIX.length));
    }
  } catch {
    // The lock list could not be read; this tab's set stands.
  }
  return ids;
}

export const markNewWindow = () => holdLock(NEW_WINDOW);

// Whether a window on a build from before 17.1 has the record open (D-19). One on this build that lost the place keeps
// its Rename and its pen lock, and is no such window. A list that fails or does not come says no; so does a window whose
// own mark was not granted, since it would take its own Rename for an older window's.
export async function olderWindowHas(key) {
  if (![...myLocks].some((mine) => mine.name === NEW_WINDOW && mine.granted)) return false;
  try {
    const { held } = await Promise.race([locksNow().query(), wait(SILENT_MS, { held: [] })]);
    const known = held.filter((lock) => lock.name === NEW_WINDOW).map((lock) => lock.clientId);
    return held.some((lock) => lock.name === LOCK_PREFIX + key && !known.includes(lock.clientId));
  } catch {
    return false;
  }
}

// Whether another window has a pen open on the record. It asks from inside a lock under a name of its own, which the
// list then shows with this window's client id; a pen lock under another id is another window's. Nothing is counted,
// so this window's own pen never matters. No Web Locks, a list that fails, or no answer in a second: yes, which keeps
// the other device's change held, makes a copy and loses nothing. A hung window counts; a crashed one does not.
export async function otherWindowHas(key) {
  try {
    const name = `sprinkles-who:${Math.random().toString(36).slice(2)}`;
    const asked = locksNow().request(name, async () => {
      const { held } = await locksNow().query();
      const me = held.find((lock) => lock.name === name).clientId;
      return held.some((lock) => lock.name === LOCK_PREFIX + key && lock.clientId !== me);
    });
    return await Promise.race([asked, wait(SILENT_MS, true)]);
  } catch {
    return true;
  }
}

// The one pen of a version (261223-rsk): an exclusive lock on the version's one draft, asked for before the kept draft is
// read and held until the pen has closed and its last write or delete has landed. The pens' own locks above are shared
// and only tell the sync engine what to hold back; this one is what keeps two tabs from opening one draft.
const DRAFT_PREFIX = 'sprinkles-draft:';
// versionId -> the end of this tab's newest claim on it.
const claims = new Map();

// Resolves to the call that lets go of the claim, or to null when another tab has it. A claim this tab is letting go of
// is waited for, so no tab is refused because of itself. With no Web Locks nobody is asked and the answer is a claim; so
// it is when the browser has not answered in a second (17.1), or the maker could open nothing.
export async function claimDraft(versionId) {
  const locks = locksNow();
  if (!locks || typeof locks.request !== 'function') return () => {};
  let letGo = () => {};
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  let ended;
  const granted = await new Promise((answer) => {
    const asked = Promise.resolve(claims.get(versionId))
      .then(() => {
        wait(SILENT_MS).then(() => answer(true));
        return locks.request(DRAFT_PREFIX + versionId, { ifAvailable: true }, (lock) => {
          answer(lock !== null);
          return lock === null ? undefined : held;
        });
      })
      // A request the browser would not take says nothing about another tab.
      .catch(() => answer(true));
    ended = Promise.race([asked, held.then(() => wait(SILENT_MS))]);
    claims.set(versionId, ended);
  });
  if (!granted) return null;
  // Answers once the lock has ended, so that another window can be let in after it (17.1).
  return () => {
    letGo();
    return ended;
  };
}

// This tab's name for its life lock, made on the first call: a random string from Math.random and the clock, because
// crypto.randomUUID is missing outside a secure context (the LAN preview). One tab has one name.
let tabName = null;

// Holds this tab's life lock, exclusive, until the returned call. A pen's lock says a record is held; this one says the
// tab is there. With no Web Locks it does nothing.
export function holdTabLock() {
  const locks = locksNow();
  if (!locks || typeof locks.request !== 'function') return () => {};
  tabName ??= `${TAB_PREFIX}${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  let letGo = () => {};
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  try {
    Promise.resolve(locks.request(tabName, { mode: 'exclusive' }, () => held)).catch(() => {});
  } catch {
    // The request was refused at once: this tab leaves no sign for the others.
  }
  return () => letGo();
}

// Resolves true when another tab of this device has gone (one of the life locks held now is let go), and false at
// once with no Web Locks, with no other tab's lock held, or when `signal` is aborted; false too if every request ends
// without a grant. It waits only on life locks, so no pen lock and no other work ever queues behind it, and an abort
// leaves no request pending.
export async function whenAnotherTabCloses({ signal } = {}) {
  const locks = locksNow();
  if (!locks || typeof locks.request !== 'function' || typeof locks.query !== 'function' || signal?.aborted) return false;
  let names;
  try {
    const snapshot = await locks.query();
    names = (snapshot?.held ?? []).map((lock) => lock?.name).filter((name) => typeof name === 'string' && name.startsWith(TAB_PREFIX) && name !== tabName);
  } catch {
    return false;
  }
  if (names.length === 0 || signal?.aborted) return false;
  const inner = new AbortController();
  const stop = () => inner.abort();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    return await new Promise((resolve) => {
      let ended = 0;
      const end = () => {
        ended += 1;
        if (ended === names.length) resolve(false);
      };
      for (const name of names) {
        try {
          Promise.resolve(locks.request(name, { mode: 'exclusive', signal: inner.signal }, () => true)).then((granted) => {
            if (granted === true) {
              resolve(true);
              inner.abort();
            } else end();
          }, end);
        } catch {
          end();
        }
      }
    });
  } finally {
    signal?.removeEventListener('abort', stop);
    inner.abort();
  }
}

// Calls the listener after each change to this tab's set; returns the unsubscribe.
export function subscribeOpenPens(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
