// Tests for the spike host's deploy command (Phase 15, plan 15-02). Reads files only; the full run
// through runDeploy with the spike's site is in deploy.test.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAppRoute } from '../sw/routes.js';
import { outsideTargets } from './deploy-checks.mjs';
import { SPIKE_HOST, SPIKE_SITE, markNextBuild, spikeDeps } from './deploy-spike.mjs';
import { runDeploy } from './deploy.mjs';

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

// Plan 15-12: --next-build, a second spike deploy of one commit as a new build (two deploys of one
// commit are one build, so no new worker would wait). Fixtures live in folders under os.tmpdir() and the
// spawn is injected, so no build runs.
const INDEX = '<!doctype html><html><head><title>Sprinkles</title></head><body><div id="root"></div></body></html>\n';
const REVISION = '0582d47650bd6f2124b97e637499a8d8';
const OTHER_ENTRY = '{"revision":null,"url":"assets/index-abc123.js"}';
const SW = `import{precacheAndRoute}from"workbox";precacheAndRoute([{"revision":"${REVISION}","url":"index.html"},${OTHER_ENTRY}]);\n`;
const STAMP = '2026-12-05T00:00:00.000Z';

const folders = [];
function fixture({ index = INDEX, sw = SW } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-spike-test-'));
  folders.push(dir);
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'index.html'), index);
  fs.writeFileSync(path.join(dir, 'sw.js'), sw);
  fs.writeFileSync(path.join(dir, 'assets', 'index-abc123.js'), 'console.log("app");\n');
  return dir;
}
const snapshot = (dir) =>
  Object.fromEntries(['index.html', 'sw.js', 'assets/index-abc123.js'].map((f) => [f, fs.readFileSync(path.join(dir, f)).toString('hex')]));
afterEach(() => {
  while (folders.length) fs.rmSync(folders.pop(), { recursive: true, force: true });
});

describe('markNextBuild', () => {
  it('adds one stamp meta tag and a new revision for index.html, and touches nothing else', () => {
    const dir = fixture();
    const { before, after } = markNextBuild(dir, STAMP);
    expect(before).toBe(REVISION);
    expect(after).toMatch(/^[0-9a-f]{32}$/);
    expect(after).not.toBe(before);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(html).toBe(INDEX.replace('</head>', `<meta name="sprinkles-spike-build" content="${STAMP}"></head>`));
    expect(html.match(/sprinkles-spike-build/g)).toHaveLength(1);
    // The service worker differs from the original only in index.html's revision; the other entry and the
    // asset are byte for byte.
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).toBe(SW.replace(REVISION, after));
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).toContain(OTHER_ENTRY);
    expect(fs.readFileSync(path.join(dir, 'assets', 'index-abc123.js'), 'utf8')).toBe('console.log("app");\n');
  });

  it('the revision is the same for the same stamp and different for another', () => {
    const a = markNextBuild(fixture(), STAMP).after;
    const b = markNextBuild(fixture(), STAMP).after;
    const c = markNextBuild(fixture(), '2026-12-05T00:00:01.000Z').after;
    expect(b).toBe(a);
    expect(c).not.toBe(a);
  });

  it.each([
    ['no index.html entry in sw.js', { sw: 'precacheAndRoute([{"revision":null,"url":"assets/index-abc123.js"}]);\n' }],
    ['two index.html entries in sw.js', { sw: `${SW}precacheAndRoute([{"revision":"abc","url":"index.html"}]);\n` }],
    ['no closing head tag in index.html', { index: '<!doctype html><html><body></body></html>\n' }],
  ])('throws on %s and changes nothing', (_name, over) => {
    const dir = fixture(over);
    const was = snapshot(dir);
    expect(() => markNextBuild(dir, STAMP)).toThrow();
    expect(snapshot(dir)).toEqual(was);
  });

  it('refuses a stamp that would break out of the meta tag, changing nothing', () => {
    const dir = fixture();
    const was = snapshot(dir);
    expect(() => markNextBuild(dir, 'x"><script>')).toThrow();
    expect(snapshot(dir)).toEqual(was);
  });
});

describe('spikeDeps', () => {
  const build = (dir) => ['npm', ['run', 'build', '--', '--outDir', dir, '--emptyOutDir'], { cwd: '/repo/app' }];

  it.each([[[]], [['--placeholder']]])('with %j returns the argv unchanged and no spawn', (argv) => {
    const deps = spikeDeps(argv, { spawnSync: vi.fn(), log: vi.fn() });
    expect(deps).toEqual({ argv });
    expect('spawn' in deps).toBe(false);
  });

  it('with exactly --next-build returns an empty argv and a spawn that marks a build that exited 0', () => {
    const dir = fixture();
    const run = vi.fn(() => ({ status: 0 }));
    const log = vi.fn();
    const deps = spikeDeps(['--next-build'], { spawnSync: run, now: () => STAMP, log });
    expect(deps.argv).toEqual([]);
    const [cmd, args, opts] = build(dir);
    expect(deps.spawn(cmd, args, opts)).toEqual({ status: 0, error: undefined });
    expect(run).toHaveBeenCalledWith('npm', args, { stdio: 'inherit', cwd: '/repo/app' });
    expect(log).toHaveBeenCalledWith(`BUILD next-build ${STAMP}`);
    expect(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).toContain(`<meta name="sprinkles-spike-build" content="${STAMP}">`);
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).not.toContain(REVISION);
  });

  it('passes a build that failed through unmarked', () => {
    const dir = fixture();
    const was = snapshot(dir);
    const log = vi.fn();
    const deps = spikeDeps(['--next-build'], { spawnSync: () => ({ status: 1 }), now: () => STAMP, log });
    const [cmd, args, opts] = build(dir);
    expect(deps.spawn(cmd, args, opts).status).toBe(1);
    expect(snapshot(dir)).toEqual(was);
    expect(log).not.toHaveBeenCalled();
  });

  it('passes any other command through unchanged, marking nothing', () => {
    const dir = fixture();
    const was = snapshot(dir);
    const run = vi.fn(() => ({ status: 0 }));
    const deps = spikeDeps(['--next-build'], { spawnSync: run, now: () => STAMP, log: vi.fn() });
    expect(deps.spawn('npm', ['run', 'test'], { cwd: '/repo/app' })).toEqual({ status: 0, error: undefined });
    expect(run).toHaveBeenCalledWith('npm', ['run', 'test'], { stdio: 'inherit', cwd: '/repo/app' });
    expect(snapshot(dir)).toEqual(was);
  });

  it('a mark that cannot be made fails the build step instead of deploying an unmarked build', () => {
    const dir = fixture({ index: '<html><body></body></html>\n' });
    const log = vi.fn();
    const deps = spikeDeps(['--next-build'], { spawnSync: () => ({ status: 0 }), now: () => STAMP, log });
    const [cmd, args, opts] = build(dir);
    expect(deps.spawn(cmd, args, opts).status).toBe(1);
    expect(log).not.toHaveBeenCalledWith(`BUILD next-build ${STAMP}`);
  });

  it.each([
    [['--next-build', '--placeholder']],
    [['--placeholder', '--next-build']],
    [['--next-build', '--next-build']],
  ])('%j is passed through whole with no spawn, so runDeploy refuses it at the args gate', async (argv) => {
    const deps = spikeDeps(argv, { spawnSync: vi.fn(), log: vi.fn() });
    expect(deps).toEqual({ argv });
    const logs = [];
    expect(await runDeploy({ site: SPIKE_SITE, log: (line) => logs.push(line), ...deps })).toBe(1);
    expect(logs.join('\n')).toContain('GATE FAIL args');
  });

  it('exactly --next-build passes the args gate of the spike deploy', async () => {
    const deps = spikeDeps(['--next-build'], { spawnSync: vi.fn(), log: vi.fn() });
    const logs = [];
    // Past the args gate the run reaches git; an injected exec that is not a repository ends it at the
    // root gate, so nothing real runs.
    const exec = () => ({ status: 128, stdout: '', stderr: '' });
    expect(await runDeploy({ site: SPIKE_SITE, exec, log: (line) => logs.push(line), ...deps })).toBe(1);
    expect(logs).toContain('GATE PASS args');
    expect(logs.join('\n')).toContain('GATE FAIL root');
  });
});

describe('the production deploy refuses --next-build', () => {
  it('runDeploy with --next-build ends in GATE FAIL args', async () => {
    const logs = [];
    expect(await runDeploy({ argv: ['--next-build'], log: (line) => logs.push(line) })).toBe(1);
    expect(logs.join('\n')).toContain('GATE FAIL args');
  });

  it('deploy.mjs never names the flag outside a comment', () => {
    const source = fs.readFileSync(fileURLToPath(new URL('./deploy.mjs', import.meta.url)), 'utf8');
    const code = source.split('\n').filter((line) => !/^\s*\/\//.test(line)).join('\n');
    expect(code).not.toContain('next-build');
  });
});
