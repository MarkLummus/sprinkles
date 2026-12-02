// Tests for the pure deploy checks (Phase 14, plan 14-04). No git, Keychain or network.
import { describe, expect, it } from 'vitest';
import { MAIN_HOST, TEAM_HOST, childEnv, classifyOutside, dirtyPaths, setupHint } from './deploy-checks.mjs';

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
