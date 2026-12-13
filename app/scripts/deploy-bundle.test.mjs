// Phase 16, STORE-06: the real bundle. deploy.test.mjs fakes wrangler; this file spawns the real
// binary, with no fake exec or spawn, over a staged copy of the working tree's Worker, because only
// the real dry run shows that an import resolves and that wrangler still words its migration list as
// MIGRATE reads it. It reads no account (bundleEnv carries no token) and needs no network. It runs in
// the default suite, so the deploy's own tests gate runs it before every deploy.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { bundleArgs, bundleEnv, migrationsLeft, stagedWorkerFiles } from './deploy-checks.mjs';
import { realStage } from './deploy.mjs';

// scripts/ -> app/ -> repo root. The suite runs from app/, where an app/worker pathspec lists nothing.
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const APP = path.join(ROOT, 'app');
const WRANGLER = path.join(APP, 'node_modules', '.bin', 'wrangler');
const TIMEOUT = 60_000;
const PLACEHOLDER_ID = '00000000-0000-0000-0000-000000000000';

const made = [];
afterEach(() => {
  while (made.length) realStage.remove(made.pop());
});

function newStage() {
  const dir = realStage.make();
  made.push(dir);
  return dir;
}

// The working tree's Worker as the deploy would stage it: tracked and new files alike, so a file
// counts before it is committed.
function workerFiles() {
  const listed = spawnSync('git', ['-C', ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', '--', 'app/worker'], { encoding: 'utf8' });
  const files = listed.status === 0 ? stagedWorkerFiles(listed.stdout.split('\n').filter(Boolean)) : [];
  if (!files.includes('worker/index.js')) {
    throw new Error(`git -C ${ROOT} ls-files -- app/worker did not list app/worker/index.js (exit ${listed.status}): ${listed.stderr}`);
  }
  return files;
}

// The staged tree of a deploy: wrangler.jsonc, the Worker files, one line of dist, and optionally the
// node_modules link. `replace` swaps a staged file's text.
function stageWorker({ link, replace = {} }) {
  const dir = newStage();
  realStage.write(dir, 'wrangler.jsonc', fs.readFileSync(path.join(APP, 'wrangler.jsonc'), 'utf8'));
  for (const file of workerFiles()) {
    realStage.write(dir, file, replace[file] ?? fs.readFileSync(path.join(APP, file), 'utf8'));
  }
  realStage.write(dir, 'dist/index.html', '<!doctype html><title>Nothing here</title>\n');
  if (link) realStage.link(dir, 'node_modules', path.join(APP, 'node_modules'));
  return dir;
}

// Wrangler as a child with stdin closed and its output captured, with the bundle's env.
function wrangler(cwd, args) {
  const r = spawnSync(WRANGLER, args, { cwd, env: bundleEnv(process.env), encoding: 'utf8', input: '', timeout: TIMEOUT, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, output: `${r.stdout ?? ''}\n${r.stderr ?? ''}` };
}

describe('the real dry-run bundle of the staged Worker', () => {
  it('bundles the working tree Worker with the node_modules link', () => {
    const dir = stageWorker({ link: true });
    const r = wrangler(dir, bundleArgs(dir));
    expect(r.status, r.output).toBe(0);
    expect(fs.existsSync(path.join(dir, 'bundle', 'index.js'))).toBe(true);
    // Phase 16: the Worker imports jose, so its verifier is in the bundle, resolved through the link.
    expect(fs.readFileSync(path.join(dir, 'bundle', 'index.js'), 'utf8')).toContain('jwtVerify');
  }, TIMEOUT);

  it('a package import bundles with the link and fails with Could not resolve without it', () => {
    const replace = { 'worker/index.js': "import { openDB } from 'idb';\nexport default { fetch: () => new Response(String(typeof openDB)) };\n" };
    const linked = stageWorker({ link: true, replace });
    const withLink = wrangler(linked, bundleArgs(linked));
    expect(withLink.status, withLink.output).toBe(0);
    expect(fs.readFileSync(path.join(linked, 'bundle', 'index.js'), 'utf8')).toContain('openDB');

    const bare = stageWorker({ link: false, replace });
    const without = wrangler(bare, bundleArgs(bare));
    expect(without.status).not.toBe(0);
    expect(without.output).toContain('Could not resolve');
  }, TIMEOUT);

  it('removing the stage takes the link and leaves app/node_modules whole', () => {
    const dir = stageWorker({ link: true });
    realStage.remove(dir);
    expect(fs.existsSync(dir)).toBe(false);
    expect(fs.existsSync(WRANGLER)).toBe(true);
  }, TIMEOUT);
});

// MIGRATE reads wrangler's words, so a changed wording must fail here before it fails a deploy
// (review round 2 F13). --local: no account, no network.
describe("wrangler's migration list words, measured with --local", () => {
  it('list says some before the apply and none after it', () => {
    const dir = newStage();
    realStage.write(
      dir,
      'wrangler.jsonc',
      JSON.stringify({ name: 'fixture', d1_databases: [{ binding: 'DB', database_name: 'sprinkles', database_id: PLACEHOLDER_ID, migrations_dir: 'migrations' }] }),
    );
    realStage.write(dir, 'migrations/0001_fixture.sql', 'CREATE TABLE fixture (id INTEGER PRIMARY KEY);\n');
    realStage.link(dir, 'node_modules', path.join(APP, 'node_modules'));

    const before = wrangler(dir, ['d1', 'migrations', 'list', 'DB', '--local']);
    expect(before.status, before.output).toBe(0);
    expect(migrationsLeft(before.output)).toBe('some');

    const applied = wrangler(dir, ['d1', 'migrations', 'apply', 'DB', '--local']);
    expect(applied.status, applied.output).toBe(0);

    const after = wrangler(dir, ['d1', 'migrations', 'list', 'DB', '--local']);
    expect(after.status, after.output).toBe(0);
    expect(migrationsLeft(after.output)).toBe('none');
  }, TIMEOUT);
});
