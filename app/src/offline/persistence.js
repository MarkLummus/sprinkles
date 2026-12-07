// Phase 15 (OFFL-03, D-09, D-10): the app asks the browser, silently, to keep its storage on every open
// until the browser has agreed, and after that only reads the answer. Framework-free, with no import:
// main.jsx calls askToKeepStorage() once per open and does not wait on it; the policy page reads the
// answer through subscribeKeptAnswer and keptAnswerSnapshot, and decides which words to show with
// storageLineState. Nothing here shows a dialog of Sprinkles' own or waits a page on the browser, and
// persist() is not a network request.
//
// The answer is one of: 'awaiting' (nothing known yet; the policy page leaves the block out), 'granted'
// (persisted() is true), 'not-granted' (the browser answered and has not agreed), 'no-answer'
// (navigator.storage or persisted() is missing, or a call failed).
//
// The four states of sketch 020's README table, in the order storageLineState chooses them:
//   awaiting          -> null: nothing shown
//   no-answer         -> 'no-answer', even in a Safari tab (a line must not claim what the browser did not say)
//   a Safari tab      -> 'safari', whatever persisted() says (D-01, D-04: the spike did not observe a
//                        granted request lifting Safari's seven days, so no device's answer widens to
//                        every Safari tab)
//   granted           -> 'yes'
//   otherwise         -> 'not-promised'

let answer = 'awaiting';
const listeners = new Set();

function settle(next) {
  if (answer !== next) {
    answer = next;
    for (const listener of [...listeners]) listener();
  }
  return answer;
}

export function subscribeKeptAnswer(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function keptAnswerSnapshot() {
  return answer;
}

// For tests: forget the answer, as on a fresh open.
export function resetKeptAnswer() {
  settle('awaiting');
}

// Reading navigator.storage is itself guarded: a browser that throws on it answers 'no-answer'.
function browserStorage() {
  try {
    return globalThis.navigator?.storage;
  } catch {
    return undefined;
  }
}

// Reads persisted() first. True: granted, no ask. False: ask with persist() when the browser has it, then
// read persisted() again. A browser with persisted() but no persist() has still answered, so that answer
// is kept ('not-granted'), never thrown away. Never throws; the caller does not wait on it.
export async function askToKeepStorage(storage = browserStorage()) {
  try {
    if (!storage || typeof storage.persisted !== 'function') return settle('no-answer');
    if (await storage.persisted()) return settle('granted');
    if (typeof storage.persist !== 'function') return settle('not-granted');
    await storage.persist();
    return settle((await storage.persisted()) ? 'granted' : 'not-granted');
  } catch {
    return settle('no-answer');
  }
}

export function storageLineState(keptAnswer, safariTab) {
  if (keptAnswer === 'awaiting') return null;
  if (keptAnswer === 'no-answer') return 'no-answer';
  if (safariTab) return 'safari';
  return keptAnswer === 'granted' ? 'yes' : 'not-promised';
}
