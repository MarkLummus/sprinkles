// Phase 17.1: serves a plain scratch build, compiles 17.1-bfcache.swift and runs it. A check of the phase, not of the
// release list: it needs Xcode's swiftc and a Mac session that can open a window (it stands outside the screen).
// Usage from the repo root: PROBE_PLAIN=<scratch build> node .planning/phases/17.1-one-editing-window-per-browser/17.1-bfcache.mjs
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = process.env.PROBE_PLAIN;
if (!DIST || !existsSync(path.join(DIST, 'index.html'))) throw new Error('PROBE_PLAIN names no build');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const folder = mkdtempSync(path.join(os.tmpdir(), '171-bfcache-'));
const program = path.join(folder, 'bfcache');
const source = fileURLToPath(new URL('./17.1-bfcache.swift', import.meta.url));
const built = spawnSync('xcrun', ['swiftc', source, '-o', program], { stdio: 'inherit' });
if (built.status !== 0) process.exit(1);
// Both names of the machine, so that leaving for the other one is leaving the site.
const server = http.createServer((request, response) => {
  const asked = path.join(DIST, path.normalize(new URL(request.url, 'http://x').pathname));
  const found = existsSync(asked) && statSync(asked).isFile() ? asked : path.join(DIST, 'index.html');
  response.setHeader('content-type', TYPES[path.extname(found)] ?? 'application/octet-stream');
  createReadStream(found).pipe(response);
});
await new Promise((resolve) => server.listen(0, resolve));
const child = spawn(program, [`http://127.0.0.1:${server.address().port}`], { stdio: 'inherit' });
const timer = setTimeout(() => child.kill('SIGKILL'), 120000);
const code = await new Promise((resolve) => child.on('exit', resolve));
clearTimeout(timer);
server.close();
server.closeAllConnections();
rmSync(folder, { recursive: true, force: true });
process.exit(code === 0 ? 0 : 1);
