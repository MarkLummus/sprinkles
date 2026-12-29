// Phase 17, plan 17-07 (research Pitfall 15, review K38): the failures a sync run must survive, made on
// demand. chaos(transport, plan) wraps a transport (the fake central store, or one that reaches it) and
// returns a transport of the same shape, (path, init) => Promise<Response>, that counts requests from 1 and
// does one thing to the Nth. Tests hand it to createClient({ transport }) and run a send or a pull.
//
// plan, every key optional (N is the request's number among all the requests this wrapper sees):
//   loseAnswer N    the Nth request reaches the store and the store applies it, and the caller gets a
//                   TypeError, as a connection lost on the way back does
//   offlineAt N     the Nth request throws a TypeError before the store sees it
//   signedOutAt N   the Nth and every later request answers an opaque redirect (a sign-in that ran out)
//   stoppedAt N     the Nth answers 503 with an HTML body, as Cloudflare's page for a request it stopped
//                   for CPU (Error 1102); the store does not see it
//   tooOldAt N      the Nth answers 426 (the store holds a newer data version), before the store sees it
//   updatingAt N    the Nth answers 503 { error: 'updating' }, before the store sees it
//   failFor         { test, landed }: a POST whose parsed changes test answers true for answers 500 failed, as
//                   the Worker does; with landed true the store receives it first. Both are read at each
//                   request, so a test can change its mind between them
//   slow ms         every answer waits ms after the store has applied the request (a send that stays
//                   Sending past 500 ms)
//   deliverTwiceAt N  the Nth request reaches the store and its answer is returned; the same request
//                   reaches the store again after the next request has been answered, and that second
//                   delivery's answer is kept in `redeliveries` (a send delivered twice after another write)
//   holdAt N        the Nth request is held and reaches the store only after the next request has been
//                   answered, and its caller then gets the store's answer (two sends out of order)
//
// The wrapper's own members:
//   requests       one { n, path, method, did } per request: did is passed, lost answer, offline,
//                  signed out, stopped, too old, updating, failed, held, delivered twice
//   redeliveries   one { n, response } per second delivery made
//   flush()        delivers a held or twice-delivered request now, without waiting for the next request,
//                  and resolves when every delivery has finished
//
// A request that is held or delivered twice is replayed with the path and init it was made with, so a
// POST's body must be text (the client's is), never a stream.

const HTML_STOPPED = '<!DOCTYPE html><html><head><title>Error 1102</title></head><body>Worker exceeded resource limits</body></html>';

function opaqueRedirect() {
  return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function chaos(transport, plan = {}) {
  const { loseAnswer, offlineAt, signedOutAt, stoppedAt, tooOldAt, updatingAt, failFor, slow, deliverTwiceAt, holdAt } = plan;
  let count = 0;
  const requests = [];
  const redeliveries = [];
  // Deliveries waiting for a request to be answered first: { run } each, run() delivers it.
  const deferred = [];
  const running = [];

  async function reply(response) {
    if (slow) await wait(slow);
    return response;
  }

  // Run what is waiting. Each delivery is started at once and tracked, so flush() can wait for all of them.
  function releaseDeferred() {
    while (deferred.length > 0) running.push(deferred.shift().run());
  }

  async function chaotic(path, init = {}) {
    count += 1;
    const n = count;
    const entry = { n, path, method: init.method ?? 'GET', did: 'passed' };
    requests.push(entry);

    // The request before this one was held or is to be delivered twice: it is delivered once this one has
    // been answered, whatever this one meets.
    const answerThen = async (make) => {
      const response = await make();
      releaseDeferred();
      return response;
    };

    if (offlineAt === n) {
      entry.did = 'offline';
      throw new TypeError('Failed to fetch');
    }
    if (signedOutAt !== undefined && n >= signedOutAt) {
      entry.did = 'signed out';
      return answerThen(() => reply(opaqueRedirect()));
    }
    if (stoppedAt === n) {
      entry.did = 'stopped';
      return answerThen(() => reply(new Response(HTML_STOPPED, { status: 503, headers: { 'Content-Type': 'text/html' } })));
    }
    if (tooOldAt === n) {
      entry.did = 'too old';
      return answerThen(() => reply(new Response(JSON.stringify({ error: 'update', dataVersion: 1e6 }), { status: 426, headers: { 'Content-Type': 'application/json' } })));
    }
    if (updatingAt === n) {
      entry.did = 'updating';
      return answerThen(() => reply(new Response(JSON.stringify({ error: 'updating' }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    }

    if (failFor && entry.method === 'POST' && failFor.test(JSON.parse(init.body).changes)) {
      entry.did = 'failed';
      if (failFor.landed) await transport(path, init);
      return answerThen(() => reply(new Response(JSON.stringify({ error: 'failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } })));
    }

    if (holdAt === n) {
      entry.did = 'held';
      return new Promise((resolve, reject) => {
        deferred.push({
          run: async () => {
            try {
              resolve(await reply(await transport(path, init)));
            } catch (error) {
              reject(error);
            }
          },
        });
      });
    }

    if (loseAnswer === n) {
      entry.did = 'lost answer';
      await answerThen(() => transport(path, init));
      throw new TypeError('Failed to fetch');
    }

    if (deliverTwiceAt === n) {
      entry.did = 'delivered twice';
      const response = await answerThen(async () => reply(await transport(path, init)));
      // Queued only now, so it is the answer to the next request that releases it.
      deferred.push({
        run: async () => {
          try {
            redeliveries.push({ n, response: await transport(path, init) });
          } catch (error) {
            redeliveries.push({ n, error });
          }
        },
      });
      return response;
    }
    return answerThen(async () => reply(await transport(path, init)));
  }

  chaotic.requests = requests;
  chaotic.redeliveries = redeliveries;
  chaotic.flush = async () => {
    releaseDeferred();
    await Promise.all(running);
  };
  return chaotic;
}
