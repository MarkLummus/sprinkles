// Tests for the spike host's deploy command (Phase 15, plan 15-02). Reads files only; the full run
// through runDeploy with the spike's site is in deploy.test.mjs.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isAppRoute } from '../sw/routes.js';
import { outsideTargets } from './deploy-checks.mjs';
import { SPIKE_HOST, SPIKE_SITE } from './deploy-spike.mjs';

const APP = fileURLToPath(new URL('..', import.meta.url));
const readJsonc = (file) =>
  JSON.parse(fs.readFileSync(`${APP}${file}`, 'utf8').replace(/^[ \t]*\/\/.*$/gm, ''));

describe('the spike site', () => {
  it('is pinned: its host, Worker, command, Keychain item, config, probe and paths', () => {
    expect(SPIKE_HOST).toBe('try.sprinkl.es');
    expect(SPIKE_SITE).toEqual({
      configFile: 'wrangler.spike.jsonc',
      workerName: 'sprinkles-spike',
      command: 'node app/scripts/deploy-spike.mjs',
      keychainToken: 'sprinkles-spike-cloudflare-api-token',
      www: false,
      extraPaths: ['/assets/probe'],
      extraDist: [{ from: 'app/spike/probe.html', to: 'assets/probe.html' }],
    });
  });

  it('never names the production host, Worker or Keychain item', () => {
    expect(JSON.stringify(SPIKE_SITE)).not.toContain('"sprinkles"');
    expect(SPIKE_SITE.keychainToken).not.toBe('sprinkles-cloudflare-api-token');
    expect(SPIKE_HOST).not.toBe('sprinkl.es');
  });

  it('its config equals the production config except name and routes', () => {
    const production = readJsonc('wrangler.jsonc');
    const spike = readJsonc('wrangler.spike.jsonc');
    expect(spike.name).toBe('sprinkles-spike');
    expect(spike.routes).toEqual([{ pattern: 'try.sprinkl.es', custom_domain: true }]);
    const { name: _a, routes: _b, ...productionRest } = production;
    const { name: _c, routes: _d, ...spikeRest } = spike;
    expect(spikeRest).toEqual(productionRest);
    expect(spike.workers_dev).toBe(false);
    expect(spike.preview_urls).toBe(false);
  });
});

describe('the spike outside check', () => {
  const targets = outsideTargets({
    mainHost: SPIKE_HOST,
    subdomain: 'acct',
    versionIds: ['abcdef0123456789'],
    assetPath: '/assets/index-abc.js',
    workerName: SPIKE_SITE.workerName,
    www: SPIKE_SITE.www,
    extraPaths: SPIKE_SITE.extraPaths,
  });

  it('has no www target (that host has no record and sits outside the certificate)', () => {
    expect(targets.filter((t) => t.kind === 'www')).toEqual([]);
    expect(targets.some((t) => t.url.includes('www.'))).toBe(false);
  });

  it('names the spike Worker in the workers.dev addresses, never the production one', () => {
    const other = targets.filter((t) => t.kind === 'other').map((t) => t.url);
    expect(other).toEqual([
      'https://sprinkles-spike.acct.workers.dev/',
      'https://abcdef01-sprinkles-spike.acct.workers.dev/',
    ]);
  });

  it('covers the probe path on the spike host', () => {
    expect(targets.map((t) => t.url)).toContain('https://try.sprinkl.es/assets/probe');
  });
});

describe('the probe is not an app route', () => {
  it('is staged under /assets/, which the worker never answers with the app', () => {
    expect(SPIKE_SITE.extraDist[0].to).toBe('assets/probe.html');
    expect(isAppRoute('/assets/probe')).toBe(false);
    expect(isAppRoute('/assets/probe.html')).toBe(false);
  });

  it('a probe at the top level would be (Cloudflare redirects /probe.html to /probe)', () => {
    expect(isAppRoute('/probe')).toBe(true);
  });
});
