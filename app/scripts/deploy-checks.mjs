// Phase 14, D-09 / D-10 / D-11 / D-21: the pure checks behind `npm --prefix app run deploy`.
// Pure so the tests need no git, Keychain or network. Node built-ins only.
import { createHash } from 'node:crypto';
import path from 'node:path';

// The app's one address is the bare apex since Phase 14.1 (Mark, 2026-12-03). The deploy checks only this host;
// the retired host is proved gone once, at retirement (D-13).
export const MAIN_HOST = 'sprinkl.es';
export const TEAM_HOST = 'mark-fc5.cloudflareaccess.com';

// The account's workers.dev subdomain as Mark reads it in the dashboard, or null when the
// account has none. Recorded from Mark's reading of 2026-12-02 in 14-dashboard-readings.md.
export const WORKERS_DEV_SUBDOMAIN = 'mark-fc5';

export const KEYCHAIN_TOKEN = 'sprinkles-cloudflare-api-token';
export const KEYCHAIN_ACCOUNT = 'sprinkles-cloudflare-account-id';

// Variables wrangler reads a token from; the token stays in the Keychain, so none may be set in the shell (D-11).
export const SHELL_TOKEN_NAMES = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_TOKEN', 'CF_API_KEY'];

// D-21: repository-root folders whose changes do not block a deploy.
export const IGNORED_PREFIXES = ['.planning/', '.impeccable/'];

// Cloudflare's Browser Integrity Check on workers.dev answers error 1010 to some default
// library user-agents before the Worker runs, and recommends a descriptive one.
export const OUTSIDE_USER_AGENT = 'sprinkles-deploy-check/1';

// Parses `git status --porcelain=v1 -z --untracked-files=all` exactly as git wrote it. Each
// entry is two status letters, a space, then the path; X is a space for an unstaged change to a
// tracked file, so neither the input nor an entry may be trimmed or the path loses its first
// character. A rename or copy is followed by one more entry holding the original path.
export function dirtyPaths(porcelainZ) {
  const entries = porcelainZ.split('\0');
  const paths = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry === '') continue;
    paths.push(entry.slice(3));
    const x = entry[0];
    const y = entry[1];
    if (x === 'R' || x === 'C' || y === 'R' || y === 'C') {
      i += 1;
      if (entries[i]) paths.push(entries[i]);
    }
  }
  return paths.filter((p) => !IGNORED_PREFIXES.some((prefix) => p.startsWith(prefix)));
}

// A Location parsed against the request, or null for a missing, empty or unparsable value, so
// a relative Location such as '/' resolves and no answer can throw.
function parseLocation(location, url) {
  if (typeof location !== 'string' || location === '') return null;
  try {
    return new URL(location, url);
  } catch {
    return null;
  }
}

function fails(why, appAnswered = false) {
  return { ok: false, why, appAnswered };
}

// answer: { status, location, mitigated, body, error }. Only a positive answer passes; a
// challenge, a 403, a timeout or any other answer that cannot prove the login fails.
export function classifyOutside(answer, { kind, url, teamHost, mainHost, fingerprints = [] }) {
  const { status, location, mitigated, body, error } = answer;
  const bodyText = typeof body === 'string' ? body : '';
  if (typeof status === 'number' && status >= 200 && status < 300) {
    return fails(`the app answered ${status}`, true);
  }
  if (fingerprints.some((f) => bodyText.includes(f))) {
    return fails('the body holds part of the app', true);
  }
  // D-02: a www address names the redirect it expected, not the login, whenever it fails without the app answering.
  const unproven = (detail) =>
    fails(kind === 'www' ? `${detail}; expected a 301 to https://${mainHost}/` : `${detail}; the login could not be proven`);
  if (mitigated) {
    return unproven(`a Cloudflare ${mitigated} answered`);
  }
  const isRedirect = typeof status === 'number' && status >= 300 && status < 400;
  const target = isRedirect ? parseLocation(location, url) : null;
  if (isRedirect && target === null) {
    return unproven(`a ${status} with no usable Location`);
  }
  const toTeam = target !== null && target.protocol === 'https:' && target.host === teamHost;
  const toMain = target !== null && target.protocol === 'https:' && target.host === mainHost;
  const pass = () => ({ ok: true, appAnswered: false, host: target?.host });
  const noLogin = () => {
    if (error) return unproven(error);
    if (isRedirect) return unproven(`a ${status} to ${target.protocol}//${target.host}`);
    return unproven(`status ${status}`);
  };

  if (kind === 'main') {
    // Must positively redirect to the login: this proves the Access application is attached.
    return toTeam ? pass() : noLogin();
  }
  if (kind === 'http') {
    // Plain http must send the visitor to https, on this host or on the login.
    return toTeam || toMain ? pass() : noLogin();
  }
  if (kind === 'other') {
    // workers.dev and version addresses: no such host, a 404 or 410 without the app, or the login.
    if (error === 'ENOTFOUND') return pass();
    if (status === 404 || status === 410) return pass();
    return toTeam ? pass() : noLogin();
  }
  if (kind === 'www') {
    // D-02: www in the app's zone must never answer with the app. It passes only on the one 301 to the
    // apex (or, from plain http, a 301 to https www, which the https www check then holds), or the login.
    const apex = target !== null && target.protocol === 'https:' && target.host === mainHost
      && target.pathname === '/' && target.search === '';
    const wwwHost = `www.${mainHost}`;
    const toHttpsWww = new URL(url).protocol === 'http:' && target !== null && target.protocol === 'https:'
      && target.host === wwwHost && target.pathname === '/' && target.search === '';
    if (toTeam || (status === 301 && (apex || toHttpsWww))) return pass();
    const got = error ?? status;
    const where = target !== null ? ` to ${target.href}` : '';
    return fails(`answered ${got}${where}; expected a 301 to https://${mainHost}/`);
  }
  return fails(`unknown address kind ${kind}`);
}

export const POLICY_MARKER = 'Signing in leaves cookies in the browser';

// The one page `deploy --placeholder` uploads in place of the build (HOST-04): the upload that
// creates the Worker, when Cloudflare may open workers.dev for a moment, must hold nothing of
// the app. No script, link, image, style or address.
export const PLACEHOLDER_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Nothing here</title>
</head>
<body>
<p>Nothing here.</p>
</body>
</html>
`;

// What a body of the app would hold: the page's own markers and every /assets/ path it names.
export function fingerprintsOf(indexHtml) {
  const assets = [...indexHtml.matchAll(/\/assets\/[^"'\s>)]+/g)].map((m) => m[0]);
  return ['id="root"', '<title>Sprinkles</title>', ...new Set(assets)];
}

export function outsideTargets({ mainHost, subdomain, versionIds, assetPath }) {
  // The worker's script and the manifest must answer the login to a stranger, like every other file (Phase 15).
  // Phase 16 (SIGN-02, Pitfall 11): the data API must answer the login to a stranger too.
  // Plan 17-16 added /api/changes?after=0&limit=1, the route that carries changes between devices (K17).
  const paths = ['/', '/notebook/x', '/privacy', '/sw.js', '/manifest.webmanifest', '/api/state', '/api/copy?after=0&limit=1', '/api/changes?after=0&limit=1'];
  const targets = [...paths, ...(assetPath ? [assetPath] : [])].map((p) => ({
    url: `https://${mainHost}${p}`,
    kind: 'main',
  }));
  targets.push({ url: `http://${mainHost}/`, kind: 'http' });
  targets.push({ url: `https://www.${mainHost}/`, kind: 'www' });
  targets.push({ url: `http://www.${mainHost}/`, kind: 'www' });
  if (typeof subdomain === 'string') {
    targets.push({ url: `https://sprinkles.${subdomain}.workers.dev/`, kind: 'other' });
    for (const id of versionIds) {
      targets.push({ url: `https://${id.slice(0, 8)}-sprinkles.${subdomain}.workers.dev/`, kind: 'other' });
    }
  }
  return targets;
}

// The ids in the stdout of `wrangler versions list --json`. Any other shape throws, so a changed
// shape fails loudly instead of quietly skipping the version addresses.
export function versionIdsFrom(stdout) {
  const parsed = JSON.parse(stdout);
  if (!Array.isArray(parsed) || parsed.some((v) => v === null || typeof v !== 'object' || typeof v.id !== 'string')) {
    throw new Error('wrangler versions list --json did not print an array of objects with an id');
  }
  return parsed.map((v) => v.id);
}

const NAMES_OUTSIDE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
// A data: URI carries its bytes inline and names no address.
const isOutsideAddress = (value) => NAMES_OUTSIDE.test(value.trim()) && !/^data:/i.test(value.trim());

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Whether the worker's text lists `name` as a precache url, in the form the build writes (read from a
// real build): a quoted key and a quoted value with no leading slash, as in {"revision":null,"url":"index.html"}.
// The closing quote is part of the match, so assets/a.js.map is never taken for assets/a.js.
const precaches = (swText, name) => new RegExp(`["'\`]?url["'\`]?\\s*:\\s*["'\`]${escapeRegExp(name)}["'\`]`).test(swText);

// files: [{ name, text }] named relative to the dist folder with forward slashes and no leading
// slash. Returns the problems found; a clean build gives []. requireWorker (every deploy but the
// placeholder, Phase 15): the build holds sw.js and it precaches index.html and every /assets/ file
// index.html names, a script, a stylesheet or a modulepreload link alike.
export function scanDist({ indexHtml, files, requirePolicy, requireWorker }) {
  const problems = [];
  for (const m of indexHtml.matchAll(/\b(?:src|href)\s*=\s*["']([^"']*)["']/gi)) {
    if (isOutsideAddress(m[1])) problems.push(`index.html names an outside address: ${m[1]}`);
  }
  const names = new Set(files.map((f) => f.name));
  const namedAssets = [...new Set([...indexHtml.matchAll(/\/assets\/[^"'\s>)]+/g)].map((m) => m[0]))];
  for (const asset of namedAssets) {
    if (!names.has(asset.slice(1))) problems.push(`index.html names ${asset}, which is not in the build`);
  }
  if (requireWorker) {
    const sw = files.find((f) => f.name === 'sw.js');
    if (sw === undefined) {
      problems.push("the build has no sw.js; Phase 15's worker is missing");
    } else {
      for (const name of ['index.html', ...namedAssets.map((a) => a.slice(1))]) {
        if (!precaches(sw.text, name)) problems.push(`sw.js does not precache ${name}`);
      }
    }
  }
  for (const file of files.filter((f) => f.name.endsWith('.css'))) {
    for (const m of file.text.matchAll(/url\(\s*["']?([^)"']*)["']?\s*\)/gi)) {
      if (isOutsideAddress(m[1])) problems.push(`${file.name} names an outside address: ${m[1]}`);
    }
    if (/@import/i.test(file.text)) problems.push(`${file.name} holds an @import`);
  }
  if (requirePolicy && !files.some((f) => f.name.endsWith('.js') && f.text.includes(POLICY_MARKER))) {
    problems.push('no built script holds the policy page; deploy the policy first (POLICY-01)');
  }
  for (const file of files) {
    if (file.text.includes('CLOUDFLARE_API_TOKEN')) problems.push(`${file.name} holds the text CLOUDFLARE_API_TOKEN`);
  }
  return problems;
}

// A sha256 hex over the staged files, entries [{ name, bytes }] taken in name order, so the same
// files in another order give the same digest. Each name and each byte count is length-framed, so
// no name can run into its own bytes. Taken after the dist checks and compared right before
// upload (RECHECK): what was checked is what goes up.
export function stageDigest(entries) {
  const hash = createHash('sha256');
  for (const { name, bytes } of [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const body = Buffer.from(bytes);
    hash.update(`${Buffer.byteLength(name)}:${name}\0${body.length}:`);
    hash.update(body);
  }
  return hash.digest('hex');
}

// The names of files that hold any of the secrets; never a value.
export function holdsSecret(files, secrets) {
  const real = secrets.filter((s) => typeof s === 'string' && s !== '');
  return files.filter((f) => real.some((s) => f.text.includes(s))).map((f) => f.name);
}

// A copy of the parent's env without any CLOUDFLARE_ or CF_ key (wrangler also reads
// CF_API_TOKEN and CF_API_KEY), plus the three keys wrangler needs. Never mutates the parent.
export function childEnv(parentEnv, { token, accountId }) {
  const env = {};
  for (const [key, value] of Object.entries(parentEnv)) {
    if (key.startsWith('CLOUDFLARE_') || key.startsWith('CF_')) continue;
    env[key] = value;
  }
  env.CLOUDFLARE_API_TOKEN = token;
  env.CLOUDFLARE_ACCOUNT_ID = accountId;
  env.WRANGLER_SEND_METRICS = 'false';
  return env;
}

// The one line Mark runs. -U updates an existing item, so a retry after a paste mistake does not
// fail; the trailing -w with no value makes `security` prompt, so the secret is never on a
// command line.
export function setupHint(service) {
  return `security add-generic-password -U -a "$USER" -s ${service} -w`;
}

// Phase 16, STORE-06. The Worker is a folder: the staged files are every path under app/worker except
// the tests and their setup. `paths` are the lines of `git ls-tree -r --name-only <commit> app/worker`;
// the names returned are relative to app/ ('worker/api.js'). app/worker-dev and anything else is dropped.
export function stagedWorkerFiles(paths) {
  return paths
    .filter((p) => p.startsWith('app/worker/'))
    .map((p) => p.slice('app/'.length))
    .filter((p) => !p.endsWith('.test.js') && !p.endsWith('.workers.test.js') && path.posix.basename(p) !== 'test-setup.js');
}

// The dry run that proves the staged tree bundles: no account, no upload (BUNDLE).
export function bundleArgs(stageDir) {
  return ['deploy', '--dry-run', '--outdir', path.join(stageDir, 'bundle')];
}

// The parent's env without any CLOUDFLARE_ or CF_ key and with wrangler's metrics off: the dry run
// reads nothing from the account, so it gets no token and no account id.
export function bundleEnv(parentEnv) {
  const env = {};
  for (const [key, value] of Object.entries(parentEnv)) {
    if (key.startsWith('CLOUDFLARE_') || key.startsWith('CF_')) continue;
    env[key] = value;
  }
  env.WRANGLER_SEND_METRICS = 'false';
  return env;
}

// Wrangler 4.169.0's own words for `d1 migrations list`, measured with --local (review round 2 F13):
// 'none' when nothing is left to apply, 'some' when a migration is, 'unknown' for any other output, so
// a changed wording can never read as a pass.
export function migrationsLeft(listOutput) {
  const text = typeof listOutput === 'string' ? listOutput : '';
  if (text.includes('No migrations to apply!')) return 'none';
  if (text.includes('Migrations to be applied:')) return 'some';
  return 'unknown';
}

// PACKAGES (review K19): the names in pkg.dependencies whose installed version differs from the lockfile's,
// or is missing. The digest skips node_modules, so this is what holds the bundled packages to the lock.
export function installedDrift(pkg, lock, readInstalledVersion) {
  return Object.keys(pkg?.dependencies ?? {}).filter((name) => {
    const installed = readInstalledVersion(name);
    const locked = lock?.packages?.[`node_modules/${name}`]?.version;
    return installed === undefined || installed !== locked;
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLACEHOLDER_DATABASE_ID = '00000000-0000-0000-0000-000000000000';

// The problems that stop a deploy of a config plan 16-14 has not provisioned: the D1 database id, the
// Access application's AUD tag and the team domain. A provisioned config gives [].
export function deployConfigProblems(config) {
  const problems = [];
  const id = config?.d1_databases?.[0]?.database_id;
  if (id === undefined) {
    problems.push('wrangler.jsonc has no d1_databases entry');
  } else if (typeof id !== 'string' || !UUID.test(id)) {
    problems.push('the D1 database_id is not a UUID');
  } else if (id === PLACEHOLDER_DATABASE_ID) {
    problems.push('the D1 database_id is the placeholder; plan 16-14 provisions the database');
  }
  const aud = config?.vars?.ACCESS_AUD;
  if (typeof aud !== 'string' || !/^[0-9a-f]{64}$/.test(aud)) {
    problems.push('ACCESS_AUD is not 64 lowercase hex characters');
  } else if (/^0+$/.test(aud)) {
    problems.push('ACCESS_AUD is the placeholder; plan 16-14 provisions the Access application');
  }
  if (config?.vars?.ACCESS_TEAM_DOMAIN !== TEAM_HOST) {
    problems.push(`ACCESS_TEAM_DOMAIN is not ${TEAM_HOST}`);
  }
  return problems;
}
