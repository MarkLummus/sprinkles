// A page that left the site, in the Mac's own WebKit with its real back/forward cache: it must not hold the newer
// window up, and Back must still show what was typed. Needs swiftc and a Mac session that can open a window.

// Not on the release list: it needs a second build, and Vitest holds the rules on every run. A release that raises
// DB_VERSION runs it against the live build and against its own.

// PROBE_DIST=/abs/build [PROBE_NEWER=/abs/newer-build] node <this file>, from the repo root; plain builds.
// Without PROBE_NEWER one is made from a copy of app/. Ends "PROBE PASS n checks" or "PROBE FAIL m lines".

import { spawn, spawnSync } from 'node:child_process';
import { cpSync, createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..', '..', 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const scratch = mkdtempSync(path.join(os.tmpdir(), 'cel-bfcache-'));

function named(variable) {
  const dist = process.env[variable];
  if (!dist || !path.isAbsolute(dist) || path.resolve(dist) === path.join(APP, 'dist') || !existsSync(path.join(dist, 'index.html'))) {
    throw new Error(`${variable} must name a scratch build by its absolute path, never app/dist`);
  }
  return dist;
}

function buildNewer() {
  const copy = path.join(scratch, 'app');
  const out = path.join(scratch, 'newer');
  cpSync(APP, copy, { recursive: true, filter: (src) => !['node_modules', 'dist', '.vite'].includes(path.basename(src)) });
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const dbPath = path.join(copy, 'src', 'store', 'db.js');
  const source = readFileSync(dbPath, 'utf8');
  const declaration = source.match(/export const DB_VERSION = (\d+);/);
  if (!declaration) throw new Error('no DB_VERSION declaration found in the copy of db.js');
  writeFileSync(dbPath, source.replace(declaration[0], `export const DB_VERSION = ${Number(declaration[1]) + 1};`));
  const mainPath = path.join(copy, 'src', 'main.jsx');
  writeFileSync(mainPath, `${readFileSync(mainPath, 'utf8')}\nglobalThis.__celNewer = true;\n`);
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the newer build did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  return out;
}

const OLD = named('PROBE_DIST');
const NEW = process.env.PROBE_NEWER ? named('PROBE_NEWER') : buildNewer();
const entryOf = (dist) => readFileSync(path.join(dist, 'index.html'), 'utf8').match(/<script type="module"[^>]*src="([^"]+)"/)[1];
if (entryOf(OLD) === entryOf(NEW)) throw new Error('the two builds are the same');

const program = path.join(scratch, 'bfcache');
const built = spawnSync('xcrun', ['swiftc', path.join(HERE, '261229-cel-bfcache.swift'), '-o', program], { stdio: 'inherit' });
if (built.status !== 0) process.exit(1);

let current = OLD;
const server = http.createServer((request, response) => {
  const asked = path.normalize(new URL(request.url, 'http://x').pathname);
  if (asked === '/__old' || asked === '/__new') {
    current = asked === '/__old' ? OLD : NEW;
    response.setHeader('content-type', 'text/html');
    response.end('<p>ok</p>');
    return;
  }
  // No service worker: it would answer for the other build.
  if (asked === '/sw.js') {
    response.statusCode = 404;
    response.end();
    return;
  }
  const found = [current, OLD, NEW].map((dist) => path.join(dist, asked)).find((file) => existsSync(file) && statSync(file).isFile()) ?? path.join(current, 'index.html');
  response.setHeader('content-type', TYPES[path.extname(found)] ?? 'application/octet-stream');
  createReadStream(found).pipe(response);
});
// Both names of the machine, so that leaving for the other one is leaving the site.
await new Promise((resolve) => server.listen(0, resolve));
const child = spawn(program, [`http://127.0.0.1:${server.address().port}`, entryOf(NEW)], { stdio: 'inherit' });
const timer = setTimeout(() => child.kill('SIGKILL'), 120000);
const code = await new Promise((resolve) => child.on('exit', resolve));
clearTimeout(timer);
server.close();
server.closeAllConnections();
// The compiled program and the builds made here go with their folder.
rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
if (code === null) console.log('PROBE FAIL 1 lines, the program did not end in time');
process.exit(code === 0 ? 0 : 1);
