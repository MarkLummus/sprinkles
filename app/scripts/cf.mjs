// Phase 16, plan 16-05: the one allow-listed way to run wrangler against the Cloudflare account from a
// terminal, for creating the D1 database and reading from it. Run as `node app/scripts/cf.mjs d1 list`.
// The token comes from the Keychain as in deploy.mjs (Phase 14 D-11): never from the shell, never
// printed, never written. Output is masked, and the module writes no file.
//
// Allowed, exactly: d1 list; d1 create sprinkles, alone or with one --location (wnam, enam, weur, eeur,
// apac, oc) or with --jurisdiction eu; d1 info DB; d1 execute DB --remote --json --command <one SELECT,
// PRAGMA table_list or PRAGMA table_info(name)>. Anything else is refused with exit 2 before the
// Keychain is read. A PRAGMA can write, so no other PRAGMA is admitted (review K22).
//
// Wrangler runs piped with no terminal on stdin, so its "add it to your config?" prompt after a
// d1 create takes its non-interactive answer, no, and wrangler.jsonc is never touched.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KEYCHAIN_ACCOUNT, KEYCHAIN_TOKEN, SHELL_TOKEN_NAMES, childEnv, setupHint } from './deploy-checks.mjs';

const LOCATIONS = ['wnam', 'enam', 'weur', 'eeur', 'apac', 'oc'];
const MASK = '***';

// Whether sql is one read: a SELECT, PRAGMA table_list or PRAGMA table_info(<name>), with at most one
// trailing semicolon. A semicolon anywhere else would start a second statement.
function isOneRead(sql) {
  if (typeof sql !== 'string') return false;
  const text = sql.trim().replace(/;\s*$/, '');
  if (text.includes(';')) return false;
  return /^select\s+\S/i.test(text) || /^pragma\s+table_list$/i.test(text) || /^pragma\s+table_info\(\s*[A-Za-z_][A-Za-z0-9_]*\s*\)$/i.test(text);
}

// null when args are one of the allowed commands, else the reason it is refused.
export function checkCommand(args) {
  const same = (...want) => args.length === want.length && want.every((w, i) => w === undefined || args[i] === w);
  if (args[0] !== 'd1') return 'only d1 commands are allowed';
  if (same('d1', 'list')) return null;
  if (same('d1', 'info', 'DB')) return null;
  if (args[1] === 'create') {
    if (args[2] !== 'sprinkles') return 'd1 create is allowed for the database sprinkles only';
    if (args.length === 3) return null;
    if (args.length === 5 && args[3] === '--location' && LOCATIONS.includes(args[4])) return null;
    if (args.length === 5 && args[3] === '--jurisdiction' && args[4] === 'eu') return null;
    return `d1 create sprinkles takes at most one --location (${LOCATIONS.join(', ')}) or --jurisdiction eu`;
  }
  if (args[1] === 'execute') {
    if (!same('d1', 'execute', 'DB', '--remote', '--json', '--command', undefined)) {
      return 'd1 execute is allowed only as: d1 execute DB --remote --json --command <statement>';
    }
    return isOneRead(args[6]) ? null : 'd1 execute takes one SELECT, PRAGMA table_list or PRAGMA table_info(name) statement';
  }
  return `${args.slice(0, 2).join(' ')} is not an allowed command`;
}

function mask(text, secrets) {
  return secrets.reduce((out, secret) => (secret === '' ? out : out.split(secret).join(MASK)), text);
}

// stdout exactly as the child wrote it, with stdin closed: no terminal reaches wrangler.
function realExec(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

export function runCf(args, deps = {}) {
  const d = {
    appDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
    user: os.userInfo().username,
    env: process.env,
    exec: realExec,
    exists: fs.existsSync,
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
    ...deps,
  };
  const refuse = (code, message) => {
    d.stderr(`cf: ${message}\n`);
    return code;
  };

  const refused = checkCommand(args);
  if (refused !== null) return refuse(2, `refused: ${refused}`);

  const inShell = SHELL_TOKEN_NAMES.filter((name) => d.env[name]);
  if (inShell.length > 0) {
    return refuse(1, `${inShell.join(', ')} is set in this shell; unset it so the token stays in the Keychain`);
  }

  const wrangler = path.join(d.appDir, 'node_modules', '.bin', 'wrangler');
  if (!d.exists(wrangler)) return refuse(1, 'wrangler is not installed; run: cd app && npm install');

  const secrets = {};
  for (const service of [KEYCHAIN_TOKEN, KEYCHAIN_ACCOUNT]) {
    const got = d.exec('security', ['find-generic-password', '-s', service, '-a', d.user, '-w']);
    const value = got.status === 0 ? got.stdout.trim() : '';
    if (value === '') return refuse(1, `the Keychain did not give ${service}; run: ${setupHint(service)}`);
    secrets[service] = value;
  }

  const env = childEnv(d.env, { token: secrets[KEYCHAIN_TOKEN], accountId: secrets[KEYCHAIN_ACCOUNT] });
  const ran = d.exec(wrangler, args, { cwd: d.appDir, env, input: '' });
  const values = [secrets[KEYCHAIN_TOKEN], secrets[KEYCHAIN_ACCOUNT]];
  d.stdout(mask(ran.stdout, values));
  d.stderr(mask(ran.stderr, values));
  return ran.status;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runCf(process.argv.slice(2));
}
