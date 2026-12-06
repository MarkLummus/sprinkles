// Phase 14, HOST-02: Mark's one deploy command, `npm --prefix app run deploy`.
// Gates, suite, a build staged from the gated commit, Keychain, wrangler, then the check from
// outside the login. It accepts no argument that skips anything: its one argument, --placeholder,
// changes only what is uploaded (one fixed page instead of the build), never a gate, the suite,
// the dist checks or the outside check. The token lives only in a local variable and in the env
// option of wrangler's child process (D-11).
//
// Exit codes: 0 deployed and every outside line passed; 1 refused with no address shown open, or
// wrangler deploy failed while every outside line passed; 2 an address could not be shown to be
// behind the login (after the upload, or, from the alternates gate, before it: then nothing was
// uploaded).
//
// The site it deploys is a dep, `site`, whose default is production (the Worker sprinkles on
// sprinkl.es). Only deploy-spike.mjs passes another, the temporary spike host of Phase 15 (D-02);
// plan 15-11 removes the seam with the spike. Every gate, the suite and every check runs for any site.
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
  TEAM_HOST,
  WORKERS_DEV_SUBDOMAIN,
  childEnv,
  classifyOutside,
  dirtyPaths,
  fingerprintsOf,
  holdsSecret,
  outsideTargets,
  scanDist,
  setupHint,
  stageDigest,
  versionIdsFrom,
} from './deploy-checks.mjs';

const SHELL_TOKEN_NAMES = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_TOKEN', 'CF_API_KEY'];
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

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push({ name: path.relative(base, full).split(path.sep).join('/'), bytes: fs.readFileSync(full) });
  }
  return out;
}

const realStage = {
  make: () => fs.mkdtempSync(path.join(os.tmpdir(), 'sprinkles-deploy-')),
  write(dir, relPath, text) {
    const file = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  },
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

// What a deploy names: the config file read from the gated commit (app/<configFile>, staged as
// wrangler.jsonc), the Worker, the command Mark runs (for the hints), the Keychain item holding the
// token, whether the zone has a www record, extra outside-check paths, and files staged into the
// build's dist from the gated commit ({ from: path in the commit, to: path in dist }).
const PRODUCTION_SITE = {
  configFile: 'wrangler.jsonc',
  workerName: 'sprinkles',
  command: 'npm --prefix app run deploy --',
  keychainToken: KEYCHAIN_TOKEN,
  www: true,
  extraPaths: [],
  extraDist: [],
};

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
    stage: realStage,
    log: console.log,
    ...deps,
  };
  const site = { ...PRODUCTION_SITE, ...deps.site };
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
  for (const service of [site.keychainToken, KEYCHAIN_ACCOUNT]) {
    const found = d.exec('security', ['find-generic-password', '-s', service, '-a', d.user]);
    if (found.status !== 0) return gateFail('keychain', `${service} is missing; run: ${setupHint(service)}`);
  }
  log('GATE PASS keychain');

  // 10. tests: the suite `npm --prefix app test` runs (D-09).
  const suite = d.spawn('npm', ['run', 'test'], { cwd: path.join(root, 'app') });
  if (suite.error || suite.status !== 0) return gateFail('tests', 'the suite did not pass');
  log('GATE PASS tests');

  let stageDir;
  let deployRan = false;
  try {
    // 11. STAGE: the gated commit's own config and Worker, never the working tree's. The site's
    // config is staged as wrangler.jsonc; its extra dist files are read now, so a file missing from
    // the commit stops here before anything is built, and written into dist after the build. The
    // placeholder holds nothing of the app, so it takes no extra file.
    stageDir = d.stage.make();
    const staged = [
      { file: 'wrangler.jsonc', from: `app/${site.configFile}` },
      { file: 'worker/index.js', from: 'app/worker/index.js' },
    ];
    for (const { file, from } of staged) {
      const shown = git('show', `${commit}:${from}`);
      if (shown.status !== 0) {
        log(`STAGE FAIL ${from} is not in commit ${commit.slice(0, 8)}`);
        return 1;
      }
      d.stage.write(stageDir, file, shown.stdout);
    }
    const extraDist = [];
    for (const { from, to } of placeholder ? [] : site.extraDist) {
      const shown = git('show', `${commit}:${from}`);
      if (shown.status !== 0) {
        log(`STAGE FAIL ${from} is not in commit ${commit.slice(0, 8)}`);
        return 1;
      }
      extraDist.push({ to, text: shown.stdout });
    }
    log('STAGE PASS');

    // 12. BUILD into the staging folder; app/dist is never read or written. The placeholder
    // writes its one fixed page there instead.
    if (placeholder) {
      d.stage.write(stageDir, 'dist/index.html', PLACEHOLDER_HTML);
      log('BUILD placeholder');
    } else {
      const built = d.spawn('npm', ['run', 'build', '--', '--outDir', path.join(stageDir, 'dist'), '--emptyOutDir'], {
        cwd: path.join(root, 'app'),
      });
      if (built.error || built.status !== 0) {
        log('BUILD FAIL the build did not finish');
        return 1;
      }
      log('BUILD PASS');
      for (const { to, text } of extraDist) d.stage.write(stageDir, `dist/${to}`, text);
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
    log('DIST PASS');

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
    for (const service of [site.keychainToken, KEYCHAIN_ACCOUNT]) {
      const got = d.exec('security', ['find-generic-password', '-s', service, '-a', d.user, '-w']);
      const value = got.status === 0 ? got.stdout.trim() : '';
      if (value === '') return gateFail('secrets', `the Keychain did not give ${service} (denied, cancelled or empty)`);
      secrets[service] = value;
    }
    if (holdsSecret(distFiles, [secrets[site.keychainToken], secrets[KEYCHAIN_ACCOUNT]]).length > 0) {
      log('DIST FAIL the build holds a Keychain value');
      return 1;
    }
    const env = childEnv(d.env, { token: secrets[site.keychainToken], accountId: secrets[KEYCHAIN_ACCOUNT] });

    // ALTERNATES (HOST-04): the app is never the upload that creates the Worker, the one moment
    // Cloudflare may open workers.dev. On an account with a workers.dev subdomain the Worker must
    // already exist, and workers.dev and every version address must already answer closed.
    const subdomain = d.config.workersDevSubdomain;
    const siteTargets = { workerName: site.workerName, www: site.www, extraPaths: site.extraPaths };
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
          `the Worker ${site.workerName} could not be listed; if this is the first deploy, run ${site.command} --placeholder first`,
        );
      }
      const open = [];
      for (const target of outsideTargets({ ...siteTargets, mainHost: d.config.mainHost, subdomain, versionIds: known }).filter((t) => t.kind === 'other')) {
        const failed = await checkAddress(target);
        if (failed) open.push(failed);
      }
      if (open.length > 0) {
        const first = open[0];
        log(`Check Workers & Pages > ${site.workerName} > Settings > Domains & Routes, and the Access application.`);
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
    if (changed.length > 0) return gateFail('recheck', `${changed.join(' and ')} changed since the gates; nothing was uploaded`);
    log('GATE PASS recheck');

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
    for (const target of outsideTargets({ ...siteTargets, mainHost: d.config.mainHost, subdomain, versionIds, assetPath })) {
      const failed = await checkAddress(target);
      if (failed) outside.push(failed);
    }

    // 16. The last line says whether the app answered, a www address did not redirect, or the login could not be proven.
    if (outside.length === 0 && versionsFailed) {
      log(`Check Workers & Pages > ${site.workerName} > Settings > Domains & Routes (Version URLs), and the Access application.`);
      log('DEPLOY FAIL: the login could not be proven for the version addresses (they could not be listed)');
      return 2;
    }
    if (outside.length > 0) {
      const first = outside[0];
      const redirectFailed = first.kind === 'www' && !first.verdict.appAnswered;
      log(
        redirectFailed
          ? `Check the www redirect in ${d.config.mainHost} > Rules > Redirect Rules.`
          : `Check Workers & Pages > ${site.workerName} > Settings > Domains & Routes, and the Access application.`,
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
