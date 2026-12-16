// Phase 16: the app's one network module (SYNC-01, POLICY-02 within the published policy). It asks the
// app's own address, under /api/, and nothing else. It is the only file under app/src whose code names
// the browser's request function: tests/hosting-repo.test.js reports that word in every other file,
// and holds this one to a single transport call inside the private send, whose every caller passes a
// literal path starting /api/.
//
// The module does nothing at import beyond declaring. The app's own clients are made on the first call of
// getState, getCopyPage, getChanges or postChanges, never at module scope, so a build that never calls
// them leaves this file and firstCopy.js out (plan 16-10's build check counts '/api/copy' in the assets).
//
// Requests are GETs or, for /api/changes, a POST (plan 17-07) with a JSON body. Every request carries the
// data version in X-Sprinkles-Data-Version, never follows a redirect (a sign-in page that Access redirects to must never be read as data, T-16-22), sends no
// stored credentials beyond the same-origin ones the browser holds, and is never answered from a cache.
// No sign-in data, token or email is read or kept here: the sign-in rides the browser's own cookie and
// Access adds the header the Worker checks.
//
// A failure is named, never thrown:
//   { ok: true, data }                       a 200 whose body is JSON
//   { ok: false, kind: 'offline' }           a network error, or no answer within the timeout
//   { ok: false, kind: 'signedOut' }         an opaque redirect: the sign-in ran out (D-13)
//   { ok: false, kind: 'tooOld', dataVersion }  426: the central store holds a newer data version
//   { ok: false, kind: 'updating' }          503 whose body is JSON with error updating: the central store
//                                            is being migrated
//   { ok: false, kind: 'failed' }            anything else: a 200 that is not JSON, the Worker's 403
//                                            signin, a 500, any other 503 (the Worker's busy, or Cloudflare's
//                                            own page for a request stopped for CPU, Error 1102; D-13, D-14),
//                                            and a /api/changes answer whose envelope is not the shape
//                                            plans 17-03 and 17-05 give (K40)
import { DATA_VERSION } from '../domain/dataVersion.js';

const REQUEST_TIMEOUT_MS = 20000;
// Research A8: a sync request gets 10 seconds; the sync engine tries three times a run.
const SYNC_TIMEOUT_MS = 10000;

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isText = (value) => typeof value === 'string';
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

async function read(response) {
  if (response.type === 'opaqueredirect') return { ok: false, kind: 'signedOut' };
  if (response.status === 426) {
    let dataVersion;
    try {
      dataVersion = (await response.json()).dataVersion;
    } catch {
      // A 426 whose body cannot be read is still too old; the number is only for the screen.
    }
    return { ok: false, kind: 'tooOld', dataVersion };
  }
  if (response.status === 503) {
    // Only the Worker's own { error: 'updating' } is a migration. Any other 503 (its busy, or the HTML page
    // Cloudflare answers for a request it stopped, Error 1102) is a failed request like any other.
    try {
      if ((await response.json()).error === 'updating') return { ok: false, kind: 'updating' };
    } catch {
      // Not JSON: not ours.
    }
    return { ok: false, kind: 'failed' };
  }
  if (response.status !== 200) return { ok: false, kind: 'failed' };
  try {
    const data = await response.json();
    if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, kind: 'failed' };
    return { ok: true, data };
  } catch {
    return { ok: false, kind: 'failed' };
  }
}

// The envelope of a GET /api/changes answer (plan 17-03): a whole-number dataVersion and cursor, a boolean
// next, and items that are each a record or a kept copy with the types the shapes give.
function isRecordItem(item) {
  return item.kind === 'record' && isText(item.tbl) && isText(item.id) && isCount(item.rev) && isCount(item.seq) && isText(item.body);
}

function isKeptItem(item) {
  return (
    item.kind === 'kept' &&
    isText(item.keptId) &&
    isText(item.tbl) &&
    isText(item.id) &&
    isText(item.why) &&
    isCount(item.seq) &&
    isText(item.body) &&
    (item.clearedAt === null || isText(item.clearedAt))
  );
}

function isChangesPage(data) {
  return (
    isCount(data.dataVersion) &&
    isCount(data.cursor) &&
    typeof data.next === 'boolean' &&
    Array.isArray(data.items) &&
    data.items.every((item) => isObject(item) && (isRecordItem(item) || isKeptItem(item)))
  );
}

// The envelope of a POST /api/changes answer (plan 17-05): one result per sent change in the order sent,
// each with the sent opKey and an outcome; a settled outcome carries rev and seq; and one clears entry per
// sent clear, in order.
const OUTCOMES = ['applied', 'same', 'merged', 'clash', 'late', 'refused'];

function isResult(result, sent) {
  if (!isObject(result) || result.opKey !== sent?.opKey || !OUTCOMES.includes(result.outcome)) return false;
  if (result.outcome === 'refused') {
    if (!isText(result.reason)) return false;
  } else if (!isCount(result.rev) || !isCount(result.seq)) {
    return false;
  }
  if (result.body !== undefined && !isText(result.body)) return false;
  return result.keptIds === undefined || (Array.isArray(result.keptIds) && result.keptIds.every(isText));
}

function isSendAnswer(data, changes, clears) {
  return (
    isCount(data.dataVersion) &&
    Array.isArray(data.results) &&
    data.results.length === changes.length &&
    data.results.every((result, index) => isResult(result, changes[index])) &&
    Array.isArray(data.clears) &&
    data.clears.length === clears.length &&
    data.clears.every((entry, index) => isObject(entry) && entry.keptId === clears[index] && typeof entry.cleared === 'boolean')
  );
}

const failed = { ok: false, kind: 'failed' };

// createClient({ transport, timeoutMs }): the transport has the shape of the browser's request function,
// (path, init) => Promise<Response>. Tests hand it the fake central store; the app's own clients below
// hand it the real one.
export function createClient({ transport, timeoutMs = REQUEST_TIMEOUT_MS }) {
  // The one transport call in this file. The path is the only variable in it. init holds the method
  // (default GET), extra headers and a body; the data version header and the fixed fields are always added.
  async function send(path, init = {}) {
    const controller = new AbortController();
    let timer;
    const timedOut = new Promise((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve({ ok: false, kind: 'offline' });
      }, timeoutMs);
    });
    const answered = (async () => {
      let response;
      try {
        response = await transport(path, {
          method: init.method ?? 'GET',
          headers: { ...init.headers, 'X-Sprinkles-Data-Version': String(DATA_VERSION) },
          ...(init.body === undefined ? {} : { body: init.body }),
          redirect: 'manual',
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        });
      } catch {
        return { ok: false, kind: 'offline' };
      }
      return read(response);
    })();
    try {
      return await Promise.race([answered, timedOut]);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    getState() {
      return send('/api/state');
    },
    // after and limit are caller values, never maker input: a caller bug throws.
    getCopyPage({ after, limit }) {
      if (!isCount(after) || !isCount(limit)) throw new TypeError('getCopyPage takes whole numbers for after and limit');
      return send(`/api/copy?after=${after}&limit=${limit}`);
    },
    // only 'kept' asks for kept copies alone (a first copy's later pass, plan 17-03).
    getChanges({ after, limit, only }) {
      if (!isCount(after) || !isCount(limit)) throw new TypeError('getChanges takes whole numbers for after and limit');
      if (only !== undefined && only !== 'kept') throw new TypeError("getChanges takes only undefined or 'kept' for only");
      const kept = only === 'kept' ? '&only=kept' : '';
      return send(`/api/changes?after=${after}&limit=${limit}${kept}`).then((answer) => {
        if (!answer.ok) return answer;
        return isChangesPage(answer.data) ? answer : failed;
      });
    },
    // changes are the sent changes ({ opKey, tbl, id, baseRev, base, body, madeFrom }, texts as the wire
    // holds them) and clears the kept ids to clear; anything else is a caller bug.
    postChanges({ changes, clears }) {
      if (!Array.isArray(changes) || !Array.isArray(clears)) throw new TypeError('postChanges takes arrays for changes and clears');
      return send('/api/changes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes, clears }),
      }).then((answer) => {
        if (!answer.ok) return answer;
        return isSendAnswer(answer.data, changes, clears) ? answer : failed;
      });
    },
  };
}

let ownClient;
let syncClient;

function own() {
  ownClient ??= createClient({ transport: (path, init) => globalThis.fetch(path, init) });
  return ownClient;
}

// The two sync calls take 10 seconds a request (research A8), a client of their own.
function sync() {
  syncClient ??= createClient({ transport: (path, init) => globalThis.fetch(path, init), timeoutMs: SYNC_TIMEOUT_MS });
  return syncClient;
}

export function getState() {
  return own().getState();
}

export function getCopyPage(query) {
  return own().getCopyPage(query);
}

export function getChanges(query) {
  return sync().getChanges(query);
}

export function postChanges(sent) {
  return sync().postChanges(sent);
}
