// Mutation harness. Usage: node mutate.mjs <mutations.json> [id ...]
// Each mutation: { id, file (under repo/app), find, replace, nth?, note, scope? (vitest args) }
// Applies the change in the lane copy, runs Vitest once with a JSON report, restores the file from git,
// and writes out/mutations/<id>.json plus a line in out/mutations/summary.tsv.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const app = path.join(here, 'repo', 'app');
const outDir = path.join(here, 'out', 'mutations');
fs.mkdirSync(outDir, { recursive: true });
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const want = process.argv.slice(3);
for (const m of list) {
  if (want.length && !want.includes(m.id)) continue;
  if (!want.length && fs.existsSync(path.join(outDir, m.id + '.json'))) continue;
  const edits = m.edits ?? [{ file: m.file, find: m.find, replace: m.replace, nth: m.nth, all: m.all }];
  const saved = [];
  let bad = null;
  for (const e of edits) {
    const file = path.join(app, e.file);
    const src = fs.readFileSync(file, 'utf8');
    const count = src.split(e.find).length - 1;
    if (count === 0 || (count > 1 && e.nth === undefined && !e.all)) { bad = `${e.file}: find matched ${count} times`; break; }
    let out;
    if (e.all) out = src.split(e.find).join(e.replace);
    else if (e.nth === undefined) out = src.replace(e.find, () => e.replace);
    else { const parts = src.split(e.find); out = parts.slice(0, e.nth + 1).join(e.find) + e.replace + parts.slice(e.nth + 1).join(e.find); }
    saved.push([file, src, out]);
  }
  if (bad) { console.log(`${m.id}\tSKIP ${bad}`); continue; }
  for (const [file, , out] of saved) fs.writeFileSync(file, out);
  const restore = () => { for (const [file, src] of saved) fs.writeFileSync(file, src); };
  const report = path.join(outDir, m.id + '.report.json');
  const t0 = Date.now();
  let r;
  try {
    r = spawnSync('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${report}`, ...(m.scope ?? [])], { cwd: app, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 15 * 60 * 1000 });
  } finally {
    restore();
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  let failed = [], total = 0, suitesFailed = [];
  try {
    const j = JSON.parse(fs.readFileSync(report, 'utf8'));
    total = j.numTotalTests;
    for (const tr of j.testResults) {
      const f = path.relative(app, tr.name);
      const bad = tr.assertionResults.filter((a) => a.status === 'failed');
      if (bad.length) failed.push({ file: f, count: bad.length, of: tr.assertionResults.length, names: bad.slice(0, 6).map((a) => a.fullName) });
      else if (tr.status === 'failed') suitesFailed.push({ file: f, message: (tr.message || '').slice(0, 300) });
    }
    fs.unlinkSync(report);
  } catch (e) { suitesFailed.push({ file: 'REPORT', message: String(e) + (r.stderr || '').slice(-500) }); }
  const nFailed = failed.reduce((a, f) => a + f.count, 0);
  const res = { ...m, secs, total, failedTests: nFailed, failedFiles: failed.length, suiteErrors: suitesFailed, failed };
  fs.writeFileSync(path.join(outDir, m.id + '.json'), JSON.stringify(res, null, 1));
  const line = `${m.id}\t${nFailed}\t${failed.length}\t${suitesFailed.length}\t${secs}s\t${m.file ?? edits.map((e) => e.file).join('+')}\t${m.note}`;
  fs.appendFileSync(path.join(outDir, 'summary.tsv'), line + '\n');
  console.log(line);
  console.log('   ' + failed.sort((a, b) => b.count - a.count).slice(0, 8).map((f) => `${f.file}:${f.count}`).join(' '));
}
const st = spawnSync('git', ['status', '--short', '--', 'app/src', 'app/worker', 'app/sw', 'app/scripts'], { cwd: path.join(here, 'repo'), encoding: 'utf8' });
console.log('git status after:', JSON.stringify(st.stdout));
