// Tests for the deploy command (Phase 14, plan 14-04). A fake run replaces git, the Keychain,
// npm, wrangler, the staging folder and the network; the real-process cases run deploy.mjs only
// in throwaway git repositories, where a gate always fails before the suite step, so a test can
// never start the suite again or reach Cloudflare. The tests never read the module's own
// WORKERS_DEV_SUBDOMAIN constant: every full run passes its config explicitly.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { PLACEHOLDER_HTML } from './deploy-checks.mjs';
import { SPIKE_HOST, SPIKE_SITE } from './deploy-spike.mjs';
import { runDeploy } from './deploy.mjs';

const DEPLOY_PATH = fileURLToPath(new URL('./deploy.mjs', import.meta.url));
const TOKEN = 'SENTINEL-TOKEN-9f3a1c';
const ACCOUNT = 'SENTINEL-ACCOUNT-77d2e0';
const COMMIT = 'a'.repeat(40);
const TEAM = 'mark-fc5.cloudflareaccess.com';
const MAIN = 'sprinkl.es';
const LOGIN = `https://${TEAM}/cdn-cgi/access/login/${MAIN}`;

function redirect(location, status = 302) {
  return () => new Response(null, { status, headers: { location } });
}

function label(kind, cmd, args) {
  if (kind === 'stage') return `stage-${cmd}`;
  if (cmd === 'git') {
    const rest = args[0] === '-C' ? args.slice(2) : args;
    if (rest[0] === 'rev-parse' && rest[1] === '--show-toplevel') return 'git-top';
    if (rest[0] === 'branch') return 'git-branch';
    if (rest[0] === 'status') return 'git-status';
    if (rest[0] === 'fetch') return 'git-fetch';
    if (rest[0] === 'rev-parse' && rest[1] === 'main') return 'git-rev-main';
    if (rest[0] === 'rev-parse' && rest[1] === 'origin/main') return 'git-rev-origin';
    if (rest[0] === 'rev-parse' && rest[1] === 'HEAD') return 'git-rev-head';
    if (rest[0] === 'show') return 'git-show';
    return `git-${rest[0]}`;
  }
  if (cmd === 'security') return args.includes('-w') ? 'secret' : 'keychain-check';
  if (cmd === 'npm') return args[1] === 'test' ? 'tests' : 'build';
  if (cmd.endsWith('wrangler')) return args[0] === 'deploy' ? 'deploy' : 'versions';
  return `${kind}-${cmd}`;
}

// The worker's precache list as the build writes it: JSON with quoted keys, urls without a leading slash.
const SW_TEXT = 'var o=[{"revision":"r1","url":"index.html"},{"revision":null,"url":"assets/index-abc.js"},{"revision":null,"url":"assets/index-abc.css"}];';

const DEFAULT_DIST = [
  { name: 'index.html', bytes: Buffer.from('<!doctype html><title>Sprinkles</title><div id="root"></div><script type="module" src="/assets/index-abc.js"></script><link rel="stylesheet" href="/assets/index-abc.css">') },
  { name: 'assets/index-abc.js', bytes: Buffer.from('x="Signing in leaves cookies in the browser"') },
  { name: 'assets/index-abc.css', bytes: Buffer.from('body{background:url(/fonts/a.woff2)}') },
  { name: 'fonts/a.woff2', bytes: Buffer.from([0, 1, 2, 3]) },
  { name: 'sw.js', bytes: Buffer.from(SW_TEXT) },
];

// A fake run in which every step passes. `over` replaces any part of it.
function makeRun(over = {}) {
  const calls = [];
  const raw = [];
  const logs = [];
  const staged = [];
  const files = new Map(); // the staging folder: path relative to /stage -> Buffer
  let removed = 0;
  let listCount = 0;
  let statusCount = 0;
  let branchCount = 0;
  let versionsCount = 0;
  let atDeploy;
  const answers = over.answers ?? {};
  const fail = over.fail ?? {};

  function exec(cmd, args, opts = {}) {
    const name = label('exec', cmd, args);
    calls.push(name);
    raw.push({ kind: 'exec', cmd, args, opts });
    if (fail[name] !== undefined) return { status: fail[name], stdout: over.failStdout ?? '', stderr: 'FAKE-STDERR-TEXT' };
    switch (name) {
      case 'git-top': return { status: 0, stdout: '/repo\n', stderr: '' };
      case 'git-branch': {
        branchCount += 1;
        return { status: 0, stdout: `${(branchCount > 1 ? over.recheckBranch : undefined) ?? over.branch ?? 'main'}\n`, stderr: '' };
      }
      case 'git-status': {
        statusCount += 1;
        return { status: 0, stdout: (statusCount > 1 ? over.recheckPorcelain : undefined) ?? over.porcelain ?? '', stderr: '' };
      }
      case 'git-rev-head': return { status: 0, stdout: `${over.headCommit ?? COMMIT}\n`, stderr: '' };
      case 'git-rev-main': return { status: 0, stdout: `${COMMIT}\n`, stderr: '' };
      case 'git-rev-origin': return { status: 0, stdout: `${over.originCommit ?? COMMIT}\n`, stderr: '' };
      case 'git-show': {
        const spec = args[args.length - 1];
        if (over.showMissing?.some((tail) => spec.endsWith(tail))) return { status: 128, stdout: '', stderr: 'FAKE-STDERR-TEXT' };
        return { status: 0, stdout: `// ${spec}\n`, stderr: '' };
      }
      case 'git-ls-files': return { status: 0, stdout: over.tracked ?? 'app/package.json\0', stderr: '' };
      case 'secret':
        return { status: 0, stdout: `${args.some((a) => a.endsWith('-cloudflare-api-token')) ? TOKEN : ACCOUNT}\n`, stderr: '' };
      case 'versions': {
        versionsCount += 1;
        const seq = over.versionsSeq?.[versionsCount - 1];
        if (seq) return { status: seq.status, stdout: seq.stdout ?? '', stderr: '' };
        return { status: 0, stdout: over.versionsStdout ?? JSON.stringify([{ id: 'abcdef0123456789' }]), stderr: '' };
      }
      default: return { status: 0, stdout: '', stderr: '' };
    }
  }

  function spawn(cmd, args, opts = {}) {
    const name = label('spawn', cmd, args);
    calls.push(name);
    raw.push({ kind: 'spawn', cmd, args, opts });
    if (fail[name] !== undefined) return { status: fail[name] };
    if (over.onSpawn) over.onSpawn(name, { cmd, args, opts });
    if (name === 'build') {
      for (const f of over.distFiles ?? DEFAULT_DIST) files.set(`dist/${f.name}`, Buffer.from(f.bytes));
    }
    if (name === 'deploy') {
      const dist = [...files].filter(([k]) => k.startsWith('dist/'));
      atDeploy = { requestsBefore: requested.length, dist: dist.map(([k]) => k.slice(5)), index: dist.find(([k]) => k === 'dist/index.html')?.[1].toString('utf8') };
    }
    return { status: 0 };
  }

  const stage = {
    make() { calls.push('stage-make'); return '/stage'; },
    write(dir, rel, text) { calls.push('stage-write'); staged.push({ dir, rel, text }); files.set(rel, Buffer.from(text)); },
    list(dir) {
      calls.push('stage-list');
      listCount += 1;
      if (over.onList) over.onList(listCount, files);
      const prefix = dir === '/stage' ? '' : `${dir.slice('/stage/'.length)}/`;
      return [...files].filter(([k]) => k.startsWith(prefix)).map(([k, bytes]) => ({ name: k.slice(prefix.length), bytes }));
    },
    remove(dir) { calls.push('stage-remove'); removed += 1; if (over.removeSpy) over.removeSpy(dir); },
  };

  const requested = [];
  const fetchFn = async (url, opts) => {
    requested.push({ url, opts });
    const entry = answers[url] ?? answers[new URL(url).origin] ?? over.defaultAnswer;
    if (entry === undefined) {
      const host = over.config?.mainHost ?? MAIN;
      if (new URL(url).host === host && url.startsWith('https:')) return redirect(LOGIN)();
      if (new URL(url).host === host) return redirect(`https://${host}/`, 301)();
      if (new URL(url).host === `www.${host}`) return redirect(`https://${host}/`, 301)();
      const error = new TypeError('fetch failed');
      error.cause = { code: 'ENOTFOUND' };
      throw error;
    }
    if (entry instanceof Error) throw entry;
    return typeof entry === 'function' ? entry() : entry;
  };

  const deps = {
    argv: over.argv ?? [],
    cwd: '/repo/app',
    user: 'tester',
    env: over.env ?? { PATH: '/usr/bin', HOME: '/home/tester' },
    config: over.config ?? { mainHost: MAIN, teamHost: TEAM, workersDevSubdomain: null },
    exec,
    spawn,
    fetch: fetchFn,
    exists: over.exists ?? (() => true),
    stage,
    log: (line) => logs.push(line),
    ...(over.site ? { site: over.site } : {}),
  };
  return { deps, calls, raw, logs, staged, requested, removed: () => removed, atDeploy: () => atDeploy };
}

const text = (run) => run.logs.join('\n');
const ACCT = { mainHost: MAIN, teamHost: TEAM, workersDevSubdomain: 'acct' };

describe('the full chain', () => {
  it('passes with every gate and every outside line passing', async () => {
    const run = makeRun();
    const code = await runDeploy(run.deps);
    expect(code).toBe(0);
    expect(run.logs.at(-1)).toBe('DEPLOY PASS');
    expect(run.calls).toEqual([
      'git-top', 'git-branch', 'git-status', 'git-ls-files', 'git-fetch', 'git-rev-main', 'git-rev-origin',
      'keychain-check', 'keychain-check', 'tests',
      'stage-make', 'git-show', 'stage-write', 'git-show', 'stage-write', 'build', 'stage-list', 'stage-list',
      'secret', 'secret', 'git-rev-head', 'git-branch', 'git-status', 'stage-list', 'deploy', 'stage-remove',
    ]);
  });

  it('with a subdomain, ALTERNATES comes before the deploy and VERSIONS after it, and the outside check covers every address', async () => {
    const run = makeRun({ config: ACCT });
    expect(await runDeploy(run.deps)).toBe(0);
    expect(run.calls.slice(-10)).toEqual([
      'secret', 'secret', 'versions', 'git-rev-head', 'git-branch', 'git-status', 'stage-list', 'deploy', 'versions', 'stage-remove',
    ]);
    expect(text(run)).toContain('GATE PASS alternates');
    expect(text(run)).toContain('GATE PASS recheck');
    const versions = run.raw.find((r) => label(r.kind, r.cmd, r.args) === 'versions');
    expect(versions.args).toEqual(['versions', 'list', '--json']);
    expect(versions.opts.cwd).toBe('/stage');
    expect(versions.opts.env.CLOUDFLARE_API_TOKEN).toBe(TOKEN);
    expect(run.requested.map((r) => r.url)).toEqual([
      'https://sprinkles.acct.workers.dev/', 'https://abcdef01-sprinkles.acct.workers.dev/',
      `https://${MAIN}/`, `https://${MAIN}/notebook/x`, `https://${MAIN}/privacy`, `https://${MAIN}/sw.js`, `https://${MAIN}/manifest.webmanifest`,
      `https://${MAIN}/assets/index-abc.js`,
      `http://${MAIN}/`, `https://www.${MAIN}/`, `http://www.${MAIN}/`,
      'https://sprinkles.acct.workers.dev/', 'https://abcdef01-sprinkles.acct.workers.dev/',
    ]);
    expect(run.atDeploy().requestsBefore).toBe(2);
    expect(run.logs.at(-1)).toBe('DEPLOY PASS');
  });

  it('with a null subdomain there is no versions call and the SKIP line is printed', async () => {
    const run = makeRun();
    expect(await runDeploy(run.deps)).toBe(0);
    expect(run.calls).not.toContain('versions');
    expect(text(run)).toContain('SKIP alternates: the account has no workers.dev subdomain');
    expect(text(run)).toContain('SKIP workers.dev and version addresses: the account has no workers.dev subdomain');
    expect(run.requested.map((r) => r.url)).toEqual([
      `https://${MAIN}/`, `https://${MAIN}/notebook/x`, `https://${MAIN}/privacy`, `https://${MAIN}/sw.js`, `https://${MAIN}/manifest.webmanifest`,
      `https://${MAIN}/assets/index-abc.js`, `http://${MAIN}/`,
      `https://www.${MAIN}/`, `http://www.${MAIN}/`,
    ]);
  });

  it('builds into the staging folder and never names app/dist', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    const build = run.raw.find((r) => label(r.kind, r.cmd, r.args) === 'build');
    expect(build.args).toEqual(['run', 'build', '--', '--outDir', '/stage/dist', '--emptyOutDir']);
    for (const r of run.raw) expect(JSON.stringify(r.args)).not.toContain('app/dist');
  });

  it("stages the gated commit's own wrangler.jsonc and Worker, read with git show", async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    expect(run.staged.map((s) => s.rel)).toEqual(['wrangler.jsonc', 'worker/index.js']);
    const shows = run.raw.filter((r) => label(r.kind, r.cmd, r.args) === 'git-show').map((r) => r.args.at(-1));
    expect(shows).toEqual([`${COMMIT}:app/wrangler.jsonc`, `${COMMIT}:app/worker/index.js`]);
  });

  it('removes the staging folder on the way out', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    expect(run.removed()).toBe(1);
  });
});

describe('--placeholder: the upload that creates the Worker holds nothing of the app', () => {
  it('runs every gate and the suite, builds nothing, and uploads one fixed page', async () => {
    const run = makeRun({ argv: ['--placeholder'], config: ACCT });
    expect(await runDeploy(run.deps)).toBe(0);
    expect(run.calls.slice(0, 15)).toEqual([
      'git-top', 'git-branch', 'git-status', 'git-ls-files', 'git-fetch', 'git-rev-main', 'git-rev-origin',
      'keychain-check', 'keychain-check', 'tests',
      'stage-make', 'git-show', 'stage-write', 'git-show', 'stage-write',
    ]);
    expect(run.calls).toContain('tests');
    expect(run.calls).not.toContain('build');
    expect(run.atDeploy().dist).toEqual(['index.html']);
    expect(run.atDeploy().index).toBe(PLACEHOLDER_HTML);
    expect(text(run)).toContain('MODE placeholder: one fixed page, no part of the app');
    expect(text(run)).toContain('BUILD placeholder');
    expect(text(run)).toContain('SKIP alternates: the placeholder is the upload that creates the Worker');
    expect(run.calls.slice(0, run.calls.indexOf('deploy'))).not.toContain('versions');
    expect(run.atDeploy().requestsBefore).toBe(0);
    expect(run.logs.at(-1)).toBe('DEPLOY PASS');
  });

  it('then runs VERSIONS and the outside check with the five main URLs and no asset path', async () => {
    const run = makeRun({ argv: ['--placeholder'], config: ACCT });
    await runDeploy(run.deps);
    expect(run.calls.slice(-3)).toEqual(['deploy', 'versions', 'stage-remove']);
    expect(run.requested.map((r) => r.url)).toEqual([
      `https://${MAIN}/`, `https://${MAIN}/notebook/x`, `https://${MAIN}/privacy`, `https://${MAIN}/sw.js`, `https://${MAIN}/manifest.webmanifest`,
      `http://${MAIN}/`, `https://www.${MAIN}/`, `http://www.${MAIN}/`,
      'https://sprinkles.acct.workers.dev/', 'https://abcdef01-sprinkles.acct.workers.dev/',
    ]);
  });

  it('the placeholder page passes DIST although it holds no policy marker', async () => {
    const ok = makeRun({ argv: ['--placeholder'] });
    expect(await runDeploy(ok.deps)).toBe(0);
    expect(text(ok)).toContain('DIST PASS');
  });

  it.each([
    [['--placeholder', '--force']],
    [['--dry-run']],
    [['--placeholder', '--placeholder']],
  ])('%j is refused at the args gate', async (argv) => {
    const run = makeRun({ argv });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL args');
    expect(run.calls).not.toContain('git-top');
  });
});

describe('each gate refusing in turn', () => {
  const gates = [
    ['args', { argv: ['--force'] }, 'git-top'],
    ['main', { branch: 'side' }, 'git-status'],
    ['clean', { porcelain: ' M app/src/x.js\0' }, 'git-fetch'],
    ['origin', { fail: { 'git-fetch': 128 } }, 'git-rev-main'],
    ['origin', { originCommit: 'b'.repeat(40) }, 'keychain-check'],
    ['shell-env', { env: { PATH: '/usr/bin', CF_API_TOKEN: 'x' } }, 'keychain-check'],
    ['recorded', { config: { mainHost: MAIN, teamHost: TEAM, workersDevSubdomain: undefined } }, 'keychain-check'],
    ['wrangler', { exists: () => false }, 'keychain-check'],
    ['keychain', { fail: { 'keychain-check': 44 } }, 'tests'],
    ['tests', { fail: { tests: 1 } }, 'stage-make'],
  ];

  it.each(gates)('%s: exit 1 and no later step runs', async (name, over, laterStep) => {
    const run = makeRun(over);
    const code = await runDeploy(run.deps);
    expect(code).toBe(1);
    expect(text(run)).toContain(`GATE FAIL ${name}`);
    expect(run.calls).not.toContain(laterStep);
    expect(run.calls).not.toContain('secret');
    expect(run.calls).not.toContain('deploy');
    expect(run.calls).not.toContain('build');
  });

  it('shows the one-line setup command when a Keychain item is missing', async () => {
    const run = makeRun({ fail: { 'keychain-check': 44 } });
    await runDeploy(run.deps);
    expect(text(run)).toContain('security add-generic-password -U -a "$USER" -s sprinkles-cloudflare-api-token -w');
  });

  it('lists the dirty paths, at most ten', async () => {
    const porcelain = Array.from({ length: 12 }, (_, i) => ` M app/f${i}.js`).join('\0') + '\0';
    const run = makeRun({ porcelain });
    await runDeploy(run.deps);
    expect(text(run)).toContain('app/f0.js');
    expect(text(run)).toContain('app/f9.js');
    expect(text(run)).not.toContain('app/f10.js');
    expect(text(run)).toContain('2 more');
  });

  it('a tracked change under .impeccable/ passes the clean gate', async () => {
    const run = makeRun({ porcelain: ' M .impeccable/config.json\0 M .planning/state.json\0' });
    expect(await runDeploy(run.deps)).toBe(0);
    expect(text(run)).toContain('GATE PASS clean');
  });
});

describe('the staging folder', () => {
  it('is removed when a step after STAGE fails', async () => {
    const run = makeRun({ fail: { build: 1 } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(run.removed()).toBe(1);
  });

  it('is removed when a step after STAGE throws', async () => {
    const run = makeRun({ onSpawn: (name) => { if (name === 'build') throw new Error('boom'); } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(run.removed()).toBe(1);
    expect(run.calls).not.toContain('secret');
  });
});

describe('the Keychain', () => {
  it.each([
    ['cancelled (exit 128)', { fail: { secret: 128 } }],
    ['empty', { over: true }],
  ])('a read that is %s stops with exit 1 and no wrangler call', async (_name, cfg) => {
    const run = cfg.over
      ? makeRun()
      : makeRun({ ...cfg, failStdout: 'FAKE-STDOUT-TEXT' });
    if (cfg.over) {
      const exec = run.deps.exec;
      run.deps.exec = (cmd, args, opts) => (cmd === 'security' && args.includes('-w') ? { status: 0, stdout: '\n', stderr: '' } : exec(cmd, args, opts));
    }
    const code = await runDeploy(run.deps);
    expect(code).toBe(1);
    expect(text(run)).toContain('GATE FAIL secrets');
    expect(run.calls).not.toContain('deploy');
    expect(text(run)).not.toContain('FAKE-STDOUT-TEXT');
    expect(text(run)).not.toContain('FAKE-STDERR-TEXT');
  });

  it('the token and account id are only in the env of the wrangler deploy spawn', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    expect(run.logs.join('\n')).not.toContain(TOKEN);
    expect(run.logs.join('\n')).not.toContain(ACCOUNT);
    expect(JSON.stringify(Object.values(process.env))).not.toContain(TOKEN);
    expect(JSON.stringify(run.deps.env)).not.toContain(TOKEN);
    for (const r of run.raw) {
      expect(JSON.stringify(r.args)).not.toContain(TOKEN);
      expect(JSON.stringify(r.args)).not.toContain(ACCOUNT);
      const holdsToken = JSON.stringify(r.opts?.env ?? {}).includes(TOKEN);
      expect(holdsToken).toBe(label(r.kind, r.cmd, r.args) === 'deploy');
    }
    const deploy = run.raw.find((r) => label(r.kind, r.cmd, r.args) === 'deploy');
    expect(deploy.opts.env.CLOUDFLARE_API_TOKEN).toBe(TOKEN);
    expect(deploy.opts.env.CLOUDFLARE_ACCOUNT_ID).toBe(ACCOUNT);
    expect(deploy.opts.cwd).toBe('/stage');
  });
});

describe('the outside check', () => {
  it('requests the main address with no redirect followed and a descriptive user-agent', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    const urls = run.requested.map((r) => r.url);
    expect(urls.slice(0, 3)).toEqual([`https://${MAIN}/`, `https://${MAIN}/notebook/x`, `https://${MAIN}/privacy`]);
    for (const r of run.requested) {
      expect(r.opts.redirect).toBe('manual');
      expect(r.opts.headers['user-agent']).toBe('sprinkles-deploy-check/1');
      expect(r.opts.headers.cookie).toBeUndefined();
    }
  });

  it('main answering 200 gives exit 2 and says the app answered', async () => {
    const run = makeRun({ answers: { [`https://${MAIN}/`]: () => new Response('<div id="root"></div>', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain(`OUTSIDE FAIL https://${MAIN}/`);
    expect(run.logs.at(-1)).toContain('the app answered');
  });

  it('main answering 403 gives exit 2 and says the login could not be proven', async () => {
    const run = makeRun({ answers: { [`https://${MAIN}/privacy`]: () => new Response(null, { status: 403 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(run.logs.at(-1)).toContain('the login could not be proven');
  });

  it('wrangler failing with main still redirecting gives exit 1, and the outside lines still print', async () => {
    const run = makeRun({ fail: { deploy: 1 } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run).match(/OUTSIDE PASS/g)).toHaveLength(9);
    expect(run.logs.at(-1)).toContain('DEPLOY FAIL');
  });
});

describe('every address, and the build checked before it leaves', () => {
  // An address that answers closed until wrangler deploy has run, then answers open.
  function opensAfterDeploy(over, url, open) {
    let live = false;
    return {
      ...over,
      onSpawn: (name) => { if (name === 'deploy') live = true; },
      answers: { [url]: () => (live ? open() : new Response(null, { status: 404 })) },
    };
  }

  it('a workers.dev 200 after the upload gives exit 2 and says the app answered', async () => {
    const run = makeRun(opensAfterDeploy({ config: ACCT }, 'https://sprinkles.acct.workers.dev/', () => new Response('<div id="root"></div>', { status: 200 })));
    expect(await runDeploy(run.deps)).toBe(2);
    expect(run.calls).toContain('deploy');
    expect(text(run)).toContain('OUTSIDE FAIL https://sprinkles.acct.workers.dev/');
    expect(run.logs.at(-1)).toContain('the app answered');
  });

  it('a version address answering 403 after the upload gives exit 2 and says the login could not be proven', async () => {
    const run = makeRun(opensAfterDeploy({ config: ACCT }, 'https://abcdef01-sprinkles.acct.workers.dev/', () => new Response(null, { status: 403 })));
    expect(await runDeploy(run.deps)).toBe(2);
    expect(run.calls).toContain('deploy');
    expect(run.logs.at(-1)).toContain('the login could not be proven');
  });

  it('the http address answering 200 gives exit 2', async () => {
    const run = makeRun({ answers: { [`http://${MAIN}/`]: () => new Response('hello', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
  });

  it('the https www address answering 200 gives exit 2 and says the app answered there', async () => {
    const run = makeRun({ answers: { [`https://www.${MAIN}/`]: () => new Response('<div id="root"></div>', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain(`OUTSIDE FAIL https://www.${MAIN}/`);
    expect(run.logs.at(-1)).toContain(`DEPLOY FAIL: the app answered at https://www.${MAIN}/`);
  });

  it('the http www address answering a 302 to the apex gives exit 2 and says it did not redirect to the apex', async () => {
    const run = makeRun({ answers: { [`http://www.${MAIN}/`]: () => new Response(null, { status: 302, headers: { location: `https://${MAIN}/` } }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain(`OUTSIDE FAIL http://www.${MAIN}/`);
    expect(run.logs.at(-2)).toBe(`Check the www redirect in ${MAIN} > Rules > Redirect Rules.`);
    expect(run.logs.at(-1)).toBe(`DEPLOY FAIL: http://www.${MAIN}/ did not redirect to https://${MAIN}/`);
  });

  it('wrangler deploy succeeding and the versions listing exiting 1: the known addresses are still requested, VERSIONS FAIL prints, exit 2', async () => {
    const run = makeRun({ config: ACCT, versionsSeq: [{ status: 0, stdout: JSON.stringify([{ id: 'abcdef0123456789' }]) }, { status: 1 }] });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('VERSIONS FAIL: the version addresses could not be listed');
    // The version address was already shown closed before the upload; after it, only the known ones.
    const urls = run.requested.slice(run.atDeploy().requestsBefore).map((r) => r.url);
    expect(urls).toContain(`https://${MAIN}/`);
    expect(urls).toContain(`http://${MAIN}/`);
    expect(urls).toContain('https://sprinkles.acct.workers.dev/');
    expect(urls.some((u) => u.includes('abcdef01'))).toBe(false);
  });

  it('a versions listing that is not the expected shape is VERSIONS FAIL too', async () => {
    const run = makeRun({ config: ACCT, versionsSeq: [{ status: 0, stdout: JSON.stringify([{ id: 'abcdef0123456789' }]) }, { status: 0, stdout: '{"versions":[]}' }] });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('VERSIONS FAIL');
  });

  it('wrangler deploy failing, the versions listing failing and every outside line passing: VERSIONS SKIP, exit 1', async () => {
    const run = makeRun({ config: ACCT, fail: { deploy: 1 }, versionsSeq: [{ status: 0, stdout: JSON.stringify([{ id: 'abcdef0123456789' }]) }, { status: 1 }] });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('VERSIONS SKIP: wrangler deploy failed, so no new version was made');
    expect(text(run)).not.toContain('VERSIONS FAIL');
  });

  it('a tracked .env file stops at the env-files gate before any fetch', async () => {
    const run = makeRun({ tracked: 'app/package.json\0app/.env.local\0' });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL env-files');
    expect(run.calls).not.toContain('git-fetch');
  });

  it('a tracked .dev.vars file stops at the env-files gate', async () => {
    const run = makeRun({ tracked: '.dev.vars\0' });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL env-files');
  });

  it('a build without the policy marker stops at DIST with exit 1 before any security -w call', async () => {
    const run = makeRun({
      distFiles: [
        { name: 'index.html', bytes: Buffer.from('<title>Sprinkles</title><div id="root"></div><script src="/assets/a.js"></script>') },
        { name: 'assets/a.js', bytes: Buffer.from('x=1') },
      ],
    });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('DIST FAIL');
    expect(run.calls).not.toContain('secret');
    expect(run.calls).not.toContain('deploy');
    expect(run.removed()).toBe(1);
  });

  it('a build naming an outside address stops at DIST', async () => {
    const run = makeRun({
      distFiles: [
        { name: 'index.html', bytes: Buffer.from('<script src="https://cdn.example/a.js"></script><script src="/assets/a.js"></script>') },
        { name: 'assets/a.js', bytes: Buffer.from('x="Signing in leaves cookies in the browser"') },
      ],
    });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('DIST FAIL');
    expect(run.calls).not.toContain('secret');
  });

  it('a build without sw.js stops at DIST with exit 1 before any security -w call, and a placeholder run still passes', async () => {
    const run = makeRun({ distFiles: DEFAULT_DIST.filter((f) => f.name !== 'sw.js') });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain("DIST FAIL the build has no sw.js; Phase 15's worker is missing");
    expect(run.calls).not.toContain('secret');
    expect(run.calls).not.toContain('deploy');
    expect(run.removed()).toBe(1);
    const placeholder = makeRun({ argv: ['--placeholder'] });
    expect(await runDeploy(placeholder.deps)).toBe(0);
  });

  it('an sw.js that does not precache a file index.html names stops at DIST', async () => {
    const run = makeRun({
      distFiles: DEFAULT_DIST.map((f) => (f.name === 'sw.js' ? { name: 'sw.js', bytes: Buffer.from('var o=[{"revision":"r1","url":"index.html"}];') } : f)),
    });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('DIST FAIL sw.js does not precache assets/index-abc.js');
    expect(run.calls).not.toContain('deploy');
  });

  it('a build holding the sentinel token stops before wrangler deploy, and the sentinel is in no log line', async () => {
    const run = makeRun({
      distFiles: [
        { name: 'index.html', bytes: Buffer.from('<div id="root"></div><script src="/assets/a.js"></script>') },
        { name: 'assets/a.js', bytes: Buffer.from(`x="Signing in leaves cookies in the browser"; k="${TOKEN}"`) },
        { name: 'sw.js', bytes: Buffer.from('var o=[{"revision":"r1","url":"index.html"},{"revision":null,"url":"assets/a.js"}];') },
      ],
    });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('DIST FAIL the build holds a Keychain value');
    expect(run.calls).not.toContain('deploy');
    expect(text(run)).not.toContain(TOKEN);
    expect(text(run)).not.toContain(ACCOUNT);
    expect(run.removed()).toBe(1);
  });
});

describe('ALTERNATES: the app goes up only after the other addresses are shown closed', () => {
  it('a Worker that cannot be listed is refused with exit 1, naming the placeholder run, and nothing is uploaded', async () => {
    const run = makeRun({ config: ACCT, fail: { versions: 1 } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL alternates');
    expect(text(run)).toContain('-- --placeholder');
    expect(run.calls).not.toContain('deploy');
    expect(run.calls).not.toContain('git-rev-head');
    expect(run.requested).toEqual([]);
    expect(run.removed()).toBe(1);
  });

  it.each([
    ['not the expected shape', '{"versions":[]}'],
    ['an empty list', '[]'],
    ['not JSON', 'Worker not found'],
  ])('a versions listing that is %s is refused the same way', async (_name, versionsStdout) => {
    const run = makeRun({ config: ACCT, versionsStdout });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL alternates');
    expect(text(run)).toContain('-- --placeholder');
    expect(run.calls).not.toContain('deploy');
  });

  it('lists with the staging folder as cwd and the token in the child env only', async () => {
    const run = makeRun({ config: ACCT });
    await runDeploy(run.deps);
    const first = run.raw.find((r) => label(r.kind, r.cmd, r.args) === 'versions');
    expect(first.args).toEqual(['versions', 'list', '--json']);
    expect(first.opts.cwd).toBe('/stage');
    expect(first.opts.env.CLOUDFLARE_API_TOKEN).toBe(TOKEN);
    expect(text(run)).not.toContain(TOKEN);
  });

  it('workers.dev answering 200 before upload gives exit 2, says nothing was uploaded, and never deploys', async () => {
    const run = makeRun({ config: ACCT, answers: { 'https://sprinkles.acct.workers.dev/': () => new Response('<div id="root"></div>', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('OUTSIDE FAIL https://sprinkles.acct.workers.dev/');
    expect(run.logs.at(-1)).toContain('DEPLOY FAIL: before upload, https://sprinkles.acct.workers.dev/');
    expect(run.logs.at(-1)).toContain('the app answered');
    expect(run.logs.at(-1)).toContain('nothing was uploaded');
    expect(run.calls).not.toContain('deploy');
    expect(run.removed()).toBe(1);
  });

  it('a version address answering 403 before upload gives exit 2 and never deploys', async () => {
    const run = makeRun({ config: ACCT, answers: { 'https://abcdef01-sprinkles.acct.workers.dev/': () => new Response(null, { status: 403 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(run.logs.at(-1)).toContain('before upload');
    expect(run.logs.at(-1)).toContain('the login could not be proven');
    expect(run.logs.at(-1)).toContain('nothing was uploaded');
    expect(run.calls).not.toContain('deploy');
  });

  it('with a null subdomain it is skipped and makes no versions call at all', async () => {
    const run = makeRun();
    expect(await runDeploy(run.deps)).toBe(0);
    expect(run.calls).not.toContain('versions');
    expect(text(run)).toContain('SKIP alternates: the account has no workers.dev subdomain');
  });

  it('does not run in placeholder mode, which is the upload that creates the Worker', async () => {
    const run = makeRun({ argv: ['--placeholder'], config: ACCT, fail: { versions: 1 } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('SKIP alternates: the placeholder is the upload that creates the Worker');
    expect(text(run)).not.toContain('GATE FAIL alternates');
    expect(run.calls).toContain('deploy');
  });
});

describe('RECHECK: what was checked is what goes up', () => {
  const refused = (run, what) => {
    expect(text(run)).toContain('GATE FAIL recheck');
    expect(text(run)).toContain(what);
    expect(text(run)).toContain('nothing was uploaded');
    expect(run.calls).not.toContain('deploy');
    expect(run.removed()).toBe(1);
  };

  it('passes when the commit, branch, tree and staged files are unchanged', async () => {
    const run = makeRun();
    expect(await runDeploy(run.deps)).toBe(0);
    expect(text(run)).toContain('GATE PASS recheck');
  });

  it('runs right before the deploy, after the secrets', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    const at = (name) => run.calls.lastIndexOf(name);
    expect(at('git-rev-head')).toBeGreaterThan(at('secret'));
    expect(at('git-rev-head')).toBeLessThan(at('deploy'));
  });

  it('refuses when HEAD is another commit', async () => {
    const run = makeRun({ headCommit: 'b'.repeat(40) });
    expect(await runDeploy(run.deps)).toBe(1);
    refused(run, 'commit');
  });

  it('refuses when the branch is no longer main', async () => {
    const run = makeRun({ recheckBranch: 'side' });
    expect(await runDeploy(run.deps)).toBe(1);
    refused(run, 'branch');
  });

  it('refuses when the tree turned dirty, read untrimmed', async () => {
    const run = makeRun({ recheckPorcelain: ' M app/src/x.js\0' });
    expect(await runDeploy(run.deps)).toBe(1);
    refused(run, 'working tree');
  });

  it('a change under .planning/ or .impeccable/ does not refuse', async () => {
    const run = makeRun({ recheckPorcelain: ' M .impeccable/config.json\0?? .planning/a\0' });
    expect(await runDeploy(run.deps)).toBe(0);
  });

  it('refuses when one byte of a staged file changed after the digest', async () => {
    const run = makeRun({ onList: (n, files) => { if (n === 3) files.set('dist/assets/index-abc.js', Buffer.from('x="Signing in leaves cookies in the browsed"')); } });
    expect(await runDeploy(run.deps)).toBe(1);
    refused(run, 'staged files');
  });

  it('refuses when a file was added to the staging folder', async () => {
    const run = makeRun({ onList: (n, files) => { if (n === 3) files.set('dist/extra.txt', Buffer.from('hi')); } });
    expect(await runDeploy(run.deps)).toBe(1);
    refused(run, 'staged files');
  });
});

describe('the staging folder is removed on every path out after STAGE', () => {
  it('after a pass', async () => {
    const run = makeRun({ config: ACCT });
    await runDeploy(run.deps);
    expect(run.removed()).toBe(1);
  });

  it('after a failed wrangler deploy', async () => {
    const run = makeRun({ fail: { deploy: 1 } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(run.removed()).toBe(1);
  });

  it('after a throw at wrangler deploy', async () => {
    const run = makeRun({ onSpawn: (name) => { if (name === 'deploy') throw new Error('boom'); } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(run.removed()).toBe(1);
  });
});

// The spike host (Phase 15, D-02): the same runDeploy with another site. Every hint and every
// lookup names the spike's own items, never production's.
describe('the spike site', () => {
  const SPIKE = { mainHost: SPIKE_HOST, teamHost: TEAM, workersDevSubdomain: 'acct' };
  const spikeRun = (over = {}) => makeRun({ site: SPIKE_SITE, config: SPIKE, ...over });
  const shows = (run) => run.raw.filter((r) => label(r.kind, r.cmd, r.args) === 'git-show').map((r) => r.args.at(-1));

  it('passes with every gate, staging the spike config and the probe from the gated commit', async () => {
    const run = spikeRun();
    expect(await runDeploy(run.deps)).toBe(0);
    expect(run.logs.at(-1)).toBe('DEPLOY PASS');
    expect(shows(run)).toEqual([
      `${COMMIT}:app/wrangler.spike.jsonc`, `${COMMIT}:app/worker/index.js`, `${COMMIT}:app/spike/probe.html`,
    ]);
    expect(run.staged.map((s) => s.rel)).toEqual(['wrangler.jsonc', 'worker/index.js', 'dist/assets/probe.html']);
    expect(run.staged[0].text).toContain('wrangler.spike.jsonc');
    expect(run.staged[2].text).toContain('app/spike/probe.html');
    expect(run.atDeploy().dist).toContain('assets/probe.html');
  });

  it('reads the staged files before the build, and writes the probe after it', async () => {
    const run = spikeRun();
    await runDeploy(run.deps);
    const at = (name) => run.calls.indexOf(name);
    expect(run.calls.lastIndexOf('git-show')).toBeLessThan(at('build'));
    const writes = run.calls.map((c, i) => [c, i]).filter(([c]) => c === 'stage-write').map(([, i]) => i);
    expect(writes).toHaveLength(3);
    expect(writes[2]).toBeGreaterThan(at('build'));
  });

  it('reads its own Keychain item and never production\'s', async () => {
    const run = spikeRun();
    await runDeploy(run.deps);
    const services = run.raw.filter((r) => r.cmd === 'security').map((r) => r.args[r.args.indexOf('-s') + 1]);
    expect(services).toContain('sprinkles-spike-cloudflare-api-token');
    expect(services).not.toContain('sprinkles-cloudflare-api-token');
    const deploy = run.raw.find((r) => label(r.kind, r.cmd, r.args) === 'deploy');
    expect(deploy.opts.env.CLOUDFLARE_API_TOKEN).toBe(TOKEN);
  });

  it('shows the spike Keychain setup line when its item is missing', async () => {
    const run = spikeRun({ fail: { 'keychain-check': 44 } });
    await runDeploy(run.deps);
    expect(text(run)).toContain('-s sprinkles-spike-cloudflare-api-token -w');
    expect(text(run)).not.toContain('-s sprinkles-cloudflare-api-token -w');
  });

  it('checks the spike host, its probe and its own Worker addresses, with no www', async () => {
    const run = spikeRun();
    await runDeploy(run.deps);
    expect(run.requested.map((r) => r.url)).toEqual([
      'https://sprinkles-spike.acct.workers.dev/', 'https://abcdef01-sprinkles-spike.acct.workers.dev/',
      `https://${SPIKE_HOST}/`, `https://${SPIKE_HOST}/notebook/x`, `https://${SPIKE_HOST}/privacy`,
      `https://${SPIKE_HOST}/sw.js`, `https://${SPIKE_HOST}/manifest.webmanifest`, `https://${SPIKE_HOST}/assets/probe`, `https://${SPIKE_HOST}/assets/index-abc.js`,
      `http://${SPIKE_HOST}/`,
      'https://sprinkles-spike.acct.workers.dev/', 'https://abcdef01-sprinkles-spike.acct.workers.dev/',
    ]);
    expect(run.requested.some((r) => r.url.includes('www.'))).toBe(false);
  });

  it.each([
    ['the config', 'app/wrangler.spike.jsonc'],
    ['the Worker', 'app/worker/index.js'],
    ['the probe', 'app/spike/probe.html'],
  ])('%s missing from the commit stops at STAGE naming the commit path, before anything is built', async (_name, from) => {
    const run = spikeRun({ showMissing: [from] });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain(`STAGE FAIL ${from} is not in commit ${COMMIT.slice(0, 8)}`);
    for (const later of ['build', 'secret', 'deploy', 'versions']) expect(run.calls).not.toContain(later);
    expect(run.requested).toEqual([]);
    expect(run.removed()).toBe(1);
  });

  it('a production run names the commit path of its own config when it is missing', async () => {
    const run = makeRun({ showMissing: ['app/wrangler.jsonc'] });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain(`STAGE FAIL app/wrangler.jsonc is not in commit ${COMMIT.slice(0, 8)}`);
    expect(run.calls).not.toContain('build');
  });

  it('an alternates listing that fails names the spike Worker and command, never production\'s', async () => {
    const run = spikeRun({ fail: { versions: 1 } });
    expect(await runDeploy(run.deps)).toBe(1);
    expect(text(run)).toContain('GATE FAIL alternates: the Worker sprinkles-spike could not be listed');
    expect(text(run)).toContain('node app/scripts/deploy-spike.mjs --placeholder');
    expect(text(run)).not.toContain('npm --prefix app run deploy');
    expect(run.calls).not.toContain('deploy');
  });

  it('an address open before the upload names the spike Worker in its dashboard hint', async () => {
    const run = spikeRun({ answers: { 'https://sprinkles-spike.acct.workers.dev/': () => new Response('<div id="root"></div>', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('Check Workers & Pages > sprinkles-spike > Settings > Domains & Routes');
    expect(text(run)).not.toContain('> sprinkles >');
  });

  it('an outside check that fails after the upload names the spike Worker, never production\'s', async () => {
    const run = spikeRun({ answers: { [`https://${SPIKE_HOST}/assets/probe`]: () => new Response('<html>probe</html>', { status: 200 }) } });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(run.calls).toContain('deploy');
    expect(text(run)).toContain(`OUTSIDE FAIL https://${SPIKE_HOST}/assets/probe`);
    expect(text(run)).toContain('Check Workers & Pages > sprinkles-spike > Settings > Domains & Routes, and the Access application.');
    expect(text(run)).not.toContain('> sprinkles >');
    expect(text(run)).not.toContain('npm --prefix app run deploy');
  });

  it('versions that cannot be listed after the upload name the spike Worker', async () => {
    const run = spikeRun({ versionsSeq: [{ status: 0, stdout: JSON.stringify([{ id: 'abcdef0123456789' }]) }, { status: 1 }] });
    expect(await runDeploy(run.deps)).toBe(2);
    expect(text(run)).toContain('Check Workers & Pages > sprinkles-spike > Settings > Domains & Routes (Version URLs)');
    expect(text(run)).not.toContain('> sprinkles >');
  });

  it('--placeholder takes no probe: one fixed page, and the probe is not read from the commit', async () => {
    const run = spikeRun({ argv: ['--placeholder'] });
    expect(await runDeploy(run.deps)).toBe(0);
    expect(shows(run)).toEqual([`${COMMIT}:app/wrangler.spike.jsonc`, `${COMMIT}:app/worker/index.js`]);
    expect(run.atDeploy().dist).toEqual(['index.html']);
    expect(run.atDeploy().index).toBe(PLACEHOLDER_HTML);
  });

  it('a production run reads none of the spike files and names none of the spike items', async () => {
    const run = makeRun();
    await runDeploy(run.deps);
    expect(shows(run)).toEqual([`${COMMIT}:app/wrangler.jsonc`, `${COMMIT}:app/worker/index.js`]);
    expect(text(run)).not.toContain('spike');
    expect(run.staged.map((s) => s.rel)).toEqual(['wrangler.jsonc', 'worker/index.js']);
  });
});

describe('real git, in throwaway repositories', () => {
  const made = [];
  afterEach(() => {
    while (made.length) fs.rmSync(made.pop(), { recursive: true, force: true });
  });

  const gitIn = (cwd, ...args) => {
    const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r;
  };

  function repo(branch = 'main') {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-deploy-test-'));
    made.push(dir);
    gitIn(dir, 'init', '-b', branch);
    fs.writeFileSync(path.join(dir, 'README'), 'readme\n');
    gitIn(dir, 'add', 'README');
    gitIn(dir, 'commit', '-m', 'first');
    return dir;
  }
  const put = (dir, rel, text = 'x\n') => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  const commitFile = (dir, rel) => {
    put(dir, rel, 'one\n');
    gitIn(dir, 'add', rel);
    gitIn(dir, 'commit', '-m', `add ${rel}`);
  };
  const run = (dir, ...args) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('CLOUDFLARE_') && !k.startsWith('CF_')));
    const r = spawnSync('node', [DEPLOY_PATH, ...args], { cwd: dir, encoding: 'utf8', env });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };

  it('branch side gives exit 1 and GATE FAIL main', () => {
    const r = run(repo('side'));
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE FAIL main');
    expect(r.out).not.toContain('GATE PASS origin');
  });

  it('untracked app/x.txt gives GATE FAIL clean naming it', () => {
    const dir = repo();
    put(dir, 'app/x.txt');
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE FAIL clean');
    expect(r.out).toContain('app/x.txt');
    expect(r.out).not.toContain('GATE PASS origin');
  });

  it('untracked app/.impeccable/z gives GATE FAIL clean', () => {
    const dir = repo();
    put(dir, 'app/.impeccable/z');
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE FAIL clean');
  });

  it('only untracked .planning/a and .impeccable/b passes clean and stops at origin (no remote)', () => {
    const dir = repo();
    put(dir, '.planning/a');
    put(dir, '.impeccable/b');
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE PASS clean');
    expect(r.out).toContain('GATE FAIL origin');
    expect(r.out).not.toContain('GATE PASS origin');
  });

  it('a tracked .impeccable/config.json changed, so porcelain starts " M .impeccable/", passes clean', () => {
    const dir = repo();
    commitFile(dir, '.impeccable/config.json');
    put(dir, '.impeccable/config.json', 'two\n');
    expect(gitIn(dir, 'status', '--porcelain=v1', '-z').stdout.startsWith(' M .impeccable/config.json')).toBe(true);
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE PASS clean');
    expect(r.out).toContain('GATE FAIL origin');
    expect(r.out).not.toContain('GATE PASS origin');
  });

  it('a tracked app/y.txt changed gives GATE FAIL clean naming it', () => {
    const dir = repo();
    commitFile(dir, 'app/y.txt');
    put(dir, 'app/y.txt', 'two\n');
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE FAIL clean');
    expect(r.out).toContain('app/y.txt');
    expect(r.out).not.toContain('GATE PASS origin');
  });

  it('an argument --force gives GATE FAIL args', () => {
    const r = run(repo(), '--force');
    expect(r.code).toBe(1);
    expect(r.out).toContain('GATE FAIL args');
  });
});
