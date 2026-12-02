// Phase 14, D-09 / D-10 / D-11 / D-21: the pure checks behind `npm --prefix app run deploy`.
// Pure so the tests need no git, Keychain or network. Node built-ins only.

export const MAIN_HOST = 'sprinkles.marklummus.com';
export const TEAM_HOST = 'mark-fc5.cloudflareaccess.com';

// The account's workers.dev subdomain as Mark reads it in the dashboard, or null when the
// account has none. Recorded in plan 14-06; the deploy refuses while it is undefined.
export const WORKERS_DEV_SUBDOMAIN = undefined;

export const KEYCHAIN_TOKEN = 'sprinkles-cloudflare-api-token';
export const KEYCHAIN_ACCOUNT = 'sprinkles-cloudflare-account-id';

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
  if (mitigated) {
    return fails(`a Cloudflare ${mitigated} answered; the login could not be proven`);
  }
  const isRedirect = typeof status === 'number' && status >= 300 && status < 400;
  const target = isRedirect ? parseLocation(location, url) : null;
  if (isRedirect && target === null) {
    return fails(`a ${status} with no usable Location; the login could not be proven`);
  }
  const toTeam = target !== null && target.protocol === 'https:' && target.host === teamHost;
  if (kind === 'main') {
    if (toTeam) return { ok: true, appAnswered: false, host: target.host };
    if (error) return fails(`${error}; the login could not be proven`);
    if (isRedirect) {
      return fails(`a ${status} to ${target.protocol}//${target.host}, not the login; the login could not be proven`);
    }
    return fails(`status ${status}, not the login; the login could not be proven`);
  }
  return fails(`unknown address kind ${kind}`);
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
