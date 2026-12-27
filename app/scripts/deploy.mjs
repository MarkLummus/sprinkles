// Phase 14, HOST-02: Mark's one deploy command, `npm --prefix app run deploy`.
// Gates (among them ESLint and a recorded pass of `release-check` for this app/ tree), suite, a build
// staged from the gated commit, a real dry-run bundle of the staged Worker (Phase 16), Keychain, the
// remote migrations, wrangler, then the check from outside the login. Its one argument, --placeholder,
// uploads one fixed page instead of the build: it then asks for no release check, no alternates gate
// and no migration, and the commit's Worker still goes up with it. It skips no other gate, the suite,
// the dist checks or the outside check. The token lives only in a local variable and in the env
// option of wrangler's child process (D-11).
//
// Exit codes: 0 deployed and every outside line passed; 1 refused with no address shown open, or
// wrangler deploy failed while every outside line passed; 2 an address could not be shown to be
// behind the login (after the upload, or, from the alternates gate, before it: then nothing was
// uploaded).
//
// The spike host of Phase 15 was removed in plan 15-11.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  KEYCHAIN_ACCOUNT,
  KEYCHAIN_TOKEN,
  MAIN_HOST,
  OUTSIDE_USER_AGENT,
  PLACEHOLDER_HTML,
  SHELL_TOKEN_NAMES,
  TEAM_HOST,
  WORKERS_DEV_SUBDOMAIN,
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
import { releaseRecord } from './release-record.mjs';

const BINARY_FILE = /\.(woff2|woff|ttf|otf)$/i;
const ENV_FILE = /(^|\/)\.(env|dev\.vars)/;

// stdout exactly as the child wrote it; a call site trims only a one-line answer.
function realExec(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

function realSpawn(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  return { status: r.status, error: r.error };
}

// A symbolic link (the stage's node_modules) and wrangler's own working state (.wrangler) are not
// staged files: the digest covers the files the deploy put there, dist and the bundle.
function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink() || entry.name === '.wrangler') continue;
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push({ name: path.relative(base, full).split(path.sep).join('/'), bytes: fs.readFileSync(full) });
  }
  return out;
}

export const realStage = {
  make: () => fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-deploy-')),
  write(dir, relPath, text) {
    const file = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  },
  // A directory link, so the stage reaches the packages without a copy or an install.
  link: (dir, name, target) => fs.symlinkSync(target, path.join(dir, name), 'dir'),
  list: (dir) => listFiles(dir),
  remove: (dir) => fs.rmSync(dir, { recursive: true, force: true }),
};

async function readBody(res, limit) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel().catch(() => {});
  return text;
}

// One request from outside: no cookie, no redirect followed, a descriptive user-agent.
async function probe(fetchFn, url) {
  try {
    const res = await fetchFn(url, {
      redirect: 'manual',
      headers: { accept: 'text/html', 'user-agent': OUTSIDE_USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    return {
      status: res.status,
      location: res.headers.get('location'),
      mitigated: res.headers.get('cf-mitigated'),
      body: await readBody(res, 64 * 1024),
    };
  } catch (error) {
    return { error: String(error?.cause?.code ?? error?.name ?? error?.message ?? 'error') };
  }
}

export async function runDeploy(deps = {}) {
  const d = {
    argv: process.argv.slice(2),
    cwd: process.cwd(),
    user: os.userInfo().username,
    env: process.env,
    config: { mainHost: MAIN_HOST, teamHost: TEAM_HOST, workersDevSubdomain: WORKERS_DEV_SUBDOMAIN },
    exec: realExec,
    spawn: realSpawn,
    fetch: globalThis.fetch,
    exists: fs.existsSync,
    read: (file) => fs.readFileSync(file, 'utf8'),
    stage: realStage,
    log: console.log,
    ...deps,
  };
  const { log } = d;
  const gateFail = (name, reason) => {
    log(`GATE FAIL ${name}: ${reason}`);
    return 1;
  };

  // 1. args: exactly one argument is accepted, --placeholder; any other, or more than one, is refused.
  const placeholder = d.argv.length === 1 && d.argv[0] === '--placeholder';
  if (d.argv.length > 0 && !placeholder) return gateFail('args', `unknown argument ${d.argv[0]}`);
  log('GATE PASS args');
  if (placeholder) log('MODE placeholder: one fixed page, no part of the app');

  // 2. root.
  const top = d.exec('git', ['rev-parse', '--show-toplevel'], { cwd: d.cwd });
  const root = top.stdout.trim();
  if (top.status !== 0 || root === '') return gateFail('root', 'not inside a git repository');
  const git = (...args) => d.exec('git', ['-C', root, ...args]);

  // 3. main.
  const branch = git('branch', '--show-current').stdout.trim();
  if (branch !== 'main') return gateFail('main', `on ${branch || 'no branch'}, not main`);
  log('GATE PASS main');

  // 4. clean (D-21): git's output is read untrimmed.
  const status = git('status', '--porcelain=v1', '-z', '--untracked-files=all');
  if (status.status !== 0) return gateFail('clean', 'git status failed');
  const dirty = dirtyPaths(status.stdout);
  if (dirty.length > 0) {
    const more = dirty.length > 10 ? `, and ${dirty.length - 10} more` : '';
    return gateFail('clean', `uncommitted outside .planning/ and .impeccable/: ${dirty.slice(0, 10).join(', ')}${more}`);
  }
  log('GATE PASS clean');

  // 4b. env-files (HOST-05): no .env* or .dev.vars* file is tracked.
  const tracked = git('ls-files', '-z');
  if (tracked.status !== 0) return gateFail('env-files', 'git ls-files failed');
  const envFiles = tracked.stdout.split('\0').filter((p) => ENV_FILE.test(p));
  if (envFiles.length > 0) return gateFail('env-files', `tracked: ${envFiles.join(', ')}`);
  log('GATE PASS env-files');

  // 5. origin: main equals origin/main after a fetch.
  const fetched = d.exec('git', ['-C', root, 'fetch', 'origin', 'main'], {
    env: { ...d.env, GIT_TERMINAL_PROMPT: '0' },
  });
  if (fetched.status !== 0) return gateFail('origin', 'git fetch origin main failed');
  const localMain = git('rev-parse', 'main').stdout.trim();
  const remoteMain = git('rev-parse', 'origin/main').stdout.trim();
  if (localMain === '' || localMain !== remoteMain) {
    return gateFail('origin', 'local main does not equal origin/main');
  }
  const commit = localMain;
  log('GATE PASS origin');

  // 6. shell-env: wrangler reads each of these (D-11: the token is never in a shell profile).
  const inShell = SHELL_TOKEN_NAMES.filter((name) => d.env[name]);
  if (inShell.length > 0) {
    return gateFail('shell-env', `${inShell.join(', ')} is set in this shell; unset it so the token stays in the Keychain`);
  }
  log('GATE PASS shell-env');

  // 7. recorded: Mark's workers.dev reading.
  if (d.config.workersDevSubdomain === undefined) {
    return gateFail('recorded', "Mark's workers.dev reading is not recorded yet (plan 14-06 records it in deploy-checks.mjs)");
  }
  log('GATE PASS recorded');

  // 8. wrangler.
  const wrangler = path.join(root, 'app', 'node_modules', '.bin', 'wrangler');
  if (!d.exists(wrangler)) return gateFail('wrangler', 'wrangler is not installed; run: cd app && npm install');
  log('GATE PASS wrangler');

  // 9. keychain: both items exist (no -w, so no secret is read).
  for (const service of [KEYCHAIN_TOKEN, KEYCHAIN_ACCOUNT]) {
    const found = d.exec('security', ['find-generic-password', '-s', service, '-a', d.user]);
    if (found.status !== 0) return gateFail('keychain', `${service} is missing; run: ${setupHint(service)}`);
  }
  log('GATE PASS keychain');

  // 9a. lint: hooks and unused code (app/eslint.config.js). It stands before the release-check gate, so a
  // finding is shown before anybody is sent to run that, since its fix voids the pass.
  const lint = d.spawn('npm', ['run', 'lint'], { cwd: path.join(root, 'app') });
  if (lint.error || lint.status !== 0) {
    return gateFail('lint', 'ESLint did not pass; its lines are above. Run: npm --prefix app run lint (after a new clone or a pull, npm --prefix app install first)');
  }
  log('GATE PASS lint');

  // 9b. release-check: the fixed browser checks passed for exactly this app/ tree and these scripts.
  const releaseKey = () => releaseRecord({ root, git, read: d.read });
  let release;
  if (placeholder) {
    log('SKIP release-check: placeholder, no page of the app');
  } else {
    release = releaseKey();
    if (release.reason || !d.exists(release.path)) {
      const why = release.reason ?? 'no pass is recorded for this app/ and these checks';
      return gateFail('release-check', `${why}; run: npm --prefix app run release-check`);
    }
    log('GATE PASS release-check');
  }

  // 10. tests: the suite `npm --prefix app test` runs (D-09).
  const suite = d.spawn('npm', ['run', 'test'], { cwd: path.join(root, 'app') });
  if (suite.error || suite.status !== 0) return gateFail('tests', 'the suite did not pass');
  log('GATE PASS tests');

  let stageDir;
  let deployRan = false;
  try {
    // 11. STAGE: the gated commit's own wrangler.jsonc, Worker and migrations, never the working tree's.
    // The Worker is every file under app/worker except the tests; the stage reaches its packages through
    // one link to the folder BUILD and the wrangler gate already use.
    stageDir = d.stage.make();
    const config = git('show', `${commit}:app/wrangler.jsonc`);
    if (config.status !== 0) {
      log(`STAGE FAIL app/wrangler.jsonc is not in commit ${commit.slice(0, 8)}`);
      return 1;
    }
    d.stage.write(stageDir, 'wrangler.jsonc', config.stdout);
    const tree = git('ls-tree', '-r', '--name-only', commit, 'app/worker');
    const workerFiles = tree.status === 0 ? stagedWorkerFiles(tree.stdout.split('\n').filter((line) => line !== '')) : [];
    if (!workerFiles.includes('worker/index.js')) {
      log(`STAGE FAIL app/worker/index.js is not in commit ${commit.slice(0, 8)}`);
      return 1;
    }
    for (const file of workerFiles) {
      const shown = git('show', `${commit}:app/${file}`);
      if (shown.status !== 0) {
        log(`STAGE FAIL app/${file} is not in commit ${commit.slice(0, 8)}`);
        return 1;
      }
      d.stage.write(stageDir, file, shown.stdout);
    }
    d.stage.link(stageDir, 'node_modules', path.join(root, 'app', 'node_modules'));
    log('STAGE PASS');

    // CONFIG: main cannot deploy the data API before plan 16-14 provisions the database and the Access
    // application. In every mode, the placeholder included.
    let parsed;
    try {
      parsed = JSON.parse(config.stdout);
    } catch {
      return gateFail('config', 'the staged wrangler.jsonc is not valid JSON');
    }
    const configProblems = deployConfigProblems(parsed);
    if (configProblems.length > 0) return gateFail('config', configProblems.join('; '));
    log('GATE PASS config');

    // 12. BUILD into the staging folder; app/dist is never read or written. The placeholder
    // writes its one fixed page there instead.
    if (placeholder) {
      d.stage.write(stageDir, 'dist/index.html', PLACEHOLDER_HTML);
      log('BUILD placeholder');
    } else {
      const built = d.spawn('npm', ['run', 'build', '--', '--outDir', path.join(stageDir, 'dist'), '--emptyOutDir'], {
        cwd: path.join(root, 'app'),
        // The build that reaches sprinkl.es is always the switch-on build (plan 16-10's switch, review K47).
        env: { ...d.env, SPRINKLES_CENTRAL: 'on' },
      });
      if (built.error || built.status !== 0) {
        log('BUILD FAIL the build did not finish');
        return 1;
      }
      log('BUILD PASS');
    }

    // DIST (POLICY-01, POLICY-02, OFFL-01): the build must hold the policy page and the worker
    // (sw.js, precaching index.html and every /assets/ file it names), name no outside address, and
    // miss no file index.html names. Binary fonts are skipped by extension. The placeholder holds no
    // part of the app, so it alone is checked without the policy marker or the worker.
    const distFiles = d.stage
      .list(path.join(stageDir, 'dist'))
      .filter((f) => !BINARY_FILE.test(f.name))
      .map((f) => ({ name: f.name, text: Buffer.from(f.bytes).toString('utf8') }));
    const indexHtml = distFiles.find((f) => f.name === 'index.html')?.text;
    if (indexHtml === undefined) {
      log('DIST FAIL the build has no index.html');
      return 1;
    }
    const problems = scanDist({ indexHtml, files: distFiles, requirePolicy: !placeholder, requireWorker: !placeholder });
    if (problems.length > 0) {
      for (const problem of problems) log(`DIST FAIL ${problem}`);
      return 1;
    }
    // The central store (review K47, A23, F5): only a switch-on build carries the client's copy route.
    // The panel's words prove nothing, since the /components gallery holds them in every build.
    if (!placeholder && !distFiles.some((f) => f.name.startsWith('assets/') && f.text.includes('/api/copy'))) {
      log('DIST FAIL the build has no central store');
      return 1;
    }
    log('DIST PASS');

    // PACKAGES (review K19): the digest skips node_modules, so each direct dependency is held to the
    // lockfile here, and the bundled jose is the pinned one.
    const appDir = path.join(root, 'app');
    const readVersion = (name) => {
      try {
        return JSON.parse(d.read(path.join(appDir, 'node_modules', name, 'package.json'))).version;
      } catch {
        return undefined;
      }
    };
    const drifted = installedDrift(JSON.parse(d.read(path.join(appDir, 'package.json'))), JSON.parse(d.read(path.join(appDir, 'package-lock.json'))), readVersion);
    if (drifted.length > 0) {
      log(`PACKAGES FAIL ${drifted.join(', ')}; run npm ci in app/`);
      return 1;
    }
    log('PACKAGES PASS');

    // BUNDLE (STORE-06): a real dry-run bundle of the staged tree, with no account and no Keychain
    // value, before anything is read from the Keychain or sent to the account. A Worker whose import
    // cannot resolve never reaches the remote migration.
    const bundled = d.spawn(wrangler, bundleArgs(stageDir), { cwd: stageDir, env: bundleEnv(d.env) });
    if (bundled.error || bundled.status !== 0) {
      log(`BUNDLE FAIL wrangler could not bundle the staged Worker (exit ${bundled.status ?? 'none'}); nothing was read from the Keychain or sent to the account`);
      return 1;
    }
    log('BUNDLE PASS');

    // DIGEST: the staged config, Worker and dist as they were checked; RECHECK compares it.
    const digest = stageDigest(d.stage.list(stageDir));

    // One request from outside, classified and logged; null when the address is closed.
    const fingerprints = fingerprintsOf(indexHtml);
    const checkAddress = async ({ url, kind }) => {
      const answer = await probe(d.fetch, url);
      const verdict = classifyOutside(answer, {
        kind,
        url,
        teamHost: d.config.teamHost,
        mainHost: d.config.mainHost,
        fingerprints,
      });
      if (verdict.ok) {
        log(`OUTSIDE PASS ${url} ${answer.status ?? answer.error}${verdict.host ? ` -> ${verdict.host}` : ''}`);
        return null;
      }
      log(`OUTSIDE FAIL ${url}: ${verdict.why}`);
      return { url, kind, verdict };
    };

    // 13. SECRETS: read at run time; print nothing the call returned.
    const secrets = {};
    for (const service of [KEYCHAIN_TOKEN, KEYCHAIN_ACCOUNT]) {
      const got = d.exec('security', ['find-generic-password', '-s', service, '-a', d.user, '-w']);
      const value = got.status === 0 ? got.stdout.trim() : '';
      if (value === '') return gateFail('secrets', `the Keychain did not give ${service} (denied, cancelled or empty)`);
      secrets[service] = value;
    }
    if (holdsSecret(distFiles, [secrets[KEYCHAIN_TOKEN], secrets[KEYCHAIN_ACCOUNT]]).length > 0) {
      log('DIST FAIL the build holds a Keychain value');
      return 1;
    }
    const env = childEnv(d.env, { token: secrets[KEYCHAIN_TOKEN], accountId: secrets[KEYCHAIN_ACCOUNT] });

    // ALTERNATES (HOST-04): the app is never the upload that creates the Worker, the one moment
    // Cloudflare may open workers.dev. On an account with a workers.dev subdomain the Worker must
    // already exist, and workers.dev and every version address must already answer closed.
    const subdomain = d.config.workersDevSubdomain;
    if (placeholder) {
      log('SKIP alternates: the placeholder is the upload that creates the Worker');
    } else if (typeof subdomain !== 'string') {
      log('SKIP alternates: the account has no workers.dev subdomain');
    } else {
      const listing = d.exec(wrangler, ['versions', 'list', '--json'], { cwd: stageDir, env });
      let known = [];
      try {
        if (listing.status !== 0) throw new Error('versions listing failed');
        known = versionIdsFrom(listing.stdout);
      } catch {
        known = [];
      }
      if (known.length === 0) {
        return gateFail(
          'alternates',
          'the Worker sprinkles could not be listed; if this is the first deploy, run npm --prefix app run deploy -- --placeholder first',
        );
      }
      const open = [];
      for (const target of outsideTargets({ mainHost: d.config.mainHost, subdomain, versionIds: known }).filter((t) => t.kind === 'other')) {
        const failed = await checkAddress(target);
        if (failed) open.push(failed);
      }
      if (open.length > 0) {
        const first = open[0];
        log('Check Workers & Pages > sprinkles > Settings > Domains & Routes, and the Access application.');
        log(
          `DEPLOY FAIL: before upload, ${first.url}: ${first.verdict.appAnswered ? 'the app answered' : 'the login could not be proven'}; nothing was uploaded`,
        );
        return 2;
      }
      log('GATE PASS alternates');
    }

    // RECHECK: right before upload the commit, the branch, the tree and the staged files must
    // still be what the gates saw.
    const changed = [];
    if (git('rev-parse', 'HEAD').stdout.trim() !== commit) changed.push('the commit');
    if (git('branch', '--show-current').stdout.trim() !== 'main') changed.push('the branch');
    const again = git('status', '--porcelain=v1', '-z', '--untracked-files=all');
    if (again.status !== 0 || dirtyPaths(again.stdout).length > 0) changed.push('the working tree');
    if (stageDigest(d.stage.list(stageDir)) !== digest) changed.push('the staged files');
    if (!placeholder && (releaseKey().path !== release.path || !d.exists(release.path))) changed.push('the release check');
    if (changed.length > 0) return gateFail('recheck', `${changed.join(' and ')} changed since the gates; nothing was uploaded`);
    log('GATE PASS recheck');

    // MIGRATE (STORE-06): the central database is migrated before the upload, through the piped exec
    // so no terminal is on stdin and wrangler's output is read, never trusted to a prompt (review K17).
    // MIGRATE PASS needs the apply to exit 0 and the list to name nothing left. Wrangler applies each
    // file on its own, so files applied before a failing one stay applied (review K18).
    if (placeholder) {
      log('SKIP migrate: placeholder');
    } else {
      const piped = { cwd: stageDir, env, input: '' };
      const applied = d.exec(wrangler, ['d1', 'migrations', 'apply', 'DB', '--remote'], piped);
      const listed = applied.status === 0 ? d.exec(wrangler, ['d1', 'migrations', 'list', 'DB', '--remote'], piped) : undefined;
      if (applied.status !== 0 || listed.status !== 0 || migrationsLeft(`${listed.stdout}\n${listed.stderr}`) !== 'none') {
        const code = applied.status !== 0 ? applied.status : listed.status !== 0 ? listed.status : 'none left to read';
        log(`MIGRATE FAIL wrangler d1 migrations apply failed or left a migration unapplied (exit ${code}); nothing was uploaded`);
        return 1;
      }
      log('MIGRATE PASS');
    }

    // 14. DEPLOY. From here the outside check always runs, whatever wrangler's exit.
    const deployed = d.spawn(wrangler, ['deploy'], { cwd: stageDir, env });
    deployRan = true;
    const deployFailed = Boolean(deployed.error) || deployed.status !== 0;
    if (deployFailed) log(`DEPLOY wrangler deploy failed (exit ${deployed.status ?? 'none'})`);

    // VERSIONS: only with a workers.dev subdomain. A listing that fails after a failed deploy is
    // a skip, not an exposure alarm; after a successful deploy it ends the run with exit 2, but
    // only after the known addresses below have been requested.
    let versionIds = [];
    let versionsFailed = false;
    if (typeof subdomain === 'string') {
      const listed = d.exec(wrangler, ['versions', 'list', '--json'], { cwd: stageDir, env });
      try {
        if (listed.status !== 0) throw new Error('versions listing failed');
        versionIds = versionIdsFrom(listed.stdout);
      } catch {
        if (deployFailed) {
          log('VERSIONS SKIP: wrangler deploy failed, so no new version was made');
        } else {
          log('VERSIONS FAIL: the version addresses could not be listed');
          versionsFailed = true;
        }
      }
    } else {
      log(
        "SKIP workers.dev and version addresses: the account has no workers.dev subdomain (Mark's reading, .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md)",
      );
    }

    // 15. OUTSIDE: every address the app has, whether or not the versions could be listed.
    const assetPath = placeholder ? undefined : indexHtml.match(/src\s*=\s*["'](\/assets\/[^"']+\.js)["']/)?.[1];
    const outside = [];
    for (const target of outsideTargets({ mainHost: d.config.mainHost, subdomain, versionIds, assetPath })) {
      const failed = await checkAddress(target);
      if (failed) outside.push(failed);
    }

    // 16. The last line says whether the app answered, a www address did not redirect, or the login could not be proven.
    if (outside.length === 0 && versionsFailed) {
      log('Check Workers & Pages > sprinkles > Settings > Domains & Routes (Version URLs), and the Access application.');
      log('DEPLOY FAIL: the login could not be proven for the version addresses (they could not be listed)');
      return 2;
    }
    if (outside.length > 0) {
      const first = outside[0];
      const redirectFailed = first.kind === 'www' && !first.verdict.appAnswered;
      log(
        redirectFailed
          ? `Check the www redirect in ${d.config.mainHost} > Rules > Redirect Rules.`
          : 'Check Workers & Pages > sprinkles > Settings > Domains & Routes, and the Access application.',
      );
      log(
        first.verdict.appAnswered
          ? `DEPLOY FAIL: the app answered at ${first.url}`
          : redirectFailed
            ? `DEPLOY FAIL: ${first.url} did not redirect to https://${d.config.mainHost}/`
            : `DEPLOY FAIL: the login could not be proven at ${first.url}`,
      );
      return 2;
    }
    if (deployFailed) {
      log('DEPLOY FAIL: wrangler deploy failed; every outside line still passed');
      return 1;
    }
    log('DEPLOY PASS');
    return 0;
  } catch (error) {
    log(`DEPLOY FAIL: unexpected error: ${error?.message ?? error}`);
    return deployRan ? 2 : 1;
  } finally {
    if (stageDir) d.stage.remove(stageDir);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runDeploy().then((code) => process.exit(code));
}
