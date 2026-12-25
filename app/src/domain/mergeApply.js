// Pure. No framework, no DOM, no store. What a device does with one pulled record
// (Phase 17, SYNC-06, SYNC-08, CLASH-01). The device never merges: the central store is
// the only merger, so there is no merged action here. Plan 17-06's pull and its
// applyHeld both call this one function.

import { sameRecord } from './canonical.js';

/**
 * decidePulled({ local, base, incoming, guarded, waitingOnVersion, problems, sent,
 * answer, baseRev }) -> { action, heldFor }
 *
 *   local                  the device's body for the record, or null when it holds none
 *   base                   the body the device last had from the store, or null
 *   baseRev                the rev of that base (the seq is not read: the rev alone orders pages)
 *   incoming               { rev, seq, body } as the store holds it now
 *   guarded                an open pen or a kept draft edits this very record
 *   waitingOnVersion       a waiting local batch, or a next version the store has not
 *                          answered for, was made from this version, so its madeFrom
 *                          must stay the body it was made from
 *   problems               this device's check messages for the incoming record
 *   sent                   the body this device last sent for the record and has had no
 *                          answer for, or null
 *   answer                 true only for a store answer plan 17-06's applySent held; false
 *                          for every pulled item
 *   added                  the body an Import added this record with (261225-041), or
 *                          null; it counts only while there is no base
 *
 * action is one of:
 *   skip      the incoming rev is at or below the base rev, so a stale page never moves the
 *             base back; a held answer at the base rev goes on to the rows below, since a
 *             late answer carries the rev the device already has with a body it does not hold
 *   setAside  the incoming record fails this device's checks (D-08)
 *   hold      the record is guarded, or has a waiting local change (a body that differs from its
 *             base, or an unanswered send even when the body equals the base), or is the version of
 *             a waiting local batch or next version; heldFor says which: 'guard', 'waiting' or 'madeFrom'
 *   apply     write the body, base, rev and seq
 *   adopt     take the store's rev, seq and body as the base with no record write: the
 *             incoming body equals the local body, or equals what this device last sent
 *             (its own save landing after a lost reply, K34, K35), or equals the
 *             added body with no send out
 * heldFor is null on every other action. The rows run in the order they are written.
 */
export function decidePulled({ local, base, incoming, guarded, waitingOnVersion, problems, sent, answer, baseRev, added = null }) {
  const hasBase = base !== null && base !== undefined;
  if (hasBase && (incoming.rev < baseRev || (incoming.rev === baseRev && !answer))) return { action: 'skip', heldFor: null };
  if (problems && problems.length > 0) return { action: 'setAside', heldFor: null };
  if (guarded) return { action: 'hold', heldFor: 'guard' };
  if (local === null || local === undefined) return { action: 'apply', heldFor: null };
  const unanswered = sent !== null && sent !== undefined;
  const fromFile = !hasBase && added !== null;
  if (sameRecord(incoming.body, local) || (unanswered && sameRecord(incoming.body, sent)) || (fromFile && !unanswered && sameRecord(incoming.body, added))) {
    return { action: 'adopt', heldFor: null };
  }
  // An added record the maker has not touched gives way to the store's, unless he has made a batch or a next version
  // from it (D-11, below).
  if (fromFile && sameRecord(local, added) && !waitingOnVersion) return { action: 'apply', heldFor: null };
  // A record with an unanswered send counts as waiting even when its body equals its base: the send is settled
  // first, and the store's answer to it (or the next send) decides what another device wrote meanwhile (A2).
  const waiting = !hasBase || !sameRecord(local, base) || unanswered;
  if (waiting) return { action: 'hold', heldFor: 'waiting' };
  if (waitingOnVersion) return { action: 'hold', heldFor: 'madeFrom' };
  return { action: 'apply', heldFor: null };
}
