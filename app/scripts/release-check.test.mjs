// Tests for the release check (quick task 261224-dyg). A fake run replaces git, the two builds, the
// checks and the files; the real-process cases at the end start small node scripts of their own in a
// temporary folder. Nothing here starts a browser, a build or a check of the real list.
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { realFiles, runReleaseCheck, startChild } from './release-check.mjs';
import { RELEASE } from './release-checks.mjs';
import { releaseRecord } from './release-record.mjs';

const COMMIT = 'a'.repeat(40);
const TREE = 'c'.repeat(40);

const LIST = {
  checks: [
    { name: 'one', script: 'checks/one.mjs', args: [], engines: ['webkit', 'chrome'], env: { PROBE_DIST: 'central', PROBE_PLAIN: 'plain', WRANGLER: 'wrangler' }, last: 'PROBE PASS 3 checks' },
    { name: 'two', script: 'checks/two.mjs', args: ['--clash'], engines: null, env: { PROBE_DIST: 'plain' }, last: 'WALK PASS 4 checks' },
  ],
  shared: ['checks/shared.mjs'],
};

const ok = (stdout = '') => ({ status: 0, stdout, stderr: '' });
// A value, or the nth of a list of values with its last one repeated.
const nth = (value, n) => (Array.isArray(value) ? value[Math.min(n, value.length - 1)] : value);
const listedFiles = (list) => [...new Set([...list.checks.map((c) => c.script), ...list.shared])];
const entryOf = (list, args) =>
  list.checks.find((c) => args[0] === `/repo/${c.script}` && JSON.stringify(args.slice(1).filter((a) => !a.startsWith('--engine='))) === JSON.stringify(c.args));

// A run in which every check ends with its listed line. `over` replaces any part of it.
function fake(over = {}) {
  const list = over.list ?? LIST;
  const files = new Map(listedFiles(list).map((f) => [`/repo/${f}`, `// ${f}\n`]));
  for (const [file, text] of Object.entries(over.files ?? {})) files.set(file, text);
  for (const file of over.missing ?? []) files.delete(`/repo/${file}`);
  const runs = [];
  const logs = [];
  const removed = [];
  let statuses = 0;
  let trees = 0;
  let active = 0;
  let most = 0;

  const exec = (cmd, args) => {
    const rest = args[0] === '-C' ? args.slice(2) : args;
    const asked = rest.join(' ');
    if (asked === 'rev-parse --show-toplevel') return ok('/repo\n');
    if (rest[0] === 'status') return ok(nth(over.porcelain, statuses++) ?? '');
    if (asked === 'rev-parse --git-common-dir') return ok('.git\n');
    if (asked === 'rev-parse HEAD:app') return ok(`${nth(over.tree, trees++) ?? TREE}\n`);
    if (asked === 'rev-parse HEAD') return ok(`${over.commit ?? COMMIT}\n`);
    throw new Error(`unexpected ${cmd} ${args.join(' ')}`);
  };

  const fsFake = {
    mkdtemp: () => '/scratch/r1',
    mkdir() {},
    read(file) {
      if (!files.has(file)) throw new Error(`ENOENT ${file}`);
      return files.get(file);
    },
    write: (file, text) => files.set(file, text),
    remove(target) {
      removed.push(target);
      for (const key of [...files.keys()]) if (key === target || key.startsWith(`${target}/`)) files.delete(key);
    },
    exists: (file) => files.has(file),
  };

  const records = () => [...files.keys()].filter((k) => k.includes('/release-check/'));

  const start = (cmd, args, opts) => {
    const run = { cmd, args, ...opts, recordsThen: records() };
    runs.push(run);
    active += 1;
    most = Math.max(most, active);
    const answer = { status: 0, last: cmd === 'npm' ? 'built in 1s' : entryOf(list, args)?.last, ...over.result?.(run) };
    files.set(opts.logFile, `some output\n${answer.last}\n`);
    over.during?.(run, files);
    return {
      done: Promise.resolve().then(() => {
        active -= 1;
        return { status: answer.status, timedOut: false };
      }),
      stop() {},
    };
  };

  const deps = {
    argv: over.argv ?? [],
    cwd: '/repo/app',
    env: { PATH: '/usr/bin', HOME: '/home/tester', WALK_SHOTS: '/tmp/shots', SPRINKLES_CENTRAL: 'on', CLOUDFLARE_API_TOKEN: 'secret' },
    exec,
    start,
    files: fsFake,
    log: (line) => logs.push(line),
    list,
    signals: new EventEmitter(),
    now: () => 0,
  };
  const git = (...args) => exec('git', ['-C', '/repo', ...args]);
  const record = () => releaseRecord({ root: '/repo', git, read: fsFake.read, list }).path;
  const checks = () => runs.filter((r) => r.cmd !== 'npm');
  return { deps, files, runs, checks, logs, removed, records, record, most: () => most };
}

const text = (run) => run.logs.join('\n');

describe('release-check: refusals before any check', () => {
  it.each([[['--force']], [['one']]])('the argument %j is refused', async (argv) => {
    const run = fake({ argv });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.logs.at(-1)).toContain('RELEASE CHECK FAIL');
    expect(run.logs.at(-1)).toContain(argv[0]);
    expect(run.runs).toEqual([]);
    expect(run.records()).toEqual([]);
  });

  it('a dirty path outside .planning/ and .impeccable/ is refused and named', async () => {
    const run = fake({ porcelain: ' M app/src/x.js\0?? notes.md\0' });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.logs.at(-1)).toContain('RELEASE CHECK FAIL');
    expect(run.logs.at(-1)).toContain('app/src/x.js');
    expect(run.runs).toEqual([]);
    expect(run.records()).toEqual([]);
  });

  it('a change under .planning/ or .impeccable/ is not dirty', async () => {
    const run = fake({ porcelain: ' M .impeccable/config.json\0?? .planning/a\0' });
    expect(await runReleaseCheck(run.deps)).toBe(0);
  });

  it.each(['central', 'plain'])('a failed %s build runs no check and leaves no record', async (which) => {
    const run = fake({ result: (r) => (r.cmd === 'npm' && r.args.includes(`/scratch/r1/${which}`) ? { status: 1 } : {}) });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.checks()).toEqual([]);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toBe(`RELEASE CHECK FAIL: build ${which}; output in /scratch/r1`);
  });
});

describe('release-check: a full pass', () => {
  it('makes the two builds, runs every listed check once and one at a time, then writes the record', async () => {
    const run = fake({ list: RELEASE });
    const recordPath = run.record();
    expect(await runReleaseCheck(run.deps)).toBe(0);

    const builds = run.runs.filter((r) => r.cmd === 'npm');
    expect(builds.map((r) => r.args)).toEqual([
      ['--prefix', 'app', 'run', 'build', '--', '--outDir', '/scratch/r1/central', '--emptyOutDir'],
      ['--prefix', 'app', 'run', 'build', '--', '--outDir', '/scratch/r1/plain', '--emptyOutDir'],
    ]);
    expect(run.runs.slice(0, 2)).toEqual(builds);

    const listed = RELEASE.checks.flatMap((c) => (c.engines ?? [null]).map((engine) => [`/repo/${c.script}`, ...c.args, ...(engine ? [`--engine=${engine}`] : [])]));
    expect(run.checks().map((r) => r.args)).toEqual(listed);
    expect(listed).toHaveLength(35);
    for (const r of run.runs) expect(r.cwd).toBe('/repo');
    expect(run.most()).toBe(1);

    for (const r of run.runs) expect(r.recordsThen).toEqual([]);
    expect(run.records()).toEqual([recordPath]);
    const record = JSON.parse(run.files.get(recordPath));
    expect(record.commit).toBe(COMMIT);
    expect(record.time).toBe('1970-01-01T00:00:00.000Z');
    expect(record.lines).toContain('PASS 261224-b6t webkit 0s');

    expect(run.logs.at(-1)).toBe('RELEASE CHECK PASS');
    expect(text(run)).toContain('PASS 261224-b6q both 0s');
    expect(run.removed).toContain('/scratch/r1');
    expect(run.deps.signals.eventNames()).toEqual([]);
  });

  it('gives each run exactly its listed environment and a TMPDIR of its own', async () => {
    const run = fake();
    await runReleaseCheck(run.deps);
    const values = { central: '/scratch/r1/central', plain: '/scratch/r1/plain', wrangler: '/repo/app/node_modules/.bin/wrangler' };
    for (const r of run.checks()) {
      const named = Object.fromEntries(Object.entries(entryOf(LIST, r.args).env).map(([name, which]) => [name, values[which]]));
      expect(r.env).toEqual({ PATH: '/usr/bin', HOME: '/home/tester', TMPDIR: r.env.TMPDIR, ...named });
    }
    const [central, plain] = run.runs;
    expect(central.env).toEqual({ PATH: '/usr/bin', HOME: '/home/tester', TMPDIR: central.env.TMPDIR, SPRINKLES_CENTRAL: 'on' });
    expect(plain.env).toEqual({ PATH: '/usr/bin', HOME: '/home/tester', TMPDIR: plain.env.TMPDIR });
    const tmp = run.runs.map((r) => r.env.TMPDIR);
    expect(new Set(tmp).size).toBe(tmp.length);
    for (const dir of tmp) expect(dir.startsWith('/scratch/r1/')).toBe(true);
  });
});

describe('release-check: a failure', () => {
  const firstWebkit = (r) => r.args.join(' ') === '/repo/checks/one.mjs --engine=webkit';

  it.each([
    ['a non-zero exit with the right last line', { status: 1 }, 'PROBE PASS 3 checks'],
    ['exit 0 with another count', { last: 'PROBE PASS 2 checks' }, 'PROBE PASS 2 checks'],
    ['a last line that only starts like the listed one', { last: 'PROBE PASS 3 checks, 1 skipped' }, 'PROBE PASS 3 checks, 1 skipped'],
    ['a check that ran nothing', { last: 'PASS 0 checks' }, 'PASS 0 checks'],
  ])('%s fails its check, the later checks run once each, and no record is left', async (_name, answer, last) => {
    const run = fake({ result: (r) => (firstWebkit(r) ? answer : {}) });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(text(run)).toContain(`FAIL one webkit 0s: ${last}`);
    expect(run.checks().map((r) => r.args.join(' '))).toEqual([
      '/repo/checks/one.mjs --engine=webkit',
      '/repo/checks/one.mjs --engine=chrome',
      '/repo/checks/two.mjs --clash',
    ]);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toBe('RELEASE CHECK FAIL: one webkit; output in /scratch/r1');
    expect(run.removed).not.toContain('/scratch/r1');
  });

  it('a missing script fails its check, the later checks still run, and no record is left', async () => {
    const run = fake({ missing: ['checks/one.mjs'] });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(text(run)).toContain('FAIL one webkit 0s: the script is missing: checks/one.mjs');
    expect(text(run)).toContain('PASS two both 0s');
    expect(run.checks().map((r) => r.args[0])).toEqual(['/repo/checks/two.mjs']);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toBe('RELEASE CHECK FAIL: one webkit, one chrome; output in /scratch/r1');
  });

  it('a shared file that cannot be read leaves no record although every check passed', async () => {
    const run = fake({ missing: ['checks/shared.mjs'] });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toContain('RELEASE CHECK FAIL: checks/shared.mjs cannot be read');
  });

  it('every failure is named in the last line', async () => {
    const run = fake({ result: (r) => (r.cmd === 'npm' ? {} : { status: 1 }) });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.logs.at(-1)).toBe('RELEASE CHECK FAIL: one webkit, one chrome, two both; output in /scratch/r1');
  });

  it('removes an older record under the same key and keeps one under another key', async () => {
    const path_ = fake().record();
    const other = '/repo/.git/release-check/other.json';
    const run = fake({ files: { [path_]: '{}', [other]: '{}' }, result: (r) => (r.cmd === 'npm' ? {} : { status: 1 }) });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.records()).toEqual([other]);
    for (const r of run.runs) expect(r.recordsThen).toEqual([other]);
  });

  it('a tree that is dirty at the end is a FAIL with no record', async () => {
    const run = fake({ porcelain: ['', ' M app/src/x.js\0'] });
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toContain('RELEASE CHECK FAIL');
    expect(run.logs.at(-1)).toContain('app/src/x.js');
    expect(run.logs.at(-1)).toContain('output in /scratch/r1');
  });

  it.each([
    ['another app/ tree', { tree: [TREE, 'd'.repeat(40)] }],
    ['a changed script', { during: (r, files) => files.set('/repo/checks/two.mjs', '// edited\n') }],
  ])('%s at the end is a FAIL with no record', async (_name, over) => {
    const run = fake(over);
    expect(await runReleaseCheck(run.deps)).toBe(1);
    expect(run.records()).toEqual([]);
    expect(run.logs.at(-1)).toBe('RELEASE CHECK FAIL: app/ or a script changed during the run; output in /scratch/r1');
  });
});

describe('the key', () => {
  const git = (over = {}) => (...args) => {
    if (args[1] === '--git-common-dir') return ok(`${over.common ?? '.git'}\n`);
    if (args[1] === 'HEAD:app') return over.noTree ? { status: 128, stdout: '', stderr: '' } : ok(`${over.tree ?? TREE}\n`);
    return ok(`${over.commit ?? COMMIT}\n`);
  };
  const bytes = (changed = {}) => (file) => changed[file] ?? `// ${file}\n`;
  const key = (over = {}, changed, list = LIST) => releaseRecord({ root: '/repo', git: git(over), read: bytes(changed), list });

  it('is a file under the common git directory named by the app/ tree and a digest', () => {
    expect(key().path).toMatch(new RegExp(`^/repo/\\.git/release-check/${TREE}-[0-9a-f]{64}\\.json$`));
    expect(key({ common: '/main/.git' }).path.startsWith('/main/.git/release-check/')).toBe(true);
  });

  it('is the same for another commit with the same app/ tree', () => {
    expect(key().path).toContain('/release-check/');
    expect(key({ commit: 'b'.repeat(40) }).path).toBe(key().path);
  });

  it('differs when the tree, an entry, a script or a shared file changes', () => {
    const entry = { ...LIST, checks: [{ ...LIST.checks[0], last: 'PROBE PASS 4 checks' }, LIST.checks[1]] };
    const paths = [
      key().path,
      key({ tree: 'd'.repeat(40) }).path,
      key({}, {}, entry).path,
      key({}, { '/repo/checks/one.mjs': '// edited\n' }).path,
      key({}, { '/repo/checks/shared.mjs': '// edited\n' }).path,
    ];
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('gives a reason and no path for a file that cannot be read, without throwing', () => {
    const read = (file) => {
      if (file.endsWith('shared.mjs')) throw new Error('ENOENT');
      return 'x';
    };
    const answer = releaseRecord({ root: '/repo', git: git(), read, list: LIST });
    expect(answer.path).toBeUndefined();
    expect(answer.reason).toBe('checks/shared.mjs cannot be read');
  });

  it('gives a reason and no path when git cannot name the app/ tree', () => {
    const answer = key({ noTree: true });
    expect(answer.path).toBeUndefined();
    expect(answer.reason).toContain('git');
  });
});

describe('real processes', () => {
  let dir;
  let pids = [];

  // A node script that starts a detached grandchild, writes both ids beside itself and waits.
  const HANG = `import { spawn } from 'node:child_process';
import fs from 'node:fs';
const grandchild = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { detached: true, stdio: 'ignore' });
fs.writeFileSync(new URL('./pids.json', import.meta.url), JSON.stringify([process.pid, grandchild.pid]));
console.log('waiting');
setInterval(() => {}, 1000);
`;
  const REAL = {
    checks: [
      { name: 'hang', script: 'hang.mjs', args: [], engines: null, env: {}, last: 'PROBE PASS 1 checks' },
      { name: 'quick', script: 'quick.mjs', args: [], engines: null, env: {}, last: 'PROBE PASS 1 checks' },
    ],
    shared: [],
  };

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-release-test-'));
    fs.writeFileSync(path.join(dir, 'hang.mjs'), HANG);
    fs.writeFileSync(path.join(dir, 'quick.mjs'), "console.log('PROBE PASS 1 checks');\n");
  });
  afterEach(() => {
    for (const pid of pids) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        // already gone
      }
    }
    pids = [];
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const alive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  const started = async () => {
    for (let i = 0; i < 400; i += 1) {
      try {
        pids = JSON.parse(fs.readFileSync(path.join(dir, 'pids.json'), 'utf8'));
        return pids;
      } catch {
        await sleep(25);
      }
    }
    throw new Error('the child never started');
  };
  const expectGone = async () => {
    expect(pids).toHaveLength(2);
    for (let i = 0; i < 200 && pids.some(alive); i += 1) await sleep(25);
    expect(pids.filter(alive)).toEqual([]);
  };

  // The command with real checks and real files; git is faked and the two builds do nothing.
  function command(over = {}) {
    const logs = [];
    const signals = new EventEmitter();
    const exec = (cmd, args) => {
      const rest = args[0] === '-C' ? args.slice(2) : args;
      if (rest[1] === '--show-toplevel') return ok(`${dir}\n`);
      if (rest[1] === '--git-common-dir') return ok('.git\n');
      if (rest[1] === 'HEAD:app') return ok(`${TREE}\n`);
      if (rest[0] === 'status') return ok('');
      return ok(`${COMMIT}\n`);
    };
    const scratch = path.join(dir, 'scratch');
    const deps = {
      argv: [],
      cwd: dir,
      env: { PATH: process.env.PATH, HOME: process.env.HOME },
      exec,
      start: (cmd, args, opts) => (cmd === 'npm' ? { done: Promise.resolve({ status: 0, timedOut: false }), stop() {} } : startChild(cmd, args, opts)),
      files: { ...realFiles, mkdtemp: () => (fs.mkdirSync(scratch), scratch) },
      log: (line) => logs.push(line),
      list: REAL,
      signals,
      ...over,
    };
    const record = releaseRecord({ root: dir, git: (...args) => exec('git', args), read: realFiles.read, list: REAL }).path;
    return { deps, logs, signals, scratch, record };
  }

  it('stopping a child leaves neither it nor its detached grandchild', async () => {
    const child = startChild(process.execPath, [path.join(dir, 'hang.mjs')], { cwd: dir, env: { PATH: process.env.PATH }, logFile: path.join(dir, 'log'), limitMs: 60000 });
    await started();
    expect(pids.filter(alive)).toEqual(pids);
    child.stop();
    expect((await child.done).timedOut).toBe(false);
    await expectGone();
  }, 30000);

  it('a check past its limit is stopped with its whole tree and fails with TIMEOUT, and the next one runs', async () => {
    const run = command({ limitMs: 3000 });
    const done = runReleaseCheck(run.deps);
    await started();
    expect(await done).toBe(1);
    await expectGone();
    expect(run.logs.join('\n')).toMatch(/^FAIL hang both \d+s: TIMEOUT after 3s, stopped; last line: waiting$/m);
    expect(run.logs.join('\n')).toMatch(/^PASS quick both \d+s$/m);
    expect(run.logs.at(-1)).toBe(`RELEASE CHECK FAIL: hang both; output in ${run.scratch}`);
    expect(fs.existsSync(run.record)).toBe(false);
  }, 30000);

  it.each(['SIGINT', 'SIGTERM', 'SIGHUP'])('%s leaves no process, no scratch folder and no record', async (signal) => {
    const run = command();
    fs.mkdirSync(path.dirname(run.record), { recursive: true });
    fs.writeFileSync(run.record, '{}');
    const done = runReleaseCheck(run.deps);
    await started();
    run.signals.emit(signal);
    run.signals.emit(signal); // npm forwards the signal the terminal already sent
    expect(await done).toBe(130);
    await expectGone();
    expect(run.logs.at(-1)).toBe(`RELEASE CHECK FAIL: interrupted by ${signal}; no record`);
    expect(run.logs.join('\n')).not.toContain('quick');
    expect(fs.existsSync(run.scratch)).toBe(false);
    expect(fs.existsSync(run.record)).toBe(false);
    expect(run.signals.eventNames()).toEqual([]);
  }, 30000);
});
