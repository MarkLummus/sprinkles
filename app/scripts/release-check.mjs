// `npm --prefix app run release-check`: the two builds, then every check of release-checks.mjs, once
// each and one at a time. Only a full pass leaves a record, and deploy refuses without it. It takes no
// argument. Each child gets a listed environment, never the shell's, so no token reaches a check.
// app/dist is not touched: both builds go to a scratch folder, which a pass or an interrupt removes
// and a failure keeps.
//
// Exit codes: 0 pass; 1 fail or refused; 130 interrupted.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { dirtyPaths } from './deploy-checks.mjs';
import { RELEASE } from './release-checks.mjs';
import { releaseRecord } from './release-record.mjs';

// A check that hangs must not hang the command.
const LIMIT_MS = 20 * 60 * 1000;
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];

// Kills a process and everything it started. A walk's wrangler has a process group of its own, so
// killing the walk's group would leave it: each process found is stopped, so it can start no more,
// its children are listed by parent id, and then all are killed.
export function stopTree(pid) {
  const signal = (target, name) => {
    try {
      process.kill(target, name);
    } catch {
      // already gone
    }
  };
  const found = new Set();
  let next = [pid];
  while (next.length > 0) {
    for (const one of next) {
      signal(one, 'SIGSTOP');
      found.add(one);
    }
    const table = spawnSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' }).stdout ?? '';
    next = table
      .split('\n')
      .map((line) => line.trim().split(/\s+/).map(Number))
      .filter(([child, parent]) => found.has(parent) && !found.has(child))
      .map(([child]) => child);
  }
  for (const one of found) signal(one, 'SIGKILL');
}

// One child, its output in logFile. `done` resolves when it has ended; `stop` ends it and its tree.
export function startChild(cmd, args, { cwd, env, logFile, limitMs }) {
  const out = fs.openSync(logFile, 'w');
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', out, out] });
  fs.closeSync(out);
  let over = false;
  let timedOut = false;
  const stop = () => {
    if (!over && child.pid) stopTree(child.pid);
  };
  const timer = setTimeout(() => {
    timedOut = true;
    stop();
  }, limitMs);
  const done = new Promise((resolve) => {
    const end = (status) => {
      over = true;
      clearTimeout(timer);
      resolve({ status, timedOut });
    };
    child.on('error', () => end(null));
    child.on('exit', end);
  });
  return { done, stop };
}

export const realFiles = {
  mkdtemp: () => fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-release-')),
  mkdir: (dir) => fs.mkdirSync(dir, { recursive: true }),
  read: (file) => fs.readFileSync(file, 'utf8'),
  write: (file, text) => fs.writeFileSync(file, text),
  remove: (target) => fs.rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }),
  exists: fs.existsSync,
};

export async function runReleaseCheck(deps = {}) {
  const d = {
    argv: process.argv.slice(2),
    cwd: process.cwd(),
    env: process.env,
    exec: (cmd, args, opts = {}) => {
      const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
      return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
    },
    start: startChild,
    files: realFiles,
    log: console.log,
    list: RELEASE,
    limitMs: LIMIT_MS,
    signals: process,
    now: Date.now,
    ...deps,
  };
  const { log, files } = d;
  const refuse = (why) => {
    log(`RELEASE CHECK FAIL: ${why}`);
    return 1;
  };

  if (d.argv.length > 0) return refuse(`it takes no argument, got ${d.argv[0]}`);
  const top = d.exec('git', ['rev-parse', '--show-toplevel'], { cwd: d.cwd });
  const root = top.stdout.trim();
  if (top.status !== 0 || root === '') return refuse('not inside a git repository');
  const git = (...args) => d.exec('git', ['-C', root, ...args]);

  // Deploy's clean rule, by its own arguments.
  const unclean = () => {
    const status = git('status', '--porcelain=v1', '-z', '--untracked-files=all');
    if (status.status !== 0) return 'git status failed';
    const dirty = dirtyPaths(status.stdout);
    if (dirty.length === 0) return null;
    const more = dirty.length > 10 ? `, and ${dirty.length - 10} more` : '';
    return `uncommitted outside .planning/ and .impeccable/: ${dirty.slice(0, 10).join(', ')}${more}`;
  };
  const dirtyAtStart = unclean();
  if (dirtyAtStart) return refuse(dirtyAtStart);

  const key = () => releaseRecord({ root, git, read: files.read, list: d.list });
  const before = key();
  // A file of the list that cannot be read is left to its check to show; anything else ends here.
  if (before.reason && !before.unreadable) return refuse(before.reason);
  // So a run that fails or is stopped leaves no pass behind for this key.
  if (before.path) files.remove(before.path);

  let interrupted = null;
  let running = null;
  const handlers = SIGNALS.map((name) => [
    name,
    () => {
      interrupted ??= name;
      running?.stop();
    },
  ]);
  for (const [name, handler] of handlers) d.signals.on(name, handler);

  const lines = [];
  const failures = [];
  const say = (line) => {
    lines.push(line);
    log(line);
  };
  let scratch;
  let runs = 0;

  // One run: its own TMPDIR, its own log, one line. It passes on exit 0 and, for a check, on exactly
  // the listed last line. Nothing is run a second time.
  const run = async (name, engine, cmd, args, env, last) => {
    const label = `${name} ${engine}`;
    const logFile = path.join(scratch, `${name}-${engine}.log`);
    runs += 1;
    // A short name: the checks make folders of their own under it.
    const tmp = path.join(scratch, `t${runs}`);
    files.mkdir(tmp);
    const began = d.now();
    running = d.start(cmd, args, { cwd: root, env: { PATH: d.env.PATH, HOME: d.env.HOME, TMPDIR: tmp, ...env }, logFile, limitMs: d.limitMs });
    const { status, timedOut } = await running.done;
    running = null;
    if (interrupted) return false;
    let output = '';
    try {
      output = files.read(logFile);
    } catch {
      // no log: the last line is empty
    }
    const seen = output.replace(/\n+$/, '').split('\n').at(-1);
    const seconds = Math.round((d.now() - began) / 1000);
    if (!timedOut && status === 0 && (last === undefined || seen === last)) {
      say(`PASS ${label} ${seconds}s`);
      return true;
    }
    const why = timedOut ? `TIMEOUT after ${Math.round(d.limitMs / 1000)}s, stopped; last line: ${seen}` : seen;
    say(`FAIL ${label} ${seconds}s: ${why}`);
    failures.push(label);
    return false;
  };

  const work = async () => {
    // Only the first build holds the central store.
    for (const [name, env] of [['central', { SPRINKLES_CENTRAL: 'on' }], ['plain', {}]]) {
      const args = ['--prefix', 'app', 'run', 'build', '--', '--outDir', path.join(scratch, name), '--emptyOutDir'];
      if (!(await run('build', name, 'npm', args, env)) || interrupted) return;
    }
    const values = {
      central: path.join(scratch, 'central'),
      plain: path.join(scratch, 'plain'),
      wrangler: path.join(root, 'app', 'node_modules', '.bin', 'wrangler'),
    };
    for (const check of d.list.checks) {
      for (const engine of check.engines ?? [null]) {
        const script = path.join(root, check.script);
        if (!files.exists(script)) {
          say(`FAIL ${check.name} ${engine ?? 'both'} 0s: the script is missing: ${check.script}`);
          failures.push(`${check.name} ${engine ?? 'both'}`);
          continue;
        }
        const args = [script, ...check.args, ...(engine ? [`--engine=${engine}`] : [])];
        const env = Object.fromEntries(Object.entries(check.env).map(([variable, which]) => [variable, values[which]]));
        await run(check.name, engine ?? 'both', process.execPath, args, env, check.last);
        if (interrupted) return;
      }
    }
  };

  try {
    scratch = files.mkdtemp();
    await work();
    if (interrupted) {
      files.remove(scratch);
      log(`RELEASE CHECK FAIL: interrupted by ${interrupted}; no record`);
      return 130;
    }
    let record;
    if (failures.length === 0) {
      // What passed must still be what is on disk.
      const dirty = unclean();
      record = key();
      if (dirty) failures.push(dirty);
      else if (record.reason) failures.push(record.reason);
      else if (record.path !== before.path) failures.push('app/ or a script changed during the run');
    }
    if (failures.length > 0) return refuse(`${failures.join(', ')}; output in ${scratch}`);
    const commit = git('rev-parse', 'HEAD').stdout.trim();
    files.mkdir(path.dirname(record.path));
    files.write(record.path, `${JSON.stringify({ commit, time: new Date(d.now()).toISOString(), lines }, null, 2)}\n`);
    files.remove(scratch);
    log('RELEASE CHECK PASS');
    return 0;
  } catch (error) {
    running?.stop();
    return refuse(`unexpected error: ${error?.message ?? error}${scratch ? `; output in ${scratch}` : ''}`);
  } finally {
    for (const [name, handler] of handlers) d.signals.off(name, handler);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runReleaseCheck().then((code) => process.exit(code));
}
