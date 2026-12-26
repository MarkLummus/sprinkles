// Phase 17.1 (D-01, SYNC-06): one window of a browser can change things. The place is one exclusive Web Lock, held only
// while a form is open in this window or for the length of an act, so a window that only reads holds nothing and leaves
// nothing behind. The browser lets go of it when the window closes or crashes. Whatever fails here, no locks, a refused
// request, no answer, ends in a window that can edit.
//
// Two windows talk over one channel, ids and a time only: `ask` (give me the place), `ack` (I heard), `no` (the words
// could not be written), and the hints `held` and `free`. The window that asks is queued for the lock before it asks, so
// the grant itself says that the other has let go. A window that gives no ack is asleep or hung: its place is taken.
//
// The module imports nothing; the Shell gives it what it needs (useEditingPlace.js).
const PLACE = 'sprinkles-edit';
const DRAFT_PREFIX = 'sprinkles-draft:';
// No ack in this time: asleep. An ask older than STALE_MS is left alone, so a window that wakes never writes for a
// question whose asker has stopped waiting. CAP_MS is how long words may take to be written.
export const SILENT_MS = 1000;
const STALE_MS = 500;
const CAP_MS = 5000;

// Time this window lives through: a hang uses up one of the four steps at most, so an answer that came during it is
// heard before the wait is over.
export async function wait(ms, value) {
  for (let step = 0; step < 4; step += 1) await new Promise((resolve) => setTimeout(resolve, ms / 4));
  return value;
}

export function createEditingPlace({ locks = () => globalThis.navigator?.locks ?? null } = {}) {
  let channel = null;
  let flush = async () => true;
  let onLost = () => {};
  // The lock in hand, { letGo, ended }, or null; the end of this window's newest request; the press being answered.
  let lock = null;
  let last = Promise.resolve();
  let taking = null;
  // True from the moment the lock was taken away until the forms are put away: nothing may be written.
  let gone = false;
  // While the page is going away, or kept in the back/forward cache: settles when it is back (leaving, back).
  let away = null;
  let comeBack = () => {};
  // A hint, never an answer: whether another window seems to hold the place.
  let elsewhere = false;
  const forms = new Set();
  const asked = new Map();
  const listeners = new Set();

  function hint(next) {
    if (elsewhere === next) return;
    elsewhere = next;
    for (const listener of [...listeners]) listener();
  }

  function post(message) {
    try {
      channel?.postMessage(message);
    } catch {
      // A closed channel: the other window is asked no more, and its silence is read as sleep.
    }
  }

  // One request for the lock; answers whether this window has the place. With no locks, a refusal that is not another
  // window's hold, or no answer within `limit`, it has. A refusal that comes later still counts: it is a loss.
  function request(options, limit = 0) {
    const from = locks();
    const mine = { letGo() {}, ended: Promise.resolve() };
    const without = () => {
      if (lock === null) lock = mine;
    };
    if (!from || typeof from.request !== 'function') {
      without();
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      let answered = false;
      let granted = false;
      const answer = (yes) => {
        answered = true;
        resolve(yes);
      };
      if (limit > 0) {
        wait(limit).then(() => {
          if (answered) return;
          without();
          answer(true);
        });
      }
      const held = new Promise((letGo) => {
        mine.letGo = letGo;
      });
      // A lock this window has just let go of is still held until its request ends.
      mine.ended = (options.ifAvailable ? last : Promise.resolve())
        .then(() =>
          from.request(PLACE, options, (got) => {
            if (got === null) {
              if (!answered) answer(false);
              else if (lock === mine) lost(true);
              return undefined;
            }
            if (answered && lock !== mine) return undefined;
            granted = true;
            lock = mine;
            if (!answered) answer(true);
            return held;
          }),
        )
        .then(
          () => {},
          () => {
            if (granted) {
              if (lock === mine) lost();
            } else if (!answered) {
              if (!options.signal?.aborted) without();
              answer(!options.signal?.aborted);
            }
          },
        );
      last = mine.ended;
    });
  }

  // Lets go, and says so once it is true.
  function giveBack(mine) {
    mine.letGo();
    mine.ended.then(() => post({ type: 'free' }));
  }

  function release(form) {
    if (!forms.delete(form) || forms.size > 0 || lock === null) return;
    const mine = lock;
    lock = null;
    giveBack(mine);
  }

  function hold(form) {
    hint(false);
    post({ type: 'held' });
    return () => release(form);
  }

  // The place for a form or an act: the call that gives it back, or null when another window has it. A form may give
  // `saving` (settles when a Save under way has ended), `untouched` (the store holds what this form left there) and
  // `putAway` (closes it without deleting its draft; answers { kind, done, ... } or null when it had already closed).
  // Each taking is an entry of its own, since a form may close and open again before its first lock has ended.
  async function takePlace(of = {}) {
    const form = { of };
    forms.add(form);
    if (lock === null) {
      taking ??= request({ ifAvailable: true }, SILENT_MS).finally(() => {
        taking = null;
      });
      if (!(await taking)) {
        forms.delete(form);
        hint(true);
        return null;
      }
    }
    return hold(form);
  }

  // Use it here: the call that gives the place back, or null when the other window could not write its words.
  // A press made while the answer is out waits for it, or it would find the lock its own window has just been given.
  async function takeOver(of = {}) {
    const form = { of };
    forms.add(form);
    if (taking !== null) await taking;
    if (lock === null) {
      const mine = ask();
      taking = mine;
      const got = await mine;
      if (taking === mine) taking = null;
      if (!got) {
        forms.delete(form);
        return null;
      }
    }
    return hold(form);
  }

  // Asks the window that holds the place for it; answers whether this one has it now.
  async function ask() {
    const id = `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const stop = new AbortController();
    const heard = {};
    const acked = new Promise((resolve) => {
      heard.ack = resolve;
    });
    const refused = new Promise((resolve) => {
      heard.no = resolve;
    });
    asked.set(id, (type) => heard[type](type));
    const granted = request({ signal: stop.signal }).then((yes) => (yes ? 'taken' : 'stopped'));
    post({ type: 'ask', id, at: Date.now() });
    let answer = await Promise.race([granted, refused, acked, wait(SILENT_MS, 'silent')]);
    if (answer === 'ack') answer = await Promise.race([granted, refused, wait(CAP_MS, 'no')]);
    asked.delete(id);
    if (answer !== 'taken') {
      stop.abort();
      if ((await Promise.race([granted, wait(SILENT_MS, 'stopped')])) === 'taken') answer = 'taken';
    }
    if (answer === 'no') return false;
    if (answer !== 'taken') await steal();
    return true;
  }

  // The locks held in this browser. A list that has not come in a second is an error, so it holds nothing up.
  async function listed() {
    const { held } = await Promise.race([locks().query(), wait(SILENT_MS, {})]);
    if (!Array.isArray(held)) throw new Error('no lock list');
    return held;
  }

  // The place of a window that does not answer, and with it the version's claim (openPens.js) that same window holds:
  // it can't let go of either. A window on an older build holds no place, so its claim is never touched.
  async function steal() {
    let claims = [];
    try {
      const held = await listed();
      const sleeper = held.find((entry) => entry.name === PLACE)?.clientId;
      if (sleeper !== undefined) claims = held.filter((entry) => entry.clientId === sleeper && entry.name.startsWith(DRAFT_PREFIX));
    } catch {
      // The lock list could not be read: only the place is taken.
    }
    await request({ steal: true }, SILENT_MS);
    for (const { name } of claims) {
      // eslint-disable-next-line no-await-in-loop
      await Promise.race([locks().request(name, { steal: true }, () => {}), wait(SILENT_MS)]).catch(() => {});
    }
  }

  // Closes this window's forms, in one task with whatever proved them written, and answers what each left.
  function putAway() {
    const left = [];
    for (const form of [...forms]) {
      try {
        const one = form.of.putAway?.();
        if (one) left.push(one);
      } catch {
        // One form's failure never keeps the others open.
      }
    }
    forms.clear();
    gone = false;
    return left;
  }

  // The lock was taken away. WebKit also does this to a page it kept in its back/forward cache: when the place is free
  // and the store is as every form left it, nothing has happened and the forms go on. `refused`: it was never this
  // window's, and the answer that says so came late.
  async function lost(refused = false) {
    lock = null;
    gone = true;
    // WebKit takes the lock of a page that is going and still runs its script. What it asked for now would be held for
    // the page that comes after, which has no form to let it go by. One kept in the back/forward cache asks when back.
    if (away) await away;
    if (!refused) {
      taking = request({ ifAvailable: true }, SILENT_MS).finally(() => {
        taking = null;
      });
    }
    const again = !refused && (await taking);
    if (again) {
      const answers = await Promise.all([...forms].map((form) => Promise.resolve(form.of.untouched?.() ?? true).catch(() => false)));
      // With the last form closed meanwhile there is nothing to hold the place for.
      if (forms.size > 0 && answers.every(Boolean)) {
        gone = false;
        flush().catch(() => {});
        return;
      }
    }
    hint(!again);
    const mine = lock;
    lock = null;
    const left = putAway();
    if (mine !== null) giveBack(mine);
    // Free already: the notice would not be true, so nothing is said.
    if (left.length > 0 && !again) onLost(left);
  }

  // A Save under way ends, and every draft is written.
  async function wordsKept() {
    await Promise.all([...forms].map((form) => form.of.saving?.()));
    return (await flush()) === true;
  }

  // Another window asks. The words first, and once more for a Save or a key that came while they were written; only then
  // are the forms put away and the place let go.
  async function handOver({ id, at }) {
    if (lock === null || Date.now() - at > STALE_MS) return;
    post({ type: 'ack', id });
    let kept = false;
    try {
      kept = (await wordsKept()) && (await wordsKept());
    } catch {
      kept = false;
    }
    if (lock === null) return;
    if (!kept || Date.now() - at > CAP_MS) {
      post({ type: 'no', id });
      return;
    }
    const mine = lock;
    lock = null;
    const left = putAway();
    hint(true);
    if (left.length > 0) onLost(left);
    await Promise.race([Promise.allSettled(left.map((one) => one.done)), wait(SILENT_MS)]);
    mine.letGo();
  }

  function hear({ data }) {
    if (data === null || typeof data !== 'object') return;
    if (data.type === 'held' && lock === null) {
      hint(true);
      // Another window took it from a sleeper while this one was asking: that one can answer.
      for (const id of asked.keys()) post({ type: 'ask', id, at: Date.now() });
    }
    if (data.type === 'free') hint(false);
    if (typeof data.id !== 'string') return;
    if (data.type === 'ask' && Number.isFinite(data.at)) handOver(data);
    else if (data.type === 'ack' || data.type === 'no') asked.get(data.id)?.(data.type);
  }

  // The Shell's, on pagehide and pageshow.
  function leaving() {
    away ??= new Promise((resolve) => {
      comeBack = resolve;
    });
  }
  function back() {
    away = null;
    comeBack();
  }

  // Whether another window holds the place, asked of the lock list: for the hint, and to take a notice away.
  async function look() {
    try {
      const held = await listed();
      if (lock === null) hint(held.some((entry) => entry.name === PLACE));
    } catch {
      hint(false);
    }
  }

  return {
    takePlace,
    takeOver,
    look,
    leaving,
    back,
    seemsElsewhere: () => elsewhere,
    placeGone: () => gone,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // The Shell's: `writeAll` is flushAllKeptDrafts, `lostIt(left)` says what this window lost.
    connect({ channel: made, flush: writeAll, onLost: lostIt }) {
      channel = made;
      if (channel) channel.onmessage = hear;
      flush = writeAll;
      onLost = lostIt;
      look();
      return () => {
        if (channel) channel.onmessage = null;
        made?.close?.();
        channel = null;
      };
    },
  };
}

// This window's own.
export const editingPlace = createEditingPlace();
