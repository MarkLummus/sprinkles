// Tests for the spike's device probe page (Phase 15, plan 15-02). The page is read as text, its
// inline script is compiled, and it is run against a fake window, document, navigator and fetch so
// the results it would copy can be read. Node environment, no DOM.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HTML = fs.readFileSync(fileURLToPath(new URL('./probe.html', import.meta.url)), 'utf8');
const scripts = [...HTML.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
const SCRIPT = scripts.join('\n');

const BUTTONS = ['Read again', 'Ask to keep storage', 'Register worker', 'Check for update', 'Ping', 'Read manifest', 'Copy results'];

// The only top-level fields the copied results may hold: the readings the plan names, the page's own
// time readings and the host name.
const ALLOWED_FIELDS = [
  'time', 'host', 'standalone', 'displayModeStandalone', 'userAgent', 'platform', 'maxTouchPoints', 'vendor',
  'storage', 'persistAsk', 'worker', 'register', 'update', 'pings', 'manifest', 'visibility',
];

// A fake page: elements keep their click handlers; `click(page, label)` below presses one and waits for it.
function boot({ navigator: nav = {}, fetchImpl = async () => ({ type: 'basic', status: 200, redirected: false, headers: { get: () => null } }) } = {}) {
  const elements = {};
  const documentHandlers = {};
  const fetches = [];
  const selected = [];
  const el = (id) => {
    if (!elements[id]) {
      const handlers = {};
      elements[id] = { id, textContent: '', handlers, addEventListener: (type, fn) => { handlers[type] = fn; } };
    }
    return elements[id];
  };
  const document = {
    visibilityState: 'visible',
    getElementById: el,
    addEventListener: (type, fn) => { documentHandlers[type] = fn; },
    createRange: () => ({ selectNodeContents: (node) => selected.push(node.id) }),
  };
  const window = {
    matchMedia: (q) => ({ matches: q === '(display-mode: standalone)' }),
    getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
  };
  const navigator = { userAgent: 'UA', platform: 'Plat', maxTouchPoints: 5, vendor: 'Vend', ...nav };
  const location = { host: 'try.sprinkl.es' };
  const fetch = async (url, init) => {
    fetches.push({ url, init });
    return fetchImpl(url, init);
  };
  new Function('window', 'document', 'navigator', 'location', 'fetch', SCRIPT)(window, document, navigator, location, fetch);
  const out = () => JSON.parse(el('out').textContent);
  return { el, out, fetches, selected, documentHandlers, document, navigator };
}

// Maps each button's visible label to its id, so a test presses "Ping" and not an id.
const BUTTON_ID = Object.fromEntries(
  [...HTML.matchAll(/<button\b[^>]*\bid="([^"]+)"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[2].trim(), m[1]]),
);
const click = async (page, label) => page.el(BUTTON_ID[label]).handlers.click();
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('probe.html as text', () => {
  it('has one inline script and it parses', () => {
    expect(scripts).toHaveLength(1);
    expect(() => new Function('window', 'document', 'navigator', 'location', 'fetch', SCRIPT)).not.toThrow();
  });

  it('is one unstyled page: no stylesheet, no style, no external file', () => {
    expect(HTML).not.toMatch(/<link\b/i);
    expect(HTML).not.toMatch(/<style\b/i);
    expect(HTML).not.toMatch(/\bsrc\s*=/i);
    expect(HTML).toContain('<title>Sprinkles spike probe</title>');
  });

  it('names no http:// or https:// address and no host', () => {
    expect(HTML).not.toMatch(/https?:\/\//i);
    expect(HTML).not.toMatch(/sprinkl\.es/i);
    expect(HTML).not.toMatch(/workers\.dev/i);
  });

  it('every fetch and register call is to a path on its own origin', () => {
    const calls = [...SCRIPT.matchAll(/\b(fetch|register)\(\s*([^,)]*)/g)].filter((m) => m[1] === 'register' || /^\s*['"`/]/.test(m[2]) || /url/.test(m[2]));
    expect(calls.length).toBeGreaterThanOrEqual(3);
    expect(SCRIPT).toMatch(/fetch\(\s*'\/api\/ping'/);
    expect(SCRIPT).toMatch(/register\(\s*'\/sw\.js'/);
    expect(SCRIPT).toMatch(/'\/manifest\.webmanifest\?probe='/);
    for (const [, , arg] of calls) expect(arg.trim()).toMatch(/^('\/|url\b)/);
  });

  it('reads the manifest with a query the precache cannot match, and does not follow redirects', () => {
    expect(SCRIPT).toMatch(/manifest\.webmanifest\?probe=['"]\s*\+\s*Date\.now\(\)/);
    expect(SCRIPT.match(/redirect: 'manual'/g).length).toBeGreaterThanOrEqual(2);
    expect(SCRIPT).toContain("credentials: 'include'");
    expect(SCRIPT).toContain("cache: 'no-store'");
  });

  it('reads no cookie and none of the app\'s stores', () => {
    for (const forbidden of ['document.cookie', 'indexedDB', 'localStorage', 'sessionStorage', 'caches.', 'caches[', 'XMLHttpRequest', 'sendBeacon', 'WebSocket']) {
      expect(SCRIPT).not.toContain(forbidden);
    }
  });

  it.each(BUTTONS)('has a plain button "%s" with type="button" and tabindex="0"', (label) => {
    const tag = [...HTML.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].find((m) => m[2].trim() === label);
    expect(tag, label).toBeDefined();
    expect(tag[1]).toMatch(/\btype="button"/);
    expect(tag[1]).toMatch(/\btabindex="0"/);
  });

  it('has no other button', () => {
    expect([...HTML.matchAll(/<button\b/g)]).toHaveLength(BUTTONS.length);
  });

  it('appends each Ping to a list and logs visibilitychange', () => {
    expect(SCRIPT).toMatch(/pings\.push\(/);
    // The list is created empty once; no press assigns it again.
    expect(SCRIPT.match(/\bpings\s*[:=]/g)).toHaveLength(1);
    expect(SCRIPT).toContain("addEventListener('visibilitychange'");
  });
});

describe('probe.html run against a fake page', () => {
  it('on load it reads the device and the storage and worker state', async () => {
    const page = boot({
      navigator: {
        standalone: true,
        storage: { persisted: async () => false },
        serviceWorker: { controller: null, getRegistration: async () => ({ scope: '/', active: { state: 'activated' }, waiting: null, installing: null }) },
      },
    });
    await settle();
    const r = page.out();
    expect(r.host).toBe('try.sprinkl.es');
    expect(r.standalone).toBe(true);
    expect(r.displayModeStandalone).toBe(true);
    expect(r.userAgent).toBe('UA');
    expect(r.platform).toBe('Plat');
    expect(r.maxTouchPoints).toBe(5);
    expect(r.vendor).toBe('Vend');
    expect(r.storage).toEqual({ present: true, persisted: false });
    expect(r.worker).toEqual({ present: true, controller: false, registration: { scope: '/', active: 'activated', waiting: null, installing: null } });
    expect(new Date(r.time).toString()).not.toBe('Invalid Date');
  });

  it('copes with a browser that has no storage or worker support', async () => {
    const page = boot();
    await settle();
    const r = page.out();
    expect(r.storage).toEqual({ present: false });
    expect(r.worker).toEqual({ present: false });
    expect(r.standalone).toBeNull();
  });

  it('each Ping appends its type and status, or the error name, and never overwrites an earlier one', async () => {
    let n = 0;
    const page = boot({
      fetchImpl: async () => {
        n += 1;
        if (n === 2) throw new TypeError('Load failed');
        return { type: 'opaqueredirect', status: 0, redirected: false, headers: { get: () => null } };
      },
    });
    await settle();
    await click(page, 'Ping');
    await click(page, 'Ping');
    await click(page, 'Ping');
    const { pings } = page.out();
    expect(pings).toHaveLength(3);
    expect(pings[0]).toMatchObject({ type: 'opaqueredirect', status: 0, redirected: false });
    expect(pings[1].error).toEqual({ name: 'TypeError', message: 'Load failed' });
    expect(pings[2].type).toBe('opaqueredirect');
    for (const p of pings) expect(typeof p.time).toBe('string');
    expect(page.fetches[0].url).toBe('/api/ping');
    expect(page.fetches[0].init).toEqual({ redirect: 'manual', cache: 'no-store' });
  });

  it('Read manifest asks the network with a fresh query and records type, status, content type and whether a worker controlled the page', async () => {
    const page = boot({
      navigator: { serviceWorker: { controller: {}, getRegistration: async () => undefined } },
      fetchImpl: async () => ({ type: 'basic', status: 200, redirected: false, headers: { get: (h) => (h === 'content-type' ? 'application/manifest+json' : null) } }),
    });
    await settle();
    await click(page, 'Read manifest');
    expect(page.fetches[0].url).toMatch(/^\/manifest\.webmanifest\?probe=\d+$/);
    expect(page.fetches[0].init).toEqual({ credentials: 'include', cache: 'no-store', redirect: 'manual' });
    expect(page.out().manifest).toMatchObject({ type: 'basic', status: 200, contentType: 'application/manifest+json', controlled: true });
  });

  it('Register worker registers /sw.js at scope /, waits for ready, and reads again', async () => {
    const calls = [];
    const active = { state: 'activated' };
    const page = boot({
      navigator: {
        serviceWorker: {
          controller: null,
          register: async (url, opts) => { calls.push([url, opts]); },
          ready: Promise.resolve({ active }),
          getRegistration: async () => ({ scope: '/', active, waiting: null, installing: null }),
        },
      },
    });
    await settle();
    await click(page, 'Register worker');
    expect(calls).toEqual([['/sw.js', { scope: '/' }]]);
    const r = page.out();
    expect(r.register).toMatchObject({ outcome: 'registered', state: 'activated' });
    expect(r.worker.registration.active).toBe('activated');
  });

  it('Register worker records an error by name and message', async () => {
    const page = boot({
      navigator: { serviceWorker: { controller: null, register: async () => { throw new TypeError('bad script'); }, ready: new Promise(() => {}), getRegistration: async () => undefined } },
    });
    await settle();
    await click(page, 'Register worker');
    expect(page.out().register).toMatchObject({ outcome: 'error', error: { name: 'TypeError', message: 'bad script' } });
  });

  it('Check for update records resolved, or the error name and message', async () => {
    let fail = false;
    const reg = { scope: '/', active: { state: 'activated' }, waiting: null, installing: null, update: async () => { if (fail) throw new TypeError('offline'); } };
    const page = boot({ navigator: { serviceWorker: { controller: null, getRegistration: async () => reg } } });
    await settle();
    await click(page, 'Check for update');
    expect(page.out().update).toMatchObject({ result: 'resolved' });
    fail = true;
    await click(page, 'Check for update');
    expect(page.out().update).toMatchObject({ result: 'error', error: { name: 'TypeError', message: 'offline' } });
  });

  it('Ask to keep storage records persisted() before and after persist()', async () => {
    let kept = false;
    const page = boot({ navigator: { storage: { persisted: async () => kept, persist: async () => { kept = true; return true; } } } });
    await settle();
    await click(page, 'Ask to keep storage');
    expect(page.out().persistAsk).toMatchObject({ before: false, answer: true, after: true });
    expect(page.out().storage.persisted).toBe(true);
  });

  it('visibilitychange appends the state with its time', async () => {
    const page = boot();
    await settle();
    page.document.visibilityState = 'hidden';
    page.documentHandlers.visibilitychange();
    page.document.visibilityState = 'visible';
    page.documentHandlers.visibilitychange();
    expect(page.out().visibility.map((v) => v.state)).toEqual(['hidden', 'visible']);
  });

  it('Copy results writes exactly the JSON on screen, and selects the text when the clipboard throws', async () => {
    const written = [];
    const page = boot({ navigator: { clipboard: { writeText: async (t) => { written.push(t); } } } });
    await settle();
    await click(page, 'Copy results');
    expect(written).toEqual([page.el('out').textContent]);

    const refused = boot({ navigator: { clipboard: { writeText: async () => { throw new Error('denied'); } } } });
    await settle();
    await click(refused, 'Copy results');
    expect(refused.selected).toEqual(['out']);
  });

  it('holds only the allowed fields, and nothing that looks like a secret, an account or an address off its own origin', async () => {
    const page = boot({
      navigator: { standalone: false, storage: { persisted: async () => false, persist: async () => false }, serviceWorker: { controller: null, getRegistration: async () => undefined } },
    });
    await settle();
    await click(page, 'Ping');
    await click(page, 'Read manifest');
    await click(page, 'Ask to keep storage');
    const r = page.out();
    for (const key of Object.keys(r)) expect(ALLOWED_FIELDS).toContain(key);
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/https?:\/\//);
    expect(text).not.toMatch(/token|cookie|email|account/i);
  });
});
