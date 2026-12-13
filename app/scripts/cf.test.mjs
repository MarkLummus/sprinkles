// Tests for the allow-listed wrangler runner (Phase 16, plan 16-05 task 3). Fake exec and fake output
// replace the Keychain, wrangler and the terminal, so no test reads a real token or reaches Cloudflare.
import { describe, expect, it } from 'vitest';
import { KEYCHAIN_ACCOUNT, KEYCHAIN_TOKEN } from './deploy-checks.mjs';
import { checkCommand, runCf } from './cf.mjs';

const TOKEN = 'SENTINEL-TOKEN-9f3a1c';
const ACCOUNT = 'SENTINEL-ACCOUNT-77d2e0';
const SELECT = "SELECT value FROM central_meta WHERE key = 'data_version'";
const execute = (sql) => ['d1', 'execute', 'DB', '--remote', '--json', '--command', sql];

describe('checkCommand: what is allowed', () => {
  it.each([
    [['d1', 'list']],
    [['d1', 'create', 'sprinkles']],
    [['d1', 'create', 'sprinkles', '--location', 'wnam']],
    [['d1', 'create', 'sprinkles', '--location', 'enam']],
    [['d1', 'create', 'sprinkles', '--location', 'weur']],
    [['d1', 'create', 'sprinkles', '--location', 'eeur']],
    [['d1', 'create', 'sprinkles', '--location', 'apac']],
    [['d1', 'create', 'sprinkles', '--location', 'oc']],
    [['d1', 'create', 'sprinkles', '--jurisdiction', 'eu']],
    [['d1', 'info', 'DB']],
    [execute(SELECT)],
    [execute('SELECT count(*) AS makers FROM makers')],
    [execute('select seq from makers;')],
    [execute('SELECT *\nFROM records\nWHERE tbl = \'recipes\'')],
    [execute('PRAGMA table_list')],
    [execute('pragma table_list;')],
    [execute('PRAGMA table_info(records)')],
  ])('%j', (args) => {
    expect(checkCommand(args)).toBeNull();
  });
});

describe('checkCommand: what is refused', () => {
  it.each([
    [[]],
    [['whoami']],
    [['deploy']],
    [['d1']],
    [['d1', 'delete', 'DB']],
    [['d1', 'migrations', 'apply', 'DB', '--remote']],
    [['d1', 'export', 'DB', '--remote', '--output', 'x.sql']],
    [['d1', 'list', '--json']],
    [['d1', 'info', 'other']],
    [['kv', 'namespace', 'list']],
    [['secret', 'put', 'X']],
  ])('another subcommand: %j', (args) => {
    expect(checkCommand(args)).toEqual(expect.any(String));
  });

  it.each([
    [['d1', 'create', 'other']],
    [['d1', 'create']],
    [['d1', 'create', 'sprinkles', '--location', 'mars']],
    [['d1', 'create', 'sprinkles', '--location']],
    [['d1', 'create', 'sprinkles', '--location=wnam']],
    [['d1', 'create', 'sprinkles', '--jurisdiction', 'fedramp']],
    [['d1', 'create', 'sprinkles', '--jurisdiction', 'eu', '--location', 'weur']],
    [['d1', 'create', 'sprinkles', '--location', 'wnam', '--location', 'enam']],
    [['d1', 'create', 'sprinkles', '--update-config']],
  ])('a create outside the allowed forms: %j', (args) => {
    expect(checkCommand(args)).toEqual(expect.any(String));
  });

  it.each([
    ['INSERT INTO makers VALUES (1)'],
    ["UPDATE central_meta SET value = '2'"],
    ['DELETE FROM records'],
    ['DROP TABLE records'],
    ['CREATE TABLE x (a)'],
    ['ALTER TABLE records ADD COLUMN x'],
    ['REPLACE INTO makers VALUES (1)'],
    ['PRAGMA user_version = 2'],
    ['PRAGMA user_version'],
    ['PRAGMA writable_schema = 1'],
    ['PRAGMA foreign_keys = OFF'],
    ['PRAGMA table_info'],
    ['PRAGMA table_info(records); DROP TABLE records'],
    ['PRAGMA table_info(records) = 1'],
    ["PRAGMA table_info('records')"],
    ['PRAGMA table_list = 1'],
    ['SELECT 1; DROP TABLE records'],
    ['SELECT 1; SELECT 2'],
    ['WITH x AS (SELECT 1) INSERT INTO makers SELECT * FROM x'],
    ['BEGIN'],
    [''],
    ['   '],
  ])('an execute statement that is not one read: %j', (sql) => {
    expect(checkCommand(execute(sql))).toEqual(expect.any(String));
  });

  it.each([
    [['d1', 'execute', 'DB', '--local', '--json', '--command', SELECT]],
    [['d1', 'execute', 'DB', '--remote', '--json', '--file', 'x.sql']],
    [['d1', 'execute', 'DB', '--remote', '--json', '--command', SELECT, '--file', 'x.sql']],
    [['d1', 'execute', 'DB', '--remote', '--json', '--command', SELECT, '--local']],
    [['d1', 'execute', 'DB', '--remote', '--command', SELECT]],
    [['d1', 'execute', 'other', '--remote', '--json', '--command', SELECT]],
    [['d1', 'execute', 'DB', '--remote', '--json', '--command']],
    [['d1', 'execute', 'DB', '--remote', '--json', '--command', SELECT, 'SELECT 2']],
  ])('an execute outside the one allowed shape: %j', (args) => {
    expect(checkCommand(args)).toEqual(expect.any(String));
  });
});

// A fake run: the Keychain answers with the sentinels, wrangler answers `wrangler`.
function makeRun({ args = ['d1', 'list'], env = { PATH: '/usr/bin', HOME: '/home/tester' }, wrangler, keychain } = {}) {
  const calls = [];
  const out = [];
  const err = [];
  const exec = (cmd, cmdArgs, opts = {}) => {
    calls.push({ cmd, args: cmdArgs, opts });
    if (cmd === 'security') {
      if (keychain) return keychain(cmdArgs);
      const secret = cmdArgs.includes(KEYCHAIN_TOKEN) ? TOKEN : ACCOUNT;
      return { status: 0, stdout: cmdArgs.includes('-w') ? `${secret}\n` : '', stderr: '' };
    }
    return wrangler ? wrangler(cmd, cmdArgs, opts) : { status: 0, stdout: 'ok\n', stderr: '' };
  };
  const deps = {
    cwd: '/repo',
    appDir: '/repo/app',
    user: 'tester',
    env,
    exec,
    exists: () => true,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  };
  return { args, deps, calls, out: () => out.join(''), err: () => err.join(''), wranglerCalls: () => calls.filter((c) => c.cmd !== 'security') };
}

describe('runCf: refusals read nothing from the Keychain', () => {
  it('a refused command exits 2, names why, and never calls security or wrangler', () => {
    const run = makeRun({ args: ['d1', 'delete', 'DB'] });
    expect(runCf(run.args, run.deps)).toBe(2);
    expect(run.calls).toEqual([]);
    expect(run.err()).toContain('refused');
  });

  it.each(['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_TOKEN', 'CF_API_KEY'])('%s set in the shell is refused as deploy.mjs refuses it', (name) => {
    const run = makeRun({ env: { PATH: '/usr/bin', [name]: 'x' } });
    expect(runCf(run.args, run.deps)).toBe(1);
    expect(run.calls).toEqual([]);
    expect(run.err()).toContain(name);
    expect(run.err()).toContain('Keychain');
  });

  it('a wrangler that is not installed is refused before the Keychain', () => {
    const run = makeRun();
    run.deps.exists = () => false;
    expect(runCf(run.args, run.deps)).toBe(1);
    expect(run.calls).toEqual([]);
  });

  it('a missing Keychain item stops with the one-line setup command', () => {
    const run = makeRun({ keychain: () => ({ status: 44, stdout: '', stderr: 'FAKE-STDERR' }) });
    expect(runCf(run.args, run.deps)).toBe(1);
    expect(run.wranglerCalls()).toEqual([]);
    expect(run.err()).toContain('security add-generic-password -U -a "$USER" -s sprinkles-cloudflare-api-token -w');
    expect(run.err()).not.toContain('FAKE-STDERR');
  });

  it('an empty Keychain answer stops before wrangler', () => {
    const run = makeRun({ keychain: () => ({ status: 0, stdout: '\n', stderr: '' }) });
    expect(runCf(run.args, run.deps)).toBe(1);
    expect(run.wranglerCalls()).toEqual([]);
  });
});

describe('runCf: an allowed command', () => {
  it('runs the app wrangler from the app folder with the token only in the child env, piped with no terminal', () => {
    const run = makeRun({ args: execute(SELECT) });
    expect(runCf(run.args, run.deps)).toBe(0);
    const [call] = run.wranglerCalls();
    expect(call.cmd).toBe('/repo/app/node_modules/.bin/wrangler');
    expect(call.args).toEqual(execute(SELECT));
    expect(call.opts.cwd).toBe('/repo/app');
    expect(call.opts.stdio).toBeUndefined();
    expect(call.opts.input).toBe('');
    expect(call.opts.env.CLOUDFLARE_API_TOKEN).toBe(TOKEN);
    expect(call.opts.env.CLOUDFLARE_ACCOUNT_ID).toBe(ACCOUNT);
    expect(call.opts.env.WRANGLER_SEND_METRICS).toBe('false');
    for (const c of run.calls) {
      expect(JSON.stringify(c.args)).not.toContain(TOKEN);
      expect(JSON.stringify(c.args)).not.toContain(ACCOUNT);
    }
  });

  it("returns wrangler's own exit and passes its output through", () => {
    const run = makeRun({ wrangler: () => ({ status: 7, stdout: 'to out\n', stderr: 'to err\n' }) });
    expect(runCf(run.args, run.deps)).toBe(7);
    expect(run.out()).toBe('to out\n');
    expect(run.err()).toBe('to err\n');
  });

  it('replaces every Keychain value in the output with a fixed mask, every occurrence, in both streams', () => {
    const run = makeRun({
      wrangler: () => ({
        status: 0,
        stdout: `account ${ACCOUNT} and ${ACCOUNT}, token ${TOKEN}\n`,
        stderr: `${TOKEN}${ACCOUNT}\n`,
      }),
    });
    runCf(run.args, run.deps);
    for (const text of [run.out(), run.err()]) {
      expect(text).not.toContain(TOKEN);
      expect(text).not.toContain(ACCOUNT);
      expect(text).toContain('***');
    }
    expect(run.out()).toBe('account *** and ***, token ***\n');
  });

  it('writes no file: the module has no file-writing call', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./cf.mjs', import.meta.url), 'utf8');
    expect(source).not.toMatch(/writeFile|appendFile|createWriteStream|copyFile|mkdirSync/);
  });

  it('shares the Keychain names with the deploy', () => {
    const run = makeRun();
    runCf(run.args, run.deps);
    const asked = run.calls.filter((c) => c.cmd === 'security').map((c) => c.args[c.args.indexOf('-s') + 1]);
    expect(asked).toEqual([KEYCHAIN_TOKEN, KEYCHAIN_ACCOUNT]);
  });
});
