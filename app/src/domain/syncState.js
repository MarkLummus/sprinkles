// The sync state's words and their order (Phase 17, SYNC-05, SIGN-04, SYNC-04, SYNC-08, CLASH-02, CLASH-03): what
// the Bar status item says (barLine), what the This device page's State block says (pageBlock), the Result line
// after a press (resultLine), the To look at entries (entryWords) and what the polite region says aloud
// (spokenLine). It is pure: no store, no DOM, no framework, so the Shell (plan 17-10) and the page (plan 17-11)
// only render what these functions answer, and the table under Node proves every word. The words are sketch
// 021's boards', character for character (five-states.html, this-device-page.html, notices.html, approved by
// Mark 2026-12-13; D-05, D-16): an ASCII apostrophe in Couldn't, and a middle dot (U+00B7) with a space each
// side between phrases.
//
// The order, first to last: Sign in again, Update needed, Couldn't send (changes waiting) or Couldn't check
// (nothing waiting; couldnt-check.html, plan 17-18), N things to look at, Offline, Sending, N changes waiting, N
// changes not shown (a change from another device that a draft or an open pen holds back, in Up to date's place,
// sketch 021 decision 22, quick 261218-t4l), Up to date. A failed run never reads Up to date, and neither does a
// device that holds a change back.
//
// Counts are given in full, never capped or rounded; 1 reads change and thing, every other number changes and
// things. Every function returns plain strings; the page renders them as text (T-17-05).
//
// A caller bug (a kind this module does not know) throws, as the domain constructors do.
import { dayMonthWords } from './batch.js';

// Sending is shown only for a run, a send or a check, that has lasted this long, so a save does not flicker the
// bar (five-states.html's Notes). The run's timer is the engine's (plan 17-08).
export const SENDING_DELAY_MS = 500;

const noun = (n, one, many) => (n === 1 ? one : many);
const changes = (n) => `${n} ${noun(n, 'change', 'changes')}`;
const things = (n) => `${n} ${noun(n, 'thing', 'things')}`;

/**
 * clockTime(ms) -> 'HH:MM', 24-hour local time with the minutes as they stand (never rounded up).
 */
export function clockTime(ms) {
  const at = new Date(ms);
  const two = (n) => String(n).padStart(2, '0');
  return `${two(at.getHours())}:${two(at.getMinutes())}`;
}

// When the last check that went through happened, for the Couldn't check line: the time when it falls on the same
// local day as `now`, the day and month ('12 Dec', the form of 'Batch 12 Nov', no time) on any other day, so an
// old check never reads as today's. The local date parts are handed to dayMonthWords, never the UTC date.
export function checkedWhen(checkedAt, now) {
  const then = new Date(checkedAt);
  const present = new Date(now);
  const sameDay =
    then.getFullYear() === present.getFullYear() &&
    then.getMonth() === present.getMonth() &&
    then.getDate() === present.getDate();
  if (sameDay) return clockTime(checkedAt);
  const two = (n) => String(n).padStart(2, '0');
  return dayMonthWords(`${then.getFullYear()}-${two(then.getMonth() + 1)}-${two(then.getDate())}`);
}

// The order the boards give, first true wins (decide-p17-bar-attention-or-offline, recommended A; sketch 021
// decision 15 of 2026-12-16): the state that needs the maker comes before Offline. With no connection Sign in
// again, Couldn't send and Couldn't check cannot be known, so offline hides all three. A failed run takes one
// slot, worded by what waits: Couldn't send with something waiting, Couldn't check with nothing waiting (plan
// 17-18), so a run that failed never reads Up to date, and Couldn't check comes before N things to look at and
// before Sending. A held change (held above 0, left out reads 0) takes Up to date's place only: every other line wins
// over it (sketch 021 decision 22).
function whichState({ behind, signedOut, failed, lookAt, offline, sending, waiting, held }) {
  if (signedOut && !offline) return 'signin';
  if (behind) return 'behind';
  if (failed && !offline) return waiting > 0 ? 'failed' : 'checkFailed';
  if (lookAt > 0) return 'look';
  if (offline) return 'offline';
  if (sending) return 'sending';
  if (waiting > 0) return 'waiting';
  if (held > 0) return 'held';
  return 'up';
}

/**
 * barLine({ behind, signedOut, failed, lookAt, offline, sending, waiting, held }) -> { state, first, second }
 * `state` is one of the BarStatusItem's states, or 'held', which the Shell draws as the library's waiting kind (the
 * ring); `first` its words, `second` the optional second phrase. `held` is the count of changes a draft or an open
 * pen holds back. The
 * second phrase, 'N waiting', rides only after Sign in again, Update needed, Couldn't send, N things to look
 * at and Offline, and only when something waits; Couldn't check never has one (nothing waits when it is said).
 */
export function barLine(input) {
  const { lookAt, waiting, held } = input;
  const second = waiting > 0 ? `${waiting} waiting` : null;
  switch (whichState(input)) {
    case 'signin':
      return { state: 'attention', first: 'Sign in again', second };
    case 'behind':
      return { state: 'attention', first: 'Update needed', second };
    case 'failed':
      return { state: 'attention', first: "Couldn't send", second };
    case 'checkFailed':
      return { state: 'attention', first: "Couldn't check", second: null };
    case 'look':
      return { state: 'attention', first: `${things(lookAt)} to look at`, second };
    case 'offline':
      return { state: 'offline', first: 'Offline', second };
    case 'sending':
      return { state: 'sending', first: 'Sending', second: null };
    case 'waiting':
      return { state: 'waiting', first: `${changes(waiting)} waiting`, second: null };
    case 'held':
      return { state: 'held', first: `${changes(held)} not shown`, second: null };
    default:
      return { state: 'up-to-date', first: 'Up to date', second: null };
  }
}

/**
 * pageBlock({ signedOut, failed, lookAt, offline, sending, waiting, held, sendingCount, lastSentAt, lastCheckedAt, now })
 *   -> { mark, lead, detail, label, variant, busy }
 * The This device page's State block (this-device-page.html's Notes table). `mark` is the StatusMark kind of
 * the same phrase, `variant` the button's look by state (never read from waiting), `busy` true only while
 * Sending. `sendingCount` is the changes the run is sending (plan 17-08's getState); with 0, a check, the block
 * keeps the up line under Sending and never says 'Sending 0 changes.' (K91). Behind is the page's own block
 * (plan 16-11) and is not handled here. `lastCheckedAt` is the time of the last check that went through (ms, or
 * null) and `now` the present time (ms); both are given, the module reads no clock. They matter only to
 * Couldn't check, whose line ends with when the last check went through (plan 17-18).
 */
export function pageBlock({ signedOut, failed, lookAt, offline, sending, waiting, held, sendingCount, lastSentAt, lastCheckedAt, now }) {
  const upLine = lastSentAt == null ? 'Nothing to send.' : `Last sent ${clockTime(lastSentAt)}.`;
  const state = whichState({ behind: false, signedOut, failed, lookAt, offline, sending, waiting, held });
  switch (state) {
    case 'signin':
      return {
        mark: 'attention',
        lead: 'Sign in again',
        detail: 'Your sign-in ran out. Your changes are safe on this device and send once you sign in.',
        label: 'Sign in again',
        variant: 'filled',
        busy: false,
      };
    case 'failed':
      return {
        mark: 'attention',
        lead: `Couldn't send ${changes(waiting)}`,
        detail: 'Sprinkles will try again. Your changes are safe on this device.',
        label: 'Send now',
        variant: 'filled',
        busy: false,
      };
    case 'checkFailed': {
      const tries = 'Sprinkles will try again. Changes from other devices may not be here yet.';
      return {
        mark: 'attention',
        lead: "Couldn't check for changes",
        detail: lastCheckedAt == null ? tries : `${tries} Last checked ${checkedWhen(lastCheckedAt, now)}.`,
        label: 'Check now',
        variant: 'filled',
        busy: false,
      };
    }
    case 'look':
      return {
        mark: 'attention',
        lead: `${things(lookAt)} to look at`,
        detail: 'Nothing is lost. Each is listed below.',
        label: 'Send now',
        variant: 'outline',
        busy: false,
      };
    case 'offline':
      return {
        mark: 'offline',
        lead: 'Offline',
        detail: 'Changes are kept on this device and send when the connection returns.',
        label: 'Send now',
        variant: 'outline',
        busy: false,
      };
    case 'sending':
      return {
        mark: 'sending',
        lead: 'Sending',
        detail: sendingCount > 0 ? `Sending ${changes(sendingCount)}.` : upLine,
        label: 'Sending',
        variant: 'outline',
        busy: true,
      };
    case 'waiting':
      return {
        mark: 'waiting',
        lead: `${changes(waiting)} waiting`,
        detail: 'Saved on this device, not yet sent.',
        label: 'Send now',
        variant: 'filled',
        busy: false,
      };
    case 'held':
      return {
        mark: 'waiting',
        lead: `${changes(held)} not shown`,
        detail: held === 1 ? 'Nothing is lost. It waits until you save or cancel your draft.' : 'Nothing is lost. Each waits until you save or cancel its draft.',
        label: 'Send now',
        variant: 'outline',
        busy: false,
      };
    default:
      return { mark: 'up-to-date', lead: 'Up to date', detail: upLine, label: 'Send now', variant: 'outline', busy: false };
  }
}

/**
 * resultLine({ kind, count, at }) -> the line that answers a press of Send now: kind 'sent' with count,
 * 'nothing' with the time of the check, or 'offline'.
 */
export function resultLine({ kind, count, at }) {
  if (kind === 'sent') return `Sent ${changes(count)}.`;
  if (kind === 'nothing') return `Nothing to send. Checked ${clockTime(at)}.`;
  if (kind === 'offline') return 'No connection. Changes stay on this device.';
  throw new Error(`resultLine: unknown kind "${kind}"; use sent, nothing or offline`);
}

const OPEN = { recipes: 'Open recipe', versions: 'Open version', batches: 'Open batch' };

// The last row of "Before importing" on This device (261225-041, board TR_Import): the changes not sent. `press` is
// the button it offers, 'send' or 'sign-in', with `label`; null offers none (an update is needed, or no connection).
export function unsentRowWords({ count, behind, signedOut, offline }) {
  const one = count === 1;
  const row = (rest, press = null, label = null) => ({ what: changes(count), happened: `Not sent yet. ${rest}`, press, label });
  const sends = one ? 'It sends' : 'They send';
  if (behind) return row(`${sends} after you update.`);
  if (signedOut && !offline) return row(`${sends} once you sign in.`, 'sign-in', 'Sign in again');
  if (offline) return row(`${sends} when the connection returns.`);
  return row(`Send ${one ? 'it' : 'them'}.`, 'send', 'Send now');
}

// How an entry names its record, for To look at, the records a draft holds back and the kept drafts. A version is named by its
// recipe and its number; one with no number here (a set-aside version, which cannot be counted) by its recipe and
// its own label (decide-sync-set-aside-version-name, 2026-12-21), by the recipe alone when it has no label, by the
// label alone when the recipe's name is not known, and as This version when neither is.
export function recordName({ tbl, recipeName, versionLabel, ordinal, churnDate }) {
  if (tbl === 'batches') {
    const day = `Batch ${dayMonthWords(churnDate)}`;
    return recipeName ? `${day}, ${recipeName}` : day;
  }
  if (tbl === 'versions') {
    if (!recipeName) return versionLabel || 'This version';
    if (ordinal) return `${recipeName}, version ${ordinal}`;
    return versionLabel ? `${recipeName}, ${versionLabel}` : recipeName;
  }
  return recipeName;
}

/**
 * heldWords({ tbl, recipeName, versionLabel, ordinal, churnDate }) -> { what, happened, open }
 * One Not shown yet row (sketch 021 decision 19): the record named as To look at names it, what happened, and the
 * words of its one link, to the draft that holds it.
 */
export function heldWords(facts) {
  return { what: recordName(facts), happened: 'Changed on another device.', open: 'Go to draft' };
}

/**
 * entryWords({ kind, tbl, lock, recipeName, versionLabel, ordinal, churnDate }) -> { what, happened, open }
 * One To look at entry. `kind` is clash, late, unsent or setAside; `tbl` the record's table (recipes, versions
 * or batches); `lock` batch or child for a late edit. `ordinal` is the version's number among its recipe's
 * versions as versionIdentity counts it (plan 17-06's lookAtEntries supplies it), or null when the version cannot
 * be counted here, because its recipe is not on this device or because the record is set aside; what then stands
 * in the name is recordName's rule, and in a late edit's line it is the version's own label (K13), or the words
 * This version when it has none (bug-sync-late-edit-line-says-null, 2026-12-22). A record whose recipe is not on
 * this device is named without the recipe. `open` is the link's words, null for a set-aside record (it is not on
 * this device).
 */
export function entryWords({ kind, tbl, lock, recipeName, versionLabel, ordinal, churnDate }) {
  const versionName = ordinal ? `Version ${ordinal}` : versionLabel || 'This version';
  const what = recordName({ tbl, recipeName, versionLabel, ordinal, churnDate });

  let happened;
  if (kind === 'clash') {
    happened = 'Changed on two devices. The last change was kept; the other is saved as a copy.';
  } else if (kind === 'late') {
    const holds = lock === 'child' ? 'has a next version' : 'has a batch';
    happened = `Edit arrived late. ${versionName} ${holds}, so it stays as it was. The edit is saved as a copy.`;
  } else if (kind === 'unsent') {
    happened = 'Could not be sent. Everything else went. It is still on this device.';
  } else if (kind === 'setAside') {
    happened = 'Came from another device but could not be added here. Everything else came.';
  } else {
    throw new Error(`entryWords: unknown kind "${kind}"; use clash, late, unsent or setAside`);
  }

  return { what, happened, open: kind === 'setAside' ? null : (OPEN[tbl] ?? null) };
}

const spoken = (line) => (line.second ? `${line.first} · ${line.second}.` : `${line.first}.`);

/**
 * spokenLine(previous, next, { visibleWait, beforeSending }) -> the polite line, or null. `previous` and `next`
 * are barLine answers (previous null on the first render). The bar's words and a full stop, once per change of
 * words; never for Sending; 'Up to date.' only after Offline, a line that needs attention or a wait the maker
 * could see (visibleWait, which plan 17-10 computes: a waiting line that stood through the end of a run that did
 * not send it), so an ordinary save that went straight through is not answered 'Up to date.' (five-states.html,
 * 'Not said'). A first render never says Up to date. `beforeSending` is the line shown before a Sending line,
 * kept by the caller: Sending, never said, does not stand between Up to date and the line it follows, so when
 * `previous` is a Sending line the Up to date rule reads `beforeSending`, and Offline, Sending, Up to date is
 * answered 'Up to date.' as Offline, Up to date is (five-states.html Notes, 'Said aloud';
 * bug-sync-up-to-date-not-said-after-slow-send). A held line (quick 261218-t4l) is said once when the words become
 * it, but not on a first render, and not after a Sending line that follows the same words; and Up to date is never
 * said when a hold ends, whatever visibleWait says (change-held-behind-draft.html, 'Said aloud').
 */
export function spokenLine(previous, next, { visibleWait, beforeSending = null }) {
  if (next.state === 'sending') return null;
  const words = spoken(next);
  if (previous && words === spoken(previous)) return null;
  if (next.state === 'held') {
    if (!previous || (previous.state === 'sending' && !beforeSending)) return null;
    const followed = previous.state === 'sending' ? beforeSending : previous;
    return spoken(followed) === words ? null : words;
  }
  if (next.state === 'up-to-date') {
    if (!previous) return null;
    const followed = previous.state === 'sending' && beforeSending ? beforeSending : previous;
    if (followed.state === 'held') return null;
    const mattered = followed.state === 'offline' || followed.state === 'attention' || visibleWait;
    return mattered ? words : null;
  }
  return words;
}
