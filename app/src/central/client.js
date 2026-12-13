// Phase 16: the app's one network module (SYNC-01, POLICY-02 within the published policy). It asks the
// app's own address, under /api/, and nothing else. It is the only file under app/src whose code names
// the browser's request function: tests/hosting-repo.test.js reports that word in every other file,
// and holds this one to a single transport call inside the private send, whose every caller passes a
// literal path starting /api/.
//
// The module does nothing at import beyond declaring. The app's own client is made on the first call of
// getState or getCopyPage, never at module scope, so a build that never calls them leaves this file and
// firstCopy.js out (plan 16-10's build check counts '/api/copy' in the assets).
//
// Every request is a GET, carries the data version in X-Sprinkles-Data-Version, never follows a
// redirect (a sign-in page that Access redirects to must never be read as data, T-16-22), sends no
// stored credentials beyond the same-origin ones the browser holds, and is never answered from a cache.
// No sign-in data, token or email is read or kept here: the sign-in rides the browser's own cookie and
// Access adds the header the Worker checks.
//
// A failure is named, never thrown:
//   { ok: true, data }                       a 200 whose body is JSON
//   { ok: false, kind: 'offline' }           a network error, or no answer within the timeout
//   { ok: false, kind: 'signedOut' }         an opaque redirect: the sign-in ran out (D-13)
//   { ok: false, kind: 'tooOld', dataVersion }  426: the central store holds a newer data version
//   { ok: false, kind: 'updating' }          503: the central store is being migrated
//   { ok: false, kind: 'failed' }            anything else: a 200 that is not JSON, the Worker's 403
//                                            signin, a 500
import { DATA_VERSION } from '../domain/dataVersion.js';

const REQUEST_TIMEOUT_MS = 20000;

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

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
  if (response.status === 503) return { ok: false, kind: 'updating' };
  if (response.status !== 200) return { ok: false, kind: 'failed' };
  try {
    const data = await response.json();
    if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, kind: 'failed' };
    return { ok: true, data };
  } catch {
    return { ok: false, kind: 'failed' };
  }
}

// createClient({ transport, timeoutMs }): the transport has the shape of the browser's request function,
// (path, init) => Promise<Response>. Tests hand it the fake central store; the app's own client below
// hands it the real one.
export function createClient({ transport, timeoutMs = REQUEST_TIMEOUT_MS }) {
  // The one transport call in this file. The path is the only variable in it.
  async function send(path) {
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
          method: 'GET',
          headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) },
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
  };
}

let ownClient;

function own() {
  ownClient ??= createClient({ transport: (path, init) => globalThis.fetch(path, init) });
  return ownClient;
}

export function getState() {
  return own().getState();
}

export function getCopyPage(query) {
  return own().getCopyPage(query);
}
