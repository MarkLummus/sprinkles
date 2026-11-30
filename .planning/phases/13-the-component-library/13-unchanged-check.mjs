// 13-01: the D-19 file check (first proof of COMP-04). It classifies every path under app/ that this
// phase has changed since the phase-start commit d640fb72 and fails on any path D-19 does not allow:
// the library folder, the component page files, additions to router.jsx and tokens.css, test files,
// app/tests, and the playwright-core devDependency (one package.json key, one lockfile entry).
//
// Usage (from the repo root):
//   node .planning/phases/13-the-component-library/13-unchanged-check.mjs
//   node .planning/phases/13-the-component-library/13-unchanged-check.mjs --selftest
//
// It reads the tree as it stands, committed or not: tracked files in the working tree against the
// start commit, plus new untracked files (status A). A rename or a deletion of an existing file is a
// FAIL. It writes nothing and starts no server.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const START = 'd640fb72';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const DEV_DEP = 'playwright-core';
const DEV_VERSION = '1.63.0';
const LOCK_ENTRY = `node_modules/${DEV_DEP}`;

const UNTOUCHED = [
  'app/src/ui/Button.jsx',
  'app/src/ui/Checkbox.jsx',
  'app/src/ui/Radio.jsx',
  'app/src/ui/Select.jsx',
  'app/src/ui/Segmented.jsx',
  'app/src/ui/Shell.jsx',
  'app/src/ui/PageNotice.jsx',
  'app/src/ui/useAnnouncer.js',
  'app/src/main.jsx',
  'app/src/styles/app.css',
  'app/src/styles/notebook.css',
  'app/src/styles/shell.css',
  'app/src/styles/home.css',
  'app/src/styles/print.css',
  'app/src/styles/fonts.css',
];

const git = (args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

// ---- content rules, each over text so the self-test can plant it ------------------------------

// A -U0 diff gains lines and loses none: no line starts with `-` other than the `---` header.
export function additionsOnly(diffText) {
  return diffText.split('\n').every((line) => !line.startsWith('-') || line.startsWith('---'));
}

// package.json: the two differ in exactly one key, devDependencies["playwright-core"] added as 1.63.0.
export function packageJsonAllowed(beforeText, afterText) {
  const before = JSON.parse(beforeText);
  const after = JSON.parse(afterText);
  if (before.devDependencies?.[DEV_DEP] !== undefined) return false;
  if (after.devDependencies?.[DEV_DEP] !== DEV_VERSION) return false;
  const stripped = structuredClone(after);
  delete stripped.devDependencies[DEV_DEP];
  return isDeepStrictEqual(before, stripped);
}

// package-lock.json: every top-level key but `packages` deep-equal; every `packages` entry at the
// start commit deep-equal in the working tree except the root entry "", whose only difference is
// devDependencies["playwright-core"] added as 1.63.0; and exactly one added entry,
// node_modules/playwright-core, at 1.63.0.
export function lockfileAllowed(beforeText, afterText) {
  const before = JSON.parse(beforeText);
  const after = JSON.parse(afterText);
  const { packages: beforePackages, ...beforeRest } = before;
  const { packages: afterPackages, ...afterRest } = after;
  if (!isDeepStrictEqual(beforeRest, afterRest)) return false;
  if (!beforePackages || !afterPackages) return false;
  for (const key of Object.keys(beforePackages)) {
    if (!(key in afterPackages)) return false;
    if (key === '') continue;
    if (!isDeepStrictEqual(beforePackages[key], afterPackages[key])) return false;
  }
  const rootBefore = beforePackages[''];
  const rootAfter = structuredClone(afterPackages['']);
  if (rootBefore.devDependencies?.[DEV_DEP] !== undefined) return false;
  if (rootAfter.devDependencies?.[DEV_DEP] !== DEV_VERSION) return false;
  delete rootAfter.devDependencies[DEV_DEP];
  if (!isDeepStrictEqual(rootBefore, rootAfter)) return false;
  const added = Object.keys(afterPackages).filter((key) => !(key in beforePackages));
  return added.length === 1 && added[0] === LOCK_ENTRY && afterPackages[LOCK_ENTRY].version === DEV_VERSION;
}

// ---- classifier ---------------------------------------------------------------------------------

const isTest = (p) => /^app\/src\/.*\.test\.jsx?$/.test(p);
const isLibrary = (p) => p.startsWith('app/src/ui/library/');
const isComponentPage = (p) => /^app\/src\/ui\/Components[^/]*\.(jsx|css)$/.test(p);

// Returns { ok, why, content? }. `content` names a file whose text rule the caller must also apply
// (the rule needs git, so the self-test plants it separately).
export function classify(statusLine) {
  const parts = statusLine.trim().split(/\s+/);
  const status = parts[0];
  const paths = parts.slice(1);
  const p = paths[paths.length - 1];
  if (status.startsWith('R') || status.startsWith('C')) return { ok: false, why: 'renamed or copied' };
  if (status.startsWith('D')) return { ok: false, why: 'deleted' };
  const addedOrModified = status === 'A' || status === 'M';
  if (!addedOrModified) return { ok: false, why: `status ${status}` };
  if (isLibrary(p) || isComponentPage(p) || isTest(p)) return { ok: true };
  if (p.startsWith('app/tests/')) return status === 'A' ? { ok: true } : { ok: false, why: 'existing app/tests file modified' };
  if (status === 'M' && (p === 'app/src/router.jsx' || p === 'app/src/styles/tokens.css')) return { ok: true, content: 'additions' };
  if (status === 'M' && p === 'app/package.json') return { ok: true, content: 'package' };
  if (status === 'M' && p === 'app/package-lock.json') return { ok: true, content: 'lockfile' };
  return { ok: false, why: 'not allowed by D-19' };
}

// ---- self-test ----------------------------------------------------------------------------------

function selftest() {
  let failed = 0;
  let n = 0;
  const expect = (label, got, want) => {
    n += 1;
    if (got !== want) {
      console.log(`FAIL selftest ${label}`);
      failed += 1;
    }
  };

  const nameStatus = [
    ['M app/src/ui/Button.jsx', false],
    ['M app/src/styles/app.css', false],
    ['D app/src/ui/Radio.jsx', false],
    ['M app/src/main.jsx', false],
    ['M app/src/ui/RecipePage.jsx', false],
    ['R100 app/src/ui/Select.jsx app/src/ui/library/Select.jsx', false],
    ['A app/src/ui/library/Button.jsx', true],
    ['A app/src/ui/ComponentsPage.jsx', true],
    ['M app/src/ui/tabindex-scan.test.js', true],
    ['A app/tests/components-ring.test.js', true],
  ];
  for (const [line, want] of nameStatus) expect(line, classify(line).ok, want);

  const diffAdded = '--- a/app/src/router.jsx\n+++ b/app/src/router.jsx\n@@ -168,0 +169 @@\n+      { path: \'/components\', Component: ComponentsPage },\n';
  const diffRemoved = '--- a/app/src/router.jsx\n+++ b/app/src/router.jsx\n@@ -168 +168 @@\n-      { path: \'/kitchen\', element: <Placeholder name="Kitchen" /> },\n+      { path: \'/kitchen\', element: <Placeholder name="Pantry" /> },\n';
  expect('router additions-only diff passes', additionsOnly(diffAdded), true);
  expect('router diff with a removed line fails', additionsOnly(diffRemoved), false);

  const pkgBefore = JSON.stringify({ name: 'app', dependencies: { react: '19.2.8' }, devDependencies: { vitest: '5.0.0' } });
  const pkgTwo = JSON.stringify({
    name: 'app',
    dependencies: { react: '19.2.9' },
    devDependencies: { vitest: '5.0.0', [DEV_DEP]: DEV_VERSION },
  });
  expect('package.json with a second changed key fails', packageJsonAllowed(pkgBefore, pkgTwo), false);

  const lockBefore = {
    name: 'app',
    lockfileVersion: 3,
    packages: {
      '': { name: 'app', devDependencies: { vitest: '5.0.0' } },
      'node_modules/vitest': { version: '5.0.0', resolved: 'https://r/vitest', integrity: 'sha512-a' },
      'node_modules/tinyspy': { version: '4.0.0', resolved: 'https://r/tinyspy', integrity: 'sha512-b' },
    },
  };
  const lockOne = structuredClone(lockBefore);
  lockOne.packages[''].devDependencies[DEV_DEP] = DEV_VERSION;
  lockOne.packages[LOCK_ENTRY] = { version: DEV_VERSION, resolved: 'https://r/playwright-core', integrity: 'sha512-c', dev: true, bin: { 'playwright-core': 'cli.js' } };
  const lockDrift = structuredClone(lockOne);
  lockDrift.packages['node_modules/tinyspy'].version = '4.0.1';
  expect('lockfile adding only node_modules/playwright-core passes', lockfileAllowed(JSON.stringify(lockBefore), JSON.stringify(lockOne)), true);
  expect('lockfile also changing a transitive entry fails', lockfileAllowed(JSON.stringify(lockBefore), JSON.stringify(lockDrift)), false);

  if (failed > 0) process.exit(1);
  console.log(`PASS selftest ${n} planted`);
}

if (process.argv.includes('--selftest')) {
  selftest();
  process.exit(0);
}

// ---- the real check -----------------------------------------------------------------------------

let failures = 0;
const changed = new Map();
for (const line of git(['diff', '--name-status', '--find-renames', START, '--', 'app']).split('\n')) {
  if (!line.trim()) continue;
  const parts = line.split('\t');
  changed.set(parts[parts.length - 1], parts.length > 2 ? `${parts[0]} ${parts[1]} ${parts[2]}` : `${parts[0]} ${parts[1]}`);
}
for (const file of git(['ls-files', '--others', '--exclude-standard', '--', 'app']).split('\n')) {
  if (file.trim() && !changed.has(file)) changed.set(file, `A ${file}`);
}

const contentOk = {
  additions: (file) => additionsOnly(git(['diff', '-U0', START, '--', file])),
  package: () => packageJsonAllowed(git(['show', `${START}:app/package.json`]), readWorking('app/package.json')),
  lockfile: () => lockfileAllowed(git(['show', `${START}:app/package-lock.json`]), readWorking('app/package-lock.json')),
};
function readWorking(rel) {
  return execFileSync('cat', [rel], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

let allowed = 0;
for (const [file, line] of [...changed].sort(([a], [b]) => a.localeCompare(b))) {
  const result = classify(line);
  const status = line.split(/\s+/)[0];
  if (result.ok && result.content && !contentOk[result.content](file)) {
    console.log(`FAIL changed ${status} ${file} (${result.content === 'additions' ? 'a line was removed' : `${result.content} change is more than the playwright-core ${DEV_VERSION} devDependency`})`);
    failures += 1;
  } else if (result.ok) {
    console.log(`PASS allowed ${status} ${file}`);
    allowed += 1;
  } else {
    console.log(`FAIL changed ${status} ${file} (${result.why})`);
    failures += 1;
  }
}

let untouched = 0;
for (const file of UNTOUCHED) {
  if (changed.has(file)) {
    console.log(`FAIL changed ${file} (named as untouched)`);
    failures += 1;
  } else {
    console.log(`PASS untouched ${file}`);
    untouched += 1;
  }
}

if (failures > 0) process.exit(1);
console.log(`UNCHANGED PASS ${allowed} allowed, ${untouched} untouched`);
