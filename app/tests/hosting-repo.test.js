// 14-03: repository rules for the hosted address (HOST-01, HOST-04, HOST-05, POLICY-02). Reads files
// only: it runs no git command and opens no network, so it also runs on a source archive and in the
// deploy's own test run. Node environment, no DOM.
//
// Phase 16 (plan 16-09): the app makes requests only to its own address, within the published policy
// (POLICY-02). One module, src/central/client.js, may name the request function, and there only through
// the private send, whose every caller passes a literal path starting /api/; every other file under
// app/src is held to the word.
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
    { binding: 'DB', database_name: 'sprinkles', database_id: 'db20ea08-699d-41c9-95ef-ce9391c7497f', migrations_dir: 'worker/migrations' },
  ],
  vars: {
    ACCESS_TEAM_DOMAIN: 'mark-fc5.cloudflareaccess.com',
    ACCESS_AUD: '80383c3a65ff02237e2d559a70914b331e2230ae6def63197f8f7d8ce2174f46',
  },
  // Workers Logs are on by Mark's decision of 2026-12-14 (debug session worker-cpu-over-10ms); the policy
  // page's mention of the log is a separate follow-up change.
  observability: { enabled: true, head_sampling_rate: 1 },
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

// The one module that may name the browser's request function, and the one sentence in the published
// policy that must (PrivacyPage.jsx, the line about opening the app). The
// sentence is held as the gate's single allowance: it is removed once from that one file, and a test
// fails when the file does not hold it exactly once, so the allowance can neither go stale nor cover a
// second hit. The policy's words are never changed to pass the gate.
const CLIENT = 'app/src/central/client.js';
const PRIVACY_PAGE = 'app/src/ui/PrivacyPage.jsx';
const ALLOWED_SENTENCE = 'Opening Sprinkles fetches the app from its hosting service';

const countOf = (text, needle) => text.split(needle).length - 1;

// The text of the first argument of the call whose "(" ends at `open`, up to the first top-level comma
// or the closing parenthesis. Tracks quotes, template literals and brackets, so a comma inside a string
// or a call does not end it.
function firstArgument(code, open) {
  let depth = 0;
  let quote = '';
  for (let i = open + 1; i < code.length; i += 1) {
    const c = code[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === "'" || c === '"' || c === '`') {
      quote = c;
    } else if ('([{'.includes(c)) {
      depth += 1;
    } else if (')]}'.includes(c)) {
      if (depth === 0) return code.slice(open + 1, i).trim();
      depth -= 1;
    } else if (c === ',' && depth === 0) {
      return code.slice(open + 1, i).trim();
    }
  }
  return code.slice(open + 1).trim();
}

// A literal /api/ path: a plain string, or a template literal whose placeholders are bare names.
const API_PATH = /^(?:'\/api\/[^'\\]*'|"\/api\/[^"\\]*"|`\/api\/(?:[^`$\\]|\$\{[A-Za-z_]\w*\})*`)$/;

// The rules for client.js beyond the word itself (review K41, A22): the transport is called once, inside
// send, with the path send was given; every call of send passes a same-origin literal /api/ path.
function clientProblems(code) {
  const problems = [];
  const calls = [...code.matchAll(/\btransport\s*\(/g)];
  if (calls.length !== 1) problems.push(`the transport is called ${calls.length} times, expected once`);
  const sendDefinition = code.search(/function\s+send\s*\(/);
  for (const call of calls) {
    if (sendDefinition === -1 || call.index < sendDefinition) problems.push('the transport is called outside send');
    const argument = firstArgument(code, call.index + call[0].length - 1);
    if (argument !== 'path') problems.push(`the transport is called with ${argument}, expected the path send was given`);
  }
  for (const call of code.matchAll(/(?<!function\s+)\bsend\s*\(/g)) {
    const argument = firstArgument(code, call.index + call[0].length - 1);
    if (!API_PATH.test(argument)) problems.push(`send is called with ${argument}, expected a literal /api/ path`);
  }
  return problems;
}

// What a source breaks in the network rule (POLICY-02): XMLHttpRequest, sendBeacon, WebSocket and
// EventSource in any file; any identifier holding "fetch" in any file but client.js (fetch, fetchFn,
// prefetch, window.fetch, globalThis.fetch, self.fetch), after the one allowed sentence is removed from
// PrivacyPage.jsx; and the send rules in client.js. `file` is the path from the repository root.
function networkCalls(file, source) {
  let code = stripComments(source);
  const hits = [...code.matchAll(/\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b/g)].map((m) => m[0]);
  if (file === PRIVACY_PAGE) code = code.replace(ALLOWED_SENTENCE, '');
  if (file === CLIENT) hits.push(...clientProblems(code));
  else hits.push(...[...code.matchAll(/\w*fetch\w*/gi)].map((m) => m[0]));
  return hits;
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

// Phase 16 (plan 16-11): DeviceState.jsx reaches src/central/, so a file that imports it pulls the central
// code into the build; main.jsx is its one importer, inside the branch the build switch makes live. Reports
// each file of `files` (paths from the repository root, with their source) other than main.jsx that names
// the module in an import or a dynamic import, comments stripped. Plan 16-20 holds FirstCopyPanel.jsx the
// same way, so the check is one helper over the module's file name.
const DEVICE_STATE_IMPORTER = 'app/src/main.jsx';
function moduleImporters(files, moduleFile) {
  const named = new RegExp(`\\bimport\\b[^;]*['"][^'"]*/${moduleFile.replace(/\./g, '\\.')}['"]`);
  return files.filter(([file, source]) => file !== DEVICE_STATE_IMPORTER && named.test(stripComments(source))).map(([file]) => file);
}
const deviceStateImporters = (files) => moduleImporters(files, 'DeviceState.jsx');
const firstCopyPanelImporters = (files) => moduleImporters(files, 'FirstCopyPanel.jsx');

// Phase 16 (plan 16-20, review K47, round 2 A23, F5): the build switch __CENTRAL_STORE__ is read by
// src/main.jsx alone, so no other module can pull the central code into a default build; and the copy
// route's text '/api/copy' is written by src/central/client.js alone, so no other file can plant the
// marker the deploy's DIST step looks for. Each reports the files of `files` ([path, source]) other than
// the one allowed that hold the text, comments stripped.
const SWITCH_READER = 'app/src/main.jsx';
const COPY_ROUTE = '/api/copy';
const holdersOf = (files, text, allowed) => files.filter(([file, source]) => file !== allowed && stripComments(source).includes(text)).map(([file]) => file);
const switchReaders = (files) => holdersOf(files, '__CENTRAL_STORE__', SWITCH_READER);
const copyRouteWriters = (files) => holdersOf(files, COPY_ROUTE, CLIENT);

// The define in vite.config.js: __CENTRAL_STORE__ is JSON.stringify of a comparison of the variable with
// 'on', a boolean, so no text of the variable can reach the bundle.
function switchDefineProblems(source) {
  const code = stripComments(source);
  const value = code.match(/__CENTRAL_STORE__\s*:\s*([^\n]*?),?\s*$/m)?.[1];
  if (value === undefined) return ['vite.config.js does not define __CENTRAL_STORE__'];
  if (!/^JSON\.stringify\(\s*process\.env\.SPRINKLES_CENTRAL\s*===\s*(['"])on\1\s*\)$/.test(value)) {
    return [`__CENTRAL_STORE__ is defined from ${value}, expected a comparison of SPRINKLES_CENTRAL with 'on'`];
  }
  return [];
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

  it('turns on Workers Logs: observability is enabled with every request sampled', () => {
    expect(config.observability).toEqual({ enabled: true, head_sampling_rate: 1 });
  });
});

describe('env files stay out of the repository (HOST-05)', () => {
  const lines = read(path.join(REPO, '.gitignore')).split('\n');
  it.each(['.dev.vars*', '.env*', '.wrangler/'])('the root .gitignore lists %s', (line) => {
    expect(lines).toContain(line);
  });
});

describe('the app makes requests only to its own address and reads no secret (POLICY-02)', () => {
  it('finds source to scan', () => {
    expect(CODE.length).toBeGreaterThan(50);
    expect(CSS.length).toBeGreaterThan(0);
    expect(CODE.map(rel)).toContain(CLIENT);
    expect(CODE.map(rel)).toContain(PRIVACY_PAGE);
  });

  it('breaks no network rule in any non-test file under app/src', () => {
    const hits = CODE.flatMap((f) => networkCalls(rel(f), read(f)).map((c) => `${rel(f)}: ${c}`));
    expect(hits).toEqual([]);
  });

  it('reads __CENTRAL_STORE__ in no file but main.jsx (review K47)', () => {
    const files = CODE.map((f) => [rel(f), read(f)]);
    expect(switchReaders(files)).toEqual([]);
    expect(holdersOf(files, '__CENTRAL_STORE__', '')).toEqual([SWITCH_READER]);
  });

  it('defines __CENTRAL_STORE__ in vite.config.js from a comparison with on, never from the variable text', () => {
    expect(switchDefineProblems(read(path.join(APP, 'vite.config.js')))).toEqual([]);
  });

  it("writes '/api/copy' in no file but src/central/client.js, which does write it (the deploy's DIST marker, A23, F5)", () => {
    const files = CODE.map((f) => [rel(f), read(f)]);
    expect(copyRouteWriters(files)).toEqual([]);
    expect(holdersOf(files, COPY_ROUTE, '')).toEqual([CLIENT]);
  });

  it('has no importer of FirstCopyPanel.jsx but main.jsx (it reaches src/central/)', () => {
    expect(firstCopyPanelImporters(CODE.map((f) => [rel(f), read(f)]))).toEqual([]);
    expect(read(path.join(REPO, DEVICE_STATE_IMPORTER))).toContain('./ui/FirstCopyPanel.jsx');
  });

  it('has no importer of DeviceState.jsx but main.jsx (it reaches src/central/)', () => {
    expect(CODE.map(rel)).toContain(DEVICE_STATE_IMPORTER);
    expect(deviceStateImporters(CODE.map((f) => [rel(f), read(f)]))).toEqual([]);
    expect(read(path.join(REPO, DEVICE_STATE_IMPORTER))).toContain('./ui/DeviceState.jsx');
  });

  it('holds the one allowed sentence in PrivacyPage.jsx exactly once, and the policy keeps its words', () => {
    expect(countOf(read(path.join(REPO, PRIVACY_PAGE)), ALLOWED_SENTENCE)).toBe(1);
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
  const OTHER = 'app/src/ui/Other.jsx';
  // The smallest client that passes: one transport call in send, and every send call a literal path.
  const GOOD_CLIENT = [
    'export function createClient({ transport }) {',
    '  async function send(path) {',
    '    return transport(path, { method: "GET" });',
    '  }',
    '  return {',
    "    getState() { return send('/api/state'); },",
    '    getCopyPage({ after, limit }) { return send(`/api/copy?after=${after}&limit=${limit}`); },',
    '  };',
    '}',
  ].join('\n');

  it('deviceStateImporters reports an import of DeviceState.jsx from the Shell, and passes main.jsx', () => {
    const line = "import { DeviceStateProvider } from './DeviceState.jsx';";
    expect(deviceStateImporters([['app/src/ui/Shell.jsx', line]])).toEqual(['app/src/ui/Shell.jsx']);
    expect(deviceStateImporters([['app/src/router.jsx', "const x = import('./ui/DeviceState.jsx');"]])).toEqual(['app/src/router.jsx']);
    expect(deviceStateImporters([['app/src/main.jsx', "import { DeviceStateProvider } from './ui/DeviceState.jsx';"]])).toEqual([]);
  });

  it('deviceStateImporters ignores the file name inside a comment', () => {
    expect(deviceStateImporters([['app/src/ui/Shell.jsx', "// DeviceState.jsx stays out: import from './DeviceState.jsx' is main.jsx's alone"]])).toEqual([]);
  });

  it('switchReaders reports a read of __CENTRAL_STORE__ in the Shell, passes main.jsx and ignores a comment', () => {
    expect(switchReaders([['app/src/ui/Shell.jsx', 'if (__CENTRAL_STORE__) { go(); }']])).toEqual(['app/src/ui/Shell.jsx']);
    expect(switchReaders([['app/src/central/client.js', 'const on = typeof __CENTRAL_STORE__ !== "undefined";']])).toEqual(['app/src/central/client.js']);
    expect(switchReaders([['app/src/main.jsx', 'if (__CENTRAL_STORE__) { go(); }']])).toEqual([]);
    expect(switchReaders([['app/src/ui/Shell.jsx', '// __CENTRAL_STORE__ is main.jsx\'s alone\n/* nor __CENTRAL_STORE__ */\nconst a = 1;']])).toEqual([]);
  });

  it('switchDefineProblems passes the comparison and reports the variable\'s own text in the define', () => {
    expect(switchDefineProblems("define: {\n    __CENTRAL_STORE__: JSON.stringify(process.env.SPRINKLES_CENTRAL === 'on'),\n  },")).toEqual([]);
    expect(switchDefineProblems('define: {\n    __CENTRAL_STORE__: JSON.stringify(process.env.SPRINKLES_CENTRAL),\n  },')).not.toEqual([]);
    expect(switchDefineProblems('define: {\n    __CENTRAL_STORE__: process.env.SPRINKLES_CENTRAL,\n  },')).not.toEqual([]);
    expect(switchDefineProblems("define: {\n    __CENTRAL_STORE__: JSON.stringify(process.env.SPRINKLES_CENTRAL !== 'on'),\n  },")).not.toEqual([]);
    expect(switchDefineProblems('define: {}')).not.toEqual([]);
  });

  it("copyRouteWriters reports '/api/copy' in a gallery specimen and in a second module, passes client.js and ignores a comment", () => {
    expect(copyRouteWriters([['app/src/ui/ComponentsPieces.jsx', "const specimen = '/api/copy?after=0';"]])).toEqual(['app/src/ui/ComponentsPieces.jsx']);
    expect(copyRouteWriters([['app/src/central/firstCopy.js', 'const route = `/api/copy?after=${n}`;']])).toEqual(['app/src/central/firstCopy.js']);
    expect(copyRouteWriters([[CLIENT, "return send('/api/copy');"]])).toEqual([]);
    expect(copyRouteWriters([['app/src/ui/Shell.jsx', '// the route /api/copy is the client\'s\nconst a = 1;']])).toEqual([]);
  });

  it('firstCopyPanelImporters reports an import of FirstCopyPanel.jsx from the Shell, passes main.jsx and ignores a comment', () => {
    expect(firstCopyPanelImporters([['app/src/ui/Shell.jsx', "import { FirstCopyProvider } from './FirstCopyPanel.jsx';"]])).toEqual(['app/src/ui/Shell.jsx']);
    expect(firstCopyPanelImporters([['app/src/router.jsx', "const x = import('./ui/FirstCopyPanel.jsx');"]])).toEqual(['app/src/router.jsx']);
    expect(firstCopyPanelImporters([['app/src/main.jsx', "import { FirstCopyProvider } from './ui/FirstCopyPanel.jsx';"]])).toEqual([]);
    expect(firstCopyPanelImporters([['app/src/ui/Shell.jsx', "// FirstCopyPanel.jsx stays out: import from './FirstCopyPanel.jsx' is main.jsx's alone"]])).toEqual([]);
    expect(firstCopyPanelImporters([['app/src/ui/Shell.jsx', "import { useFirstCopy } from './firstCopyContext.js';"]])).toEqual([]);
  });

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
    expect(networkCalls(OTHER, "const r = await fetch('/x');")).not.toEqual([]);
  });

  it('networkCalls reports a call through an injected function, fetchFn(...), outside client.js', () => {
    expect(networkCalls(OTHER, "const r = await fetchFn('https://evil.example/x');")).not.toEqual([]);
  });

  it('networkCalls reports { fetchFn = fetch } outside client.js', () => {
    expect(networkCalls(OTHER, 'function run({ fetchFn = fetch }) { return fetchFn; }')).not.toEqual([]);
  });

  it('networkCalls reports window.fetch, globalThis.fetch and self.fetch outside client.js', () => {
    expect(networkCalls(OTHER, "window.fetch('/x');")).not.toEqual([]);
    expect(networkCalls(OTHER, "globalThis.fetch('/x');")).not.toEqual([]);
    expect(networkCalls(OTHER, "self.fetch('/x');")).not.toEqual([]);
  });

  it('networkCalls ignores the word inside a comment', () => {
    expect(networkCalls(OTHER, '// no fetch( here\n/* nor fetch( here */\nconst a = 1;')).toEqual([]);
  });

  it('networkCalls reports XMLHttpRequest, sendBeacon and EventSource in any file', () => {
    expect(networkCalls(OTHER, 'new XMLHttpRequest();')).not.toEqual([]);
    expect(networkCalls(OTHER, "navigator.sendBeacon('/x');")).not.toEqual([]);
    expect(networkCalls(OTHER, "new EventSource('/x');")).not.toEqual([]);
  });

  it('networkCalls reports a WebSocket in client.js', () => {
    expect(networkCalls(CLIENT, GOOD_CLIENT + "\nnew WebSocket('/x');")).not.toEqual([]);
  });

  it('networkCalls passes a client whose one transport call sits in send and whose every send passes a literal /api/ path', () => {
    expect(networkCalls(CLIENT, GOOD_CLIENT)).toEqual([]);
  });

  it('networkCalls reports a send call in client.js to a full https address', () => {
    expect(networkCalls(CLIENT, GOOD_CLIENT + "\nsend('https://evil.example/x');")).not.toEqual([]);
  });

  it('networkCalls reports a send call in client.js with a variable first argument', () => {
    expect(networkCalls(CLIENT, GOOD_CLIENT + '\nsend(url);')).not.toEqual([]);
  });

  it('networkCalls reports a second transport call in client.js', () => {
    expect(networkCalls(CLIENT, GOOD_CLIENT + '\ntransport(path, {});')).not.toEqual([]);
  });

  it('networkCalls reports the word "fetches" in a second sentence of PrivacyPage.jsx, and passes the one allowed sentence', () => {
    const page = `<p>${ALLOWED_SENTENCE}, as any website does.</p>`;
    expect(networkCalls(PRIVACY_PAGE, page)).toEqual([]);
    expect(networkCalls(PRIVACY_PAGE, `${page}<p>Sprinkles also fetches your recipes.</p>`)).not.toEqual([]);
    expect(networkCalls(OTHER, page)).not.toEqual([]);
  });

  it('networkCalls removes the allowed sentence once only, so a second copy of it in PrivacyPage.jsx is reported', () => {
    const page = `<p>${ALLOWED_SENTENCE}, as any website does.</p>`;
    expect(networkCalls(PRIVACY_PAGE, page + page)).not.toEqual([]);
  });

  it('the allowance test fails when PrivacyPage.jsx lacks the sentence or holds it twice', () => {
    const sentence = `<p>${ALLOWED_SENTENCE}, as any website does.</p>`;
    expect(countOf('<p>Opening Sprinkles gets the app from its hosting service.</p>', ALLOWED_SENTENCE)).not.toBe(1);
    expect(countOf(sentence + sentence, ALLOWED_SENTENCE)).not.toBe(1);
    expect(countOf(sentence, ALLOWED_SENTENCE)).toBe(1);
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
