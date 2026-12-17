// Tests for the pure deploy checks (Phase 14, plan 14-04). No git, Keychain or network.
import { describe, expect, it } from 'vitest';
import {
  MAIN_HOST,
  PLACEHOLDER_HTML,
  POLICY_MARKER,
  TEAM_HOST,
  bundleArgs,
  bundleEnv,
  childEnv,
  classifyOutside,
  deployConfigProblems,
  dirtyPaths,
  fingerprintsOf,
  holdsSecret,
  installedDrift,
  migrationsLeft,
  outsideTargets,
  scanDist,
  setupHint,
  stageDigest,
  stagedWorkerFiles,
  versionIdsFrom,
} from './deploy-checks.mjs';

const nul = (...entries) => entries.join('\0') + '\0';

describe('dirtyPaths', () => {
  it('lets an unstaged change under .impeccable/ and .planning/ pass, keeping the leading space of the first entry', () => {
    const out = nul(' M .impeccable/config.json', ' M .planning/state.json', '?? .planning/phases/x/.review-diagnostics/a');
    expect(out.startsWith(' M ')).toBe(true);
    expect(dirtyPaths(out)).toEqual([]);
  });

  it('reports an unstaged change under app/', () => {
    expect(dirtyPaths(nul(' M app/src/x.js'))).toEqual(['app/src/x.js']);
  });

  it('reports an untracked file under app/', () => {
    expect(dirtyPaths(nul('?? app/x.txt'))).toEqual(['app/x.txt']);
  });

  it('ignores only root folders: app/.impeccable/ still counts', () => {
    expect(dirtyPaths(nul('?? app/.impeccable/y'))).toEqual(['app/.impeccable/y']);
  });

  it('counts both paths of a rename: moving .planning/a to app/a reports app/a', () => {
    expect(dirtyPaths(nul('R  app/a', '.planning/a'))).toEqual(['app/a']);
  });

  it('reports the original path of a rename out of app/', () => {
    expect(dirtyPaths(nul('R  .planning/b', 'app/b'))).toEqual(['app/b']);
  });

  it('gives [] for no output', () => {
    expect(dirtyPaths('')).toEqual([]);
  });
});

describe("classifyOutside, kind 'main'", () => {
  const ctx = {
    kind: 'main',
    url: `https://${MAIN_HOST}/`,
    teamHost: TEAM_HOST,
    mainHost: MAIN_HOST,
    fingerprints: ['id="root"'],
  };
  const classify = (answer) => classifyOutside(answer, ctx);
  const toTeam = `https://${TEAM_HOST}/cdn-cgi/access/login/${MAIN_HOST}`;

  it('passes a 302 to the login on the team host over https', () => {
    expect(classify({ status: 302, location: toTeam }).ok).toBe(true);
  });

  it.each([
    ['a 200', { status: 200, body: '' }],
    ['a 401', { status: 401 }],
    ['a 403', { status: 403 }],
    ['a 429', { status: 429 }],
    ['a 503', { status: 503 }],
    ['a 302 to http on the team host', { status: 302, location: `http://${TEAM_HOST}/` }],
    ['a 302 to another host', { status: 302, location: 'https://example.invalid/login' }],
    ['a 302 with location null', { status: 302, location: null }],
    ['a 302 with a relative location', { status: 302, location: '/' }],
    ['a 302 with an unparsable location', { status: 302, location: 'http://[' }],
    ['a 302 to the team host that is a challenge', { status: 302, location: toTeam, mitigated: 'challenge' }],
    ['a connect timeout', { error: 'UND_ERR_CONNECT_TIMEOUT' }],
  ])('fails %s without throwing', (_name, answer) => {
    const verdict = classify(answer);
    expect(verdict.ok).toBe(false);
    expect(typeof verdict.why).toBe('string');
  });

  it('says "the login could not be proven" for every failure that is not the app answering', () => {
    for (const answer of [{ status: 403 }, { status: 302, location: null }, { error: 'ETIMEDOUT' }]) {
      const verdict = classify(answer);
      expect(verdict.appAnswered).toBe(false);
      expect(verdict.why).toContain('the login could not be proven');
    }
  });

  it('fails a body holding id="root" with appAnswered true, whatever the kind', () => {
    const verdict = classify({ status: 404, body: '<div id="root"></div>' });
    expect(verdict.ok).toBe(false);
    expect(verdict.appAnswered).toBe(true);
  });

  it('fails a 200 with appAnswered true', () => {
    expect(classify({ status: 200, body: '' }).appAnswered).toBe(true);
  });
});

describe('childEnv', () => {
  it('drops every CLOUDFLARE_ and CF_ key, sets the three keys and leaves the parent alone', () => {
    const parent = { PATH: '/usr/bin', CF_API_TOKEN: 'old', CLOUDFLARE_API_KEY: 'older', CLOUDFLARE_ZONE: 'z' };
    const env = childEnv(parent, { token: 'tok', accountId: 'acct' });
    expect(env.PATH).toBe('/usr/bin');
    expect(env.CF_API_TOKEN).toBeUndefined();
    expect(env.CLOUDFLARE_API_KEY).toBeUndefined();
    expect(env.CLOUDFLARE_ZONE).toBeUndefined();
    expect(env.CLOUDFLARE_API_TOKEN).toBe('tok');
    expect(env.CLOUDFLARE_ACCOUNT_ID).toBe('acct');
    expect(env.WRANGLER_SEND_METRICS).toBe('false');
    expect(parent).toEqual({ PATH: '/usr/bin', CF_API_TOKEN: 'old', CLOUDFLARE_API_KEY: 'older', CLOUDFLARE_ZONE: 'z' });
  });
});

describe('setupHint', () => {
  it('holds -U and ends with -w, so a retry updates and the secret is prompted', () => {
    const hint = setupHint('sprinkles-cloudflare-api-token');
    expect(hint).toContain(' -U ');
    expect(hint.endsWith(' -w')).toBe(true);
    expect(hint).toContain('sprinkles-cloudflare-api-token');
  });
});

const toLogin = `https://${TEAM_HOST}/cdn-cgi/access/login/${MAIN_HOST}`;
const addressOf = (kind) => ({
  kind,
  url: { http: `http://${MAIN_HOST}/`, www: `https://www.${MAIN_HOST}/` }[kind] ?? 'https://sprinkles.acct.workers.dev/',
  teamHost: TEAM_HOST,
  mainHost: MAIN_HOST,
  fingerprints: ['id="root"', '<title>Sprinkles</title>'],
});

describe("classifyOutside, kind 'http'", () => {
  const classify = (answer) => classifyOutside(answer, addressOf('http'));

  it.each([
    ['a 3xx to https on the main host', { status: 301, location: `https://${MAIN_HOST}/` }],
    ['a 3xx to https on the team host', { status: 302, location: toLogin }],
  ])('passes %s', (_name, answer) => {
    expect(classify(answer).ok).toBe(true);
  });

  it.each([
    ['a 2xx', { status: 200, body: '' }],
    ['a 3xx to http on the main host', { status: 301, location: `http://${MAIN_HOST}/x` }],
    ["a relative Location '/' (it resolves against the http request)", { status: 301, location: '/' }],
    ['a 3xx to another host', { status: 302, location: 'https://example.invalid/' }],
    ['a 403', { status: 403 }],
    ['a 503', { status: 503 }],
    ['ENOTFOUND (the main host must resolve)', { error: 'ENOTFOUND' }],
    ['a timeout', { error: 'TimeoutError' }],
  ])('fails %s without throwing', (_name, answer) => {
    const verdict = classify(answer);
    expect(verdict.ok).toBe(false);
    expect(typeof verdict.why).toBe('string');
  });
});

describe("classifyOutside, kind 'other'", () => {
  const classify = (answer) => classifyOutside(answer, addressOf('other'));

  it.each([
    ['no such host (ENOTFOUND)', { error: 'ENOTFOUND' }],
    ['a 404 without the app', { status: 404, body: 'not found' }],
    ['a 410 without the app', { status: 410, body: '' }],
    ['a 3xx to https on the team host', { status: 302, location: toLogin }],
  ])('passes %s', (_name, answer) => {
    expect(classify(answer).ok).toBe(true);
  });

  it.each([
    ['a 2xx', { status: 200, body: '' }],
    ['a fingerprint in a 404 body', { status: 404, body: '<div id="root"></div>' }],
    ['a 403 (Browser Integrity Check answers 1010 as a 403 before the Worker runs)', { status: 403 }],
    ['a 429', { status: 429 }],
    ['a 5xx', { status: 522 }],
    ["a mitigated value 'challenge'", { status: 404, mitigated: 'challenge' }],
    ['ECONNREFUSED', { error: 'ECONNREFUSED' }],
    ['a timeout', { error: 'UND_ERR_CONNECT_TIMEOUT' }],
    ['a 3xx to another host', { status: 302, location: 'https://example.invalid/' }],
    ['a 3xx to http on the team host', { status: 302, location: `http://${TEAM_HOST}/` }],
    ['a 3xx with no usable Location', { status: 302, location: null }],
  ])('fails %s without throwing', (_name, answer) => {
    expect(classify(answer).ok).toBe(false);
  });

  it('says "the login could not be proven" for every failure that is not the app answering', () => {
    for (const answer of [{ status: 403 }, { status: 429 }, { status: 522 }, { error: 'ECONNREFUSED' }, { status: 404, mitigated: 'challenge' }]) {
      const verdict = classify(answer);
      expect(verdict.appAnswered).toBe(false);
      expect(verdict.why).toContain('the login could not be proven');
    }
    expect(classify({ status: 200, body: '' }).appAnswered).toBe(true);
  });
});

describe("classifyOutside, kind 'www'", () => {
  const httpsWww = `https://www.${MAIN_HOST}/`;
  const httpWww = `http://www.${MAIN_HOST}/`;
  const classify = (answer) => classifyOutside(answer, addressOf('www'));
  const classifyHttp = (answer) => classifyOutside(answer, { ...addressOf('www'), url: httpWww });
  const apex = `https://${MAIN_HOST}/`;

  it.each([
    ['a 301 to the apex from https www', classify, { status: 301, location: apex }],
    ['a 301 to the apex from http www', classifyHttp, { status: 301, location: apex }],
    ['a 301 to https www from http www', classifyHttp, { status: 301, location: httpsWww }],
    ['a 302 to the login on the team host from https www', classify, { status: 302, location: toLogin }],
    ['a 301 to the login on the team host from http www', classifyHttp, { status: 301, location: toLogin }],
  ])('passes %s', (_name, run, answer) => {
    expect(run(answer).ok).toBe(true);
  });

  it.each([
    ['a 302 to the apex', classify, { status: 302, location: apex }],
    ['a 307 to the apex', classify, { status: 307, location: apex }],
    ['a 308 to the apex', classify, { status: 308, location: apex }],
    ['a 301 to another path on the apex', classify, { status: 301, location: `https://${MAIN_HOST}/x` }],
    ['a 301 to the apex with a query', classify, { status: 301, location: `https://${MAIN_HOST}/?a=1` }],
    ['a 301 to http on the apex', classify, { status: 301, location: `http://${MAIN_HOST}/` }],
    ['a 301 to another host', classify, { status: 301, location: 'https://example.invalid/' }],
    ['a 301 from https www to itself', classify, { status: 301, location: httpsWww }],
    ['a 301 from http www to http www', classifyHttp, { status: 301, location: httpWww }],
    ['a 302 from http www to https www', classifyHttp, { status: 302, location: httpsWww }],
    ['a relative Location', classify, { status: 301, location: '/' }],
    ['a 301 with no Location', classify, { status: 301, location: null }],
    ['a 403', classify, { status: 403 }],
    ["a mitigated value 'challenge'", classify, { status: 301, location: apex, mitigated: 'challenge' }],
    ['no such host (ENOTFOUND)', classify, { error: 'ENOTFOUND' }],
    ['a timeout', classify, { error: 'UND_ERR_CONNECT_TIMEOUT' }],
  ])('fails %s without throwing', (_name, run, answer) => {
    const verdict = run(answer);
    expect(verdict.ok).toBe(false);
    expect(typeof verdict.why).toBe('string');
  });

  it('says appAnswered for a 200 and for a fingerprint in a 404 body, from either www url', () => {
    for (const run of [classify, classifyHttp]) {
      expect(run({ status: 200, body: '' }).appAnswered).toBe(true);
      expect(run({ status: 404, body: '<div id="root"></div>' }).appAnswered).toBe(true);
    }
  });

  it(`names "expected a 301 to https://${MAIN_HOST}/" for every failure that is not the app answering`, () => {
    const answers = [
      { status: 302, location: apex },
      { status: 301, location: `https://${MAIN_HOST}/x` },
      { status: 301, location: httpsWww },
      { status: 403 },
      { status: 301, location: null },
      { status: 301, location: apex, mitigated: 'challenge' },
      { error: 'ENOTFOUND' },
      { error: 'UND_ERR_CONNECT_TIMEOUT' },
    ];
    for (const answer of answers) {
      const verdict = classify(answer);
      expect(verdict.ok).toBe(false);
      expect(verdict.appAnswered).toBe(false);
      expect(verdict.why).toContain(`expected a 301 to https://${MAIN_HOST}/`);
    }
  });
});

describe('outsideTargets', () => {
  const ids = Array.from({ length: 12 }, (_, i) => `${String(i).padStart(2, '0')}abcdef-0000`);

  it('lists the main URLs, http, both www addresses, workers.dev and one URL per version id (twelve as readily as two)', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: 'acct', versionIds: ids, assetPath: '/assets/index-abc.js' });
    // Plan 17-16 added /api/changes?after=0&limit=1 after /api/copy (K88).
    expect(targets.slice(0, 12)).toEqual([
      { url: `https://${MAIN_HOST}/`, kind: 'main' },
      { url: `https://${MAIN_HOST}/notebook/x`, kind: 'main' },
      { url: `https://${MAIN_HOST}/privacy`, kind: 'main' },
      { url: `https://${MAIN_HOST}/sw.js`, kind: 'main' },
      { url: `https://${MAIN_HOST}/manifest.webmanifest`, kind: 'main' },
      { url: `https://${MAIN_HOST}/api/state`, kind: 'main' },
      { url: `https://${MAIN_HOST}/api/copy?after=0&limit=1`, kind: 'main' },
      { url: `https://${MAIN_HOST}/api/changes?after=0&limit=1`, kind: 'main' },
      { url: `https://${MAIN_HOST}/assets/index-abc.js`, kind: 'main' },
      { url: `http://${MAIN_HOST}/`, kind: 'http' },
      { url: `https://www.${MAIN_HOST}/`, kind: 'www' },
      { url: `http://www.${MAIN_HOST}/`, kind: 'www' },
    ]);
    expect(targets[12]).toEqual({ url: 'https://sprinkles.acct.workers.dev/', kind: 'other' });
    expect(targets).toHaveLength(12 + 1 + 12);
    expect(targets[13]).toEqual({ url: 'https://00abcdef-sprinkles.acct.workers.dev/', kind: 'other' });
    expect(targets[24]).toEqual({ url: 'https://11abcdef-sprinkles.acct.workers.dev/', kind: 'other' });
  });

  it('with no versions listed still has the main, http, www and workers.dev addresses', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: 'acct', versionIds: [], assetPath: '/assets/a.js' });
    expect(targets.map((t) => t.kind)).toEqual(['main', 'main', 'main', 'main', 'main', 'main', 'main', 'main', 'main', 'http', 'www', 'www', 'other']);
  });

  it('with a null subdomain has the main, http and www addresses only', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: null, versionIds: ids, assetPath: '/assets/a.js' });
    expect(targets.map((t) => t.kind)).toEqual(['main', 'main', 'main', 'main', 'main', 'main', 'main', 'main', 'main', 'http', 'www', 'www']);
  });

  it('with no assetPath has eight main URLs, not nine: the worker, the manifest and the three data paths answer the login like the rest', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: null, versionIds: [], assetPath: undefined });
    expect(targets.filter((t) => t.kind === 'main')).toHaveLength(8);
    expect(targets.map((t) => t.url)).toContain(`https://${MAIN_HOST}/sw.js`);
    expect(targets.map((t) => t.url)).toContain(`https://${MAIN_HOST}/manifest.webmanifest`);
  });

  it('asks the login for the data API from outside: /api/state and /api/copy?after=0&limit=1, kind main (SIGN-02)', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: null, versionIds: [], assetPath: undefined });
    const asked = (url) => targets.some((t) => t.url === url && t.kind === 'main');
    expect(asked('https://sprinkl.es/api/state')).toBe(true);
    expect(asked('https://sprinkl.es/api/copy?after=0&limit=1')).toBe(true);
  });

  // Plan 17-16 added this address (K17, K88): the route that carries changes between devices answers a stranger with the login.
  it('asks the login for /api/changes?after=0&limit=1 from outside, kind main (plan 17-16)', () => {
    const targets = outsideTargets({ mainHost: MAIN_HOST, subdomain: null, versionIds: [], assetPath: undefined });
    expect(targets.some((t) => t.url === 'https://sprinkl.es/api/changes?after=0&limit=1' && t.kind === 'main')).toBe(true);
  });
});

describe('the data API outside the login', () => {
  const url = `https://${MAIN_HOST}/api/state`;
  const base = { kind: 'main', url, teamHost: TEAM_HOST, mainHost: MAIN_HOST };

  it("a Worker JSON 403 at /api/state is not the Access redirect: it fails, and the line names the login, not the app", () => {
    const verdict = classifyOutside({ status: 403, body: '{"error":"signin","reason":"missing"}' }, base);
    expect(verdict.ok).toBe(false);
    expect(verdict.appAnswered).toBe(false);
    expect(verdict.why).toContain('the login could not be proven');
  });

  it('a 200 at /api/state means the app answered', () => {
    const verdict = classifyOutside({ status: 200, body: '{"dataVersion":1}' }, base);
    expect(verdict.ok).toBe(false);
    expect(verdict.appAnswered).toBe(true);
  });

  it('a redirect to the team host passes', () => {
    const verdict = classifyOutside({ status: 302, location: `https://${TEAM_HOST}/cdn-cgi/access/login/${MAIN_HOST}` }, base);
    expect(verdict.ok).toBe(true);
  });
});

describe('deployConfigProblems', () => {
  const provisioned = () => ({
    name: 'sprinkles',
    d1_databases: [{ binding: 'DB', database_name: 'sprinkles', database_id: '3f1c2b7a-5d4e-4c8a-9b0f-1a2b3c4d5e6f', migrations_dir: 'worker/migrations' }],
    vars: { ACCESS_TEAM_DOMAIN: TEAM_HOST, ACCESS_AUD: 'a1'.repeat(32) },
  });

  it('a provisioned config has no problem', () => {
    expect(deployConfigProblems(provisioned())).toEqual([]);
  });

  it('the all-zero database_id is the placeholder, named as such', () => {
    const config = provisioned();
    config.d1_databases[0].database_id = '00000000-0000-0000-0000-000000000000';
    const problems = deployConfigProblems(config);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('placeholder');
  });

  it.each([['not-a-uuid'], [''], [42]])('a database_id of %j is one problem', (id) => {
    const config = provisioned();
    config.d1_databases[0].database_id = id;
    expect(deployConfigProblems(config)).toHaveLength(1);
  });

  it('a missing d1_databases is one problem', () => {
    const config = provisioned();
    delete config.d1_databases;
    expect(deployConfigProblems(config)).toHaveLength(1);
    config.d1_databases = [];
    expect(deployConfigProblems(config)).toHaveLength(1);
  });

  it.each([['0'.repeat(64)], ['A1'.repeat(32)], ['a1'.repeat(31)], ['a1'.repeat(33)], ['g1'.repeat(32)], [undefined]])('an ACCESS_AUD of %j is one problem', (aud) => {
    const config = provisioned();
    config.vars.ACCESS_AUD = aud;
    expect(deployConfigProblems(config)).toHaveLength(1);
  });

  it('all zeros is named as the placeholder', () => {
    const config = provisioned();
    config.vars.ACCESS_AUD = '0'.repeat(64);
    expect(deployConfigProblems(config)[0]).toContain('placeholder');
  });

  it.each([['example.cloudflareaccess.com'], [undefined]])('an ACCESS_TEAM_DOMAIN of %j is one problem', (domain) => {
    const config = provisioned();
    config.vars.ACCESS_TEAM_DOMAIN = domain;
    expect(deployConfigProblems(config)).toHaveLength(1);
  });

  it('no vars at all is two problems, and a config that is not an object does not throw', () => {
    const config = provisioned();
    delete config.vars;
    expect(deployConfigProblems(config)).toHaveLength(2);
    expect(deployConfigProblems(null).length).toBeGreaterThan(0);
  });
});

describe('versionIdsFrom', () => {
  it('gives the ids of an array of objects with a string id', () => {
    expect(versionIdsFrom(JSON.stringify([{ id: 'a1' }, { id: 'b2', extra: 1 }]))).toEqual(['a1', 'b2']);
    const twelve = Array.from({ length: 12 }, (_, i) => ({ id: `id${i}` }));
    expect(versionIdsFrom(JSON.stringify(twelve))).toHaveLength(12);
  });

  it('gives [] for an empty array', () => {
    expect(versionIdsFrom('[]')).toEqual([]);
  });

  it.each([
    ['an object', '{"id":"a"}'],
    ['an element with no id', '[{"name":"a"}]'],
    ['an element with a numeric id', '[{"id":7}]'],
    ['invalid JSON', 'not json'],
  ])('throws on %s', (_name, input) => {
    expect(() => versionIdsFrom(input)).toThrow();
  });
});

describe('fingerprintsOf', () => {
  it('holds id="root", the title and every /assets/ path the page names', () => {
    const html = '<title>Sprinkles</title><div id="root"></div><script src="/assets/index-a.js"></script><link href="/assets/index-a.css">';
    expect(fingerprintsOf(html)).toEqual(['id="root"', '<title>Sprinkles</title>', '/assets/index-a.js', '/assets/index-a.css']);
  });
});

describe('scanDist', () => {
  const html = '<!doctype html><title>Sprinkles</title><div id="root"></div><script type="module" src="/assets/index-a.js"></script><link rel="stylesheet" href="/assets/index-a.css">';
  const clean = () => ({
    indexHtml: html,
    requirePolicy: true,
    files: [
      { name: 'index.html', text: html },
      { name: 'assets/index-a.js', text: `x="${POLICY_MARKER}"` },
      { name: 'assets/index-a.css', text: 'a{background:url(/fonts/a.woff2)}' },
    ],
  });
  const withFile = (name, text) => {
    const input = clean();
    input.files = input.files.map((f) => (f.name === name ? { name, text } : f));
    return input;
  };

  it('reports nothing for a clean fixture', () => {
    expect(scanDist(clean())).toEqual([]);
  });

  it.each([
    ['a script src holding a scheme', '<script src="https://cdn.example/a.js"></script>'],
    ['a link href starting //', '<link href="//cdn.example/a.css">'],
  ])('reports %s in index.html', (_name, extra) => {
    const input = clean();
    input.indexHtml = html + extra;
    expect(scanDist(input).length).toBeGreaterThan(0);
  });

  it('reports a CSS url( holding a scheme or starting //', () => {
    expect(scanDist(withFile('assets/index-a.css', 'a{background:url(https://x.example/a.png)}')).length).toBeGreaterThan(0);
    expect(scanDist(withFile('assets/index-a.css', "a{background:url('//x.example/a.png')}")).length).toBeGreaterThan(0);
  });

  it('reports any @import', () => {
    expect(scanDist(withFile('assets/index-a.css', '@import "a.css";')).length).toBeGreaterThan(0);
  });

  it('reports an /assets/ path index.html names that is not in the file list', () => {
    const input = clean();
    input.files = input.files.filter((f) => f.name !== 'assets/index-a.css');
    expect(scanDist(input).join('\n')).toContain('/assets/index-a.css');
  });

  it('with requirePolicy, reports a build without the policy sentence in a .js file', () => {
    expect(scanDist(withFile('assets/index-a.js', 'x=1')).join('\n')).toContain('policy');
    const noPolicyOk = withFile('assets/index-a.js', 'x=1');
    noPolicyOk.requirePolicy = false;
    expect(scanDist(noPolicyOk)).toEqual([]);
  });

  it('does not take the sentence in a CSS file for the policy page', () => {
    const input = withFile('assets/index-a.js', 'x=1');
    input.files = input.files.map((f) => (f.name === 'assets/index-a.css' ? { name: f.name, text: `/* ${POLICY_MARKER} */` } : f));
    expect(scanDist(input).join('\n')).toContain('policy');
  });

  it('reports any file holding the literal CLOUDFLARE_API_TOKEN', () => {
    expect(scanDist(withFile('assets/index-a.js', `${POLICY_MARKER} CLOUDFLARE_API_TOKEN`)).length).toBeGreaterThan(0);
  });

  describe('requireWorker (Phase 15): the build holds the worker and precaches the page and every asset it names', () => {
    // The precache list as the build writes it (read from a real build): JSON with quoted keys, urls without a leading slash.
    const precache = (...names) => `var o=[${names.map((n) => `{"revision":null,"url":"${n}"}`).join(',')}];`;
    const FULL = precache('index.html', 'assets/index-a.js', 'assets/index-a.css');
    const withWorker = (swText, indexHtml = html) => {
      const input = clean();
      input.requireWorker = true;
      input.indexHtml = indexHtml;
      input.files = [...input.files.map((f) => (f.name === 'index.html' ? { name: f.name, text: indexHtml } : f)), { name: 'sw.js', text: swText }];
      return input;
    };

    it('reports nothing when sw.js precaches index.html and the script and stylesheet index.html names', () => {
      expect(scanDist(withWorker(FULL))).toEqual([]);
    });

    it('reports a build with no sw.js', () => {
      const input = clean();
      input.requireWorker = true;
      expect(scanDist(input)).toEqual(["the build has no sw.js; Phase 15's worker is missing"]);
    });

    it('reports an sw.js that does not precache index.html', () => {
      expect(scanDist(withWorker(precache('assets/index-a.js', 'assets/index-a.css')))).toEqual(['sw.js does not precache index.html']);
    });

    it('reports an sw.js that does not precache a script or a stylesheet index.html names', () => {
      expect(scanDist(withWorker(precache('index.html', 'assets/index-a.css')))).toEqual(['sw.js does not precache assets/index-a.js']);
      expect(scanDist(withWorker(precache('index.html', 'assets/index-a.js')))).toEqual(['sw.js does not precache assets/index-a.css']);
    });

    it('reports a modulepreload link sw.js does not name', () => {
      const indexHtml = `${html}<link rel="modulepreload" href="/assets/chunk-x.js">`;
      const input = withWorker(FULL, indexHtml);
      input.files.push({ name: 'assets/chunk-x.js', text: 'y=1' });
      expect(scanDist(input)).toEqual(['sw.js does not precache assets/chunk-x.js']);
      input.files = input.files.map((f) => (f.name === 'sw.js' ? { name: 'sw.js', text: precache('index.html', 'assets/index-a.js', 'assets/index-a.css', 'assets/chunk-x.js') } : f));
      expect(scanDist(input)).toEqual([]);
    });

    it('does not take a longer name for the shorter one', () => {
      expect(scanDist(withWorker(precache('index.html', 'assets/index-a.js.map', 'assets/index-a.css')))).toEqual(['sw.js does not precache assets/index-a.js']);
    });

    it('with requireWorker false (the placeholder) none of it is checked', () => {
      const input = clean();
      input.requireWorker = false;
      expect(scanDist(input)).toEqual([]);
      expect(scanDist(clean())).toEqual([]);
    });
  });
});

describe('holdsSecret', () => {
  const files = [
    { name: 'index.html', text: '<div></div>' },
    { name: 'assets/a.js', text: 'k="SECRET-VALUE-1"' },
  ];

  it('names a file holding a secret and never returns the value', () => {
    const hits = holdsSecret(files, ['SECRET-VALUE-1', 'other']);
    expect(hits).toEqual(['assets/a.js']);
    expect(JSON.stringify(hits)).not.toContain('SECRET-VALUE-1');
  });

  it('names none for a clean set', () => {
    expect(holdsSecret(files, ['not-there'])).toEqual([]);
  });

  it('ignores an empty secret', () => {
    expect(holdsSecret(files, [''])).toEqual([]);
  });
});

describe('PLACEHOLDER_HTML', () => {
  it('is a complete document under 1 KB', () => {
    expect(PLACEHOLDER_HTML.toLowerCase().startsWith('<!doctype html>')).toBe(true);
    expect(PLACEHOLDER_HTML).toContain('</html>');
    expect(Buffer.byteLength(PLACEHOLDER_HTML)).toBeLessThan(1024);
  });

  it('holds no fingerprint of the app, no script and no address', () => {
    for (const fingerprint of fingerprintsOf(PLACEHOLDER_HTML)) expect(PLACEHOLDER_HTML).not.toContain(fingerprint);
    expect(PLACEHOLDER_HTML).not.toContain('id="root"');
    expect(PLACEHOLDER_HTML).not.toContain('<title>Sprinkles</title>');
    expect(PLACEHOLDER_HTML.toLowerCase()).not.toContain('<script');
    expect(PLACEHOLDER_HTML).not.toContain('http');
    expect(PLACEHOLDER_HTML).not.toContain('//');
  });

  it('a dist holding only it passes scanDist with the policy check off', () => {
    const files = [{ name: 'index.html', text: PLACEHOLDER_HTML }];
    expect(scanDist({ indexHtml: PLACEHOLDER_HTML, files, requirePolicy: false })).toEqual([]);
  });
});

describe('stageDigest', () => {
  const a = { name: 'wrangler.jsonc', bytes: Buffer.from('{}') };
  const b = { name: 'worker/index.js', bytes: Buffer.from('export default {}') };
  const c = { name: 'dist/index.html', bytes: Buffer.from('<p>x</p>') };

  it('is a sha256 hex string', () => {
    expect(stageDigest([a, b, c])).toMatch(/^[0-9a-f]{64}$/);
  });

  it('gives the same digest for the same entries in another order', () => {
    expect(stageDigest([c, a, b])).toBe(stageDigest([a, b, c]));
  });

  it('changes when one byte changes', () => {
    const changed = { ...c, bytes: Buffer.from('<p>y</p>') };
    expect(stageDigest([a, b, changed])).not.toBe(stageDigest([a, b, c]));
  });

  it('changes when a file is renamed', () => {
    expect(stageDigest([a, b, { ...c, name: 'dist/other.html' }])).not.toBe(stageDigest([a, b, c]));
  });

  it('changes when a file is added', () => {
    expect(stageDigest([a, b, c, { name: 'dist/extra.txt', bytes: Buffer.from('') }])).not.toBe(stageDigest([a, b, c]));
  });

  it('does not confuse where one name ends and its bytes begin', () => {
    const one = [{ name: 'ab', bytes: Buffer.from('c') }];
    const two = [{ name: 'a', bytes: Buffer.from('bc') }];
    expect(stageDigest(one)).not.toBe(stageDigest(two));
  });
});

describe('stagedWorkerFiles (Phase 16: the Worker is a folder)', () => {
  const listed = [
    'app/worker/index.js',
    'app/worker/api.js',
    'app/worker/auth.js',
    'app/worker/seed.generated.js',
    'app/worker/migrations/0001_central.sql',
    'app/worker/index.test.js',
    'app/worker/api.workers.test.js',
    'app/worker/test-setup.js',
    'app/worker-dev/index.js',
    'app/src/main.jsx',
  ];

  it('keeps the Worker and its migrations, relative to app/', () => {
    expect(stagedWorkerFiles(listed)).toEqual([
      'worker/index.js',
      'worker/api.js',
      'worker/auth.js',
      'worker/seed.generated.js',
      'worker/migrations/0001_central.sql',
    ]);
  });

  it('drops tests, the test setup, app/worker-dev and anything outside app/worker', () => {
    const kept = stagedWorkerFiles(listed);
    for (const name of ['worker/index.test.js', 'worker/api.workers.test.js', 'worker/test-setup.js', 'worker-dev/index.js', 'src/main.jsx']) {
      expect(kept).not.toContain(name);
    }
  });

  it('gives [] for no paths', () => {
    expect(stagedWorkerFiles([])).toEqual([]);
  });
});

describe('bundleArgs and bundleEnv', () => {
  it('bundleArgs is a dry run with the bundle folder of the stage', () => {
    const args = bundleArgs('/stage');
    expect(args.slice(0, 2)).toEqual(['deploy', '--dry-run']);
    expect(args).toContain('--outdir');
    expect(args[args.indexOf('--outdir') + 1]).toBe('/stage/bundle');
  });

  it('bundleEnv drops every CLOUDFLARE_ and CF_ variable and turns metrics off, without touching the parent', () => {
    const parent = { PATH: '/usr/bin', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ACCOUNT_ID: 'a', CF_API_KEY: 'k', CF_ANYTHING: 'x', HOME: '/h' };
    const env = bundleEnv(parent);
    expect(env).toEqual({ PATH: '/usr/bin', HOME: '/h', WRANGLER_SEND_METRICS: 'false' });
    expect(parent.CLOUDFLARE_API_TOKEN).toBe('t');
  });
});

describe('migrationsLeft', () => {
  it("answers 'none' for wrangler's no-migrations line", () => {
    expect(migrationsLeft('Resource location: local\n\n\u2705 No migrations to apply!\n')).toBe('none');
  });

  it("answers 'some' when wrangler lists migrations to be applied", () => {
    expect(migrationsLeft('Migrations to be applied:\n\u250c\u2500 name\n0001_central.sql')).toBe('some');
  });

  it.each([[''], ['changed wording: nothing left'], [undefined], [null]])("answers 'unknown' for %j", (output) => {
    expect(migrationsLeft(output)).toBe('unknown');
  });

  it("answers 'unknown' for the words without their punctuation", () => {
    expect(migrationsLeft('No migrations to apply')).toBe('unknown');
    expect(migrationsLeft('Migrations to be applied')).toBe('unknown');
  });
});

describe('installedDrift (PACKAGES, review K19)', () => {
  const pkg = { dependencies: { idb: '8.0.3', jose: '6.2.18' }, devDependencies: { vitest: '5.0.0' } };
  const lock = { packages: { 'node_modules/idb': { version: '8.0.3' }, 'node_modules/jose': { version: '6.2.18' }, 'node_modules/vitest': { version: '5.0.0' } } };

  it('is [] when every dependency is installed at its locked version', () => {
    expect(installedDrift(pkg, lock, (name) => lock.packages[`node_modules/${name}`].version)).toEqual([]);
  });

  it('names a dependency installed at another version', () => {
    expect(installedDrift(pkg, lock, (name) => (name === 'jose' ? '6.2.17' : '8.0.3'))).toEqual(['jose']);
  });

  it('names a dependency that is not installed', () => {
    expect(installedDrift(pkg, lock, (name) => (name === 'jose' ? undefined : '8.0.3'))).toEqual(['jose']);
  });

  it('names a dependency the lockfile does not hold', () => {
    expect(installedDrift(pkg, { packages: {} }, () => '1.0.0')).toEqual(['idb', 'jose']);
  });

  it('reads no devDependency', () => {
    const seen = [];
    installedDrift(pkg, lock, (name) => { seen.push(name); return lock.packages[`node_modules/${name}`].version; });
    expect(seen).toEqual(['idb', 'jose']);
  });
});
