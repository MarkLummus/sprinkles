// Phase 16 (STORE-04, D-08): the open-time check. A device that has joined asks the central store for its
// state once when the app opens; a 426 means this build's data version is older than the store's, so the
// device is behind. Every other answer (offline, signed out, updating, failed, ok) changes nothing on
// screen here: Phase 17 gives those states their words.
//
// The check goes through the app's own client (plan 16-09), which holds the one request function; this
// file names none, so the network gate in tests/hosting-repo.test.js finds nothing to report. A test hands
// in a client over the fake central store.
import { getState } from './client.js';

// 'behind' or 'unknown'. Never throws: the client names its failures.
export async function checkOnOpen({ client } = {}) {
  const answer = await (client ? client.getState() : getState());
  return !answer.ok && answer.kind === 'tooOld' ? 'behind' : 'unknown';
}
