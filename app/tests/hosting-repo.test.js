// 14-03: repository rules for the hosted address (HOST-01, HOST-04, HOST-05, POLICY-02). Reads files
// only: it runs no git command and opens no network, so it also runs on a source archive and in the
// deploy's own test run. Node environment, no DOM.
//
// Each rule is a pure helper, shown by the "check bites" tests to catch a planted breach.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..');
const REPO = path.resolve(APP, '..');

// ---- helpers ----

// A copy of library-source.test.js's stripComments: block comments and // comments that start a
// line or follow whitespace (so the // of an address inside a string survives).
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|(^|[ \t])\/\/.*$/gm, (match, lead = '') => lead + match.slice(lead.length).replace(/[^\n]/g, ' '));
}
const stripBlockComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const stripMarkupComments = (text) => text.replace(/<!--[\s\S]*?-->/g, '');

const EXPECTED_CONFIG = {
  $schema: './node_modules/wrangler/config-schema.json',
  name: 'sprinkles',
  main: './worker/index.js',
  compatibility_date: '2026-11-30',
  workers_dev: false,
  preview_urls: false,
  routes: [{ pattern: 'sprinkl.es', custom_domain: true }],
  assets: { directory: './dist', binding: 'ASSETS', run_worker_first: true },
  // Plan 16-06 writes placeholders: the D1 id and ACCESS_AUD are zeros. Plan 16-14 records the real
  // values; until then the deploy gate (plan 16-05) refuses the placeholders.
  d1_databases: [
    { binding: 'DB', database_name: 'sprinkles', database_id: '00000000-0000-0000-0000-000000000000', migrations_dir: 'worker/migrations' },
  ],
  vars: {
    ACCESS_TEAM_DOMAIN: 'mark-fc5.cloudflareaccess.com',
    ACCESS_AUD: '0'.repeat(64),
  },
};

// The committed Worker configuration holds exactly the approved keys and values (D-08): the two vars
// above (no secrets), no other key.
function configProblems(config) {
  const problems = [];
  for (const key of Object.keys(config)) if (!(key in EXPECTED_CONFIG)) problems.push(`unexpected key: ${key}`);
  for (const [key, want] of Object.entries(EXPECTED_CONFIG)) {
    if (!(key in config)) problems.push(`missing key: ${key}`);
    else if (JSON.stringify(config[key]) !== JSON.stringify(want)) problems.push(`${key} is ${JSON.stringify(config[key])}`);
  }
  return problems;
}

// Names of a network API in code (POLICY-02: the app makes no request of its own in this phase).
function networkCalls(source) {
  return [...stripComments(source).matchAll(/\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b/g)].map((m) => m[0]);
}

// A VITE_ name is the one way a secret reaches the bundle; import.meta.env.DEV is Vite's build-mode
// boolean (FoldRow.jsx reads it), so it passes. Any other read of import.meta.env is reported.
function envReads(source) {
  const code = stripComments(source);
  const reads = [...code.matchAll(/\bVITE_\w*/g)].map((m) => m[0]);
  for (const m of code.matchAll(/import\.meta\.env(?!\??\.DEV\b)/g)) reads.push(m[0]);
  return reads;
}

// An outside address in markup or a stylesheet, comments stripped.
function outsideAddresses(text) {
  const code = stripBlockComments(stripMarkupComments(text));
  const found = [...code.matchAll(/https?:\/\/[^\s"')]*/g)].map((m) => m[0]);
  for (const m of code.matchAll(/(?:url\(\s*|src\s*=\s*|href\s*=\s*)["']?\/\/[^\s"')]*/g)) found.push(m[0]);
  return found;
}

function sourceFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else out.push(full);
  }
  return out;
}

const read = (file) => readFileSync(file, 'utf8');
const rel = (file) => path.relative(REPO, file);

// ---- the real files ----

const SRC = sourceFiles(path.join(APP, 'src'));
const CODE = SRC.filter((f) => /\.(js|jsx)$/.test(f) && !path.basename(f).includes('.test.'));
const CSS = SRC.filter((f) => f.endsWith('.css'));

describe('the hosting config (HOST-01, HOST-04)', () => {
  const config = JSON.parse(read(path.join(APP, 'wrangler.jsonc')));

  it('holds exactly the approved keys and values', () => {
    expect(configProblems(config)).toEqual([]);
  });

  it('has exactly the assets keys directory, binding and run_worker_first', () => {
    expect(Object.keys(config.assets).sort()).toEqual(['binding', 'directory', 'run_worker_first']);
  });

  it('has exactly the vars ACCESS_TEAM_DOMAIN and ACCESS_AUD, each the team domain or 64 lowercase hex (HOST-05)', () => {
    expect(Object.keys(config.vars).sort()).toEqual(['ACCESS_AUD', 'ACCESS_TEAM_DOMAIN']);
    for (const value of Object.values(config.vars)) {
      expect(value === 'mark-fc5.cloudflareaccess.com' || /^[0-9a-f]{64}$/.test(value)).toBe(true);
    }
  });

  it('binds D1 as DB with migrations in worker/migrations', () => {
    expect(config.d1_databases).toHaveLength(1);
    expect(config.d1_databases[0]).toMatchObject({ binding: 'DB', migrations_dir: 'worker/migrations' });
  });
});

describe('env files stay out of the repository (HOST-05)', () => {
  const lines = read(path.join(REPO, '.gitignore')).split('\n');
  it.each(['.dev.vars*', '.env*', '.wrangler/'])('the root .gitignore lists %s', (line) => {
    expect(lines).toContain(line);
  });
});

describe('the app makes no network request and reads no secret (POLICY-02)', () => {
  it('finds source to scan', () => {
    expect(CODE.length).toBeGreaterThan(50);
    expect(CSS.length).toBeGreaterThan(0);
  });

  it('calls no network API in any non-test file under app/src', () => {
    const hits = CODE.flatMap((f) => networkCalls(read(f)).map((c) => `${rel(f)}: ${c}`));
    expect(hits).toEqual([]);
  });

  it('names no VITE_ variable and reads no import.meta.env beyond DEV', () => {
    const hits = CODE.flatMap((f) => envReads(read(f)).map((c) => `${rel(f)}: ${c}`));
    expect(hits).toEqual([]);
  });

  it('keeps FoldRow.jsx, which reads import.meta.env?.DEV, passing the scan as it is', () => {
    const fold = read(path.join(APP, 'src', 'ui', 'FoldRow.jsx'));
    expect(fold).toContain('import.meta.env?.DEV');
    expect(envReads(fold)).toEqual([]);
  });

  it('names no outside address in index.html or a stylesheet outside comments', () => {
    const hits = [path.join(APP, 'index.html'), ...CSS].flatMap((f) => outsideAddresses(read(f)).map((a) => `${rel(f)}: ${a}`));
    expect(hits).toEqual([]);
  });
});

describe('check bites: each rule reports a planted breach', () => {
  const good = { ...JSON.parse(read(path.join(APP, 'wrangler.jsonc'))) };

  it('configProblems reports workers_dev true', () => {
    expect(configProblems({ ...good, workers_dev: true })).not.toEqual([]);
  });

  it('configProblems reports an extra vars key', () => {
    expect(configProblems({ ...good, vars: { A: '1' } })).not.toEqual([]);
  });

  it('configProblems reports an extra assets key', () => {
    expect(configProblems({ ...good, assets: { ...good.assets, not_found_handling: 'single-page-application' } })).not.toEqual([]);
  });

  it('networkCalls reports a source calling fetch', () => {
    expect(networkCalls("const r = await fetch('/x');")).not.toEqual([]);
  });

  it('networkCalls ignores fetch( inside a comment', () => {
    expect(networkCalls('// no fetch( here\n/* nor fetch( here */\nconst a = 1;')).toEqual([]);
  });

  it('envReads reports import.meta.env.VITE_SECRET', () => {
    expect(envReads('const s = import.meta.env.VITE_SECRET;')).not.toEqual([]);
  });

  it('envReads reports import.meta.env.MODE', () => {
    expect(envReads('const m = import.meta.env.MODE;')).not.toEqual([]);
  });

  it('envReads reports a bare import.meta.env', () => {
    expect(envReads('const e = import.meta.env;')).not.toEqual([]);
  });

  it('envReads passes import.meta.env.DEV and import.meta.env?.DEV', () => {
    expect(envReads('if (import.meta.env.DEV) {}')).toEqual([]);
    expect(envReads('if (import.meta.env?.DEV) {}')).toEqual([]);
  });

  it('outsideAddresses reports an https font outside a comment', () => {
    expect(outsideAddresses('@font-face { src: url(https://fonts.example/x.woff2); }')).not.toEqual([]);
  });

  it('outsideAddresses reports a protocol-relative url', () => {
    expect(outsideAddresses('a { background: url(//cdn.example/x.png); }')).not.toEqual([]);
    expect(outsideAddresses('<script src="//cdn.example/x.js"></script>')).not.toEqual([]);
  });

  it('outsideAddresses ignores an https address inside a comment', () => {
    expect(outsideAddresses('/* https://github.com/x/y */ a { color: red; }')).toEqual([]);
    expect(outsideAddresses('<!-- https://example.com --><div></div>')).toEqual([]);
  });
});
