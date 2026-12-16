// The sync state's words and their order (Phase 17, SYNC-05): what the Bar status item says, what the
// This device page's State block, Result line and To look at entries say. It is pure: no store, no DOM, no
// framework, so the Shell (plan 17-10) and the page (plan 17-11) only render what these functions answer, and
// the table under Node proves every word. The words are sketch 021's boards', character for character
// (five-states.html, this-device-page.html, approved by Mark 2026-12-13; D-05, D-16).
//
// This task writes the two lines a device sees before any sending exists: changes waiting, and up to date.
// Counts are given in full, never capped or rounded; 1 reads change and thing, every other number changes and
// things.

const noun = (n, one, many) => (n === 1 ? one : many);

/**
 * barLine({ behind, signedOut, failed, lookAt, offline, sending, waiting }) -> { state, first, second }
 * `state` is one of the BarStatusItem's states, `first` its words, `second` the optional second phrase.
 */
export function barLine({ waiting }) {
  if (waiting > 0) {
    return { state: 'waiting', first: `${waiting} ${noun(waiting, 'change', 'changes')} waiting`, second: null };
  }
  return { state: 'up-to-date', first: 'Up to date', second: null };
}
