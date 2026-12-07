// Phase 15, D-02: the temporary spike host, `node app/scripts/deploy-spike.mjs`.
// Deploys the real build, the gated main commit, to try.sprinkl.es as its own Worker (sprinkles-spike)
// behind its own Access application, so the service worker meets the real login before it goes near
// sprinkl.es. It is runDeploy with another site: every production gate, the suite, the dist checks
// and the outside check run exactly as for production, and the token is read from its own Keychain
// item. Mark runs it from the repo root. It never deploys to sprinkl.es.
//
// The device probe (app/spike/probe.html) is staged into the build as assets/probe.html and opened at
// /assets/probe: `assets` is a static folder for both route rules, so the worker never answers it
// with the app (a probe at the top level would redirect to an app route).
//
// `node app/scripts/deploy-spike.mjs --next-build` (plan 15-12) deploys the same gated commit as a NEW
// build. Two deploys of one commit are one build, so no new worker would wait on a tab that holds the
// first; plan 15-10 runs a pen across Update on the spike host with it, before plan 15-11 deletes this
// file. The flag is the only argument it takes, and only alone: the build is marked right after it
// finishes, so DIST, DIGEST and RECHECK cover the marked files and every production gate still runs.
// deploy.mjs never takes it: the flag is stripped here, so runDeploy's args gate (which refuses anything
// but --placeholder) never sees it, and `--next-build --placeholder` reaches that gate whole and fails.
//
// Plan 15-11 deletes this file, its config and the site seam in deploy.mjs.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TEAM_HOST, WORKERS_DEV_SUBDOMAIN } from './deploy-checks.mjs';
import { runDeploy } from './deploy.mjs';

export const SPIKE_HOST = 'try.sprinkl.es';

export const SPIKE_SITE = {
  configFile: 'wrangler.spike.jsonc',
  workerName: 'sprinkles-spike',
  command: 'node app/scripts/deploy-spike.mjs',
  keychainToken: 'sprinkles-spike-cloudflare-api-token',
  www: false,
  extraPaths: ['/assets/probe'],
  extraDist: [{ from: 'app/spike/probe.html', to: 'assets/probe.html' }],
};

const STAMP_OK = /^[0-9A-Za-z:._+-]+$/;
const INDEX_ENTRY = /\{[^{}]*"url":"index\.html"[^{}]*\}/g;

// Makes the built folder a new build: index.html gains a meta tag named sprinkles-spike-build holding the
// stamp, and index.html's entry in sw.js gets a new revision (the first 32 hex characters of the stamp's
// sha256, the shape Workbox writes), so a tab on the previous build sees a new worker whose install
// fetches the new index.html. Nothing else is written. Everything is checked before anything is
// written, so a folder that cannot take the mark is left as it was. Returns the two revisions.
export function markNextBuild(distDir, stamp) {
  if (!STAMP_OK.test(stamp)) throw new Error(`the build stamp ${JSON.stringify(stamp)} is not made of letters, digits and : . _ + -`);
  const indexPath = path.join(distDir, 'index.html');
  const swPath = path.join(distDir, 'sw.js');
  const html = fs.readFileSync(indexPath, 'utf8');
  const sw = fs.readFileSync(swPath, 'utf8');
  if (!html.includes('</head>')) throw new Error('index.html has no </head> to put the build stamp before');
  const entries = sw.match(INDEX_ENTRY) ?? [];
  if (entries.length !== 1) throw new Error(`sw.js holds ${entries.length} index.html precache entries, not one`);
  const before = entries[0].match(/"revision":"([^"]*)"/)?.[1];
  if (before === undefined) throw new Error('the index.html precache entry in sw.js has no revision to change');
  const after = createHash('sha256').update(stamp).digest('hex').slice(0, 32);
  fs.writeFileSync(indexPath, html.replace('</head>', () => `<meta name="sprinkles-spike-build" content="${stamp}"></head>`));
  fs.writeFileSync(swPath, sw.replace(entries[0], () => entries[0].replace(`"revision":"${before}"`, () => `"revision":"${after}"`)));
  return { before, after };
}

// What the spike's runDeploy gets besides the site and config. Only the argument list ['--next-build'] on
// its own acts: the argv handed on is empty and the spawn marks the staged build once it exited 0 (the
// build is the `npm run build -- --outDir <folder>` call; every other command is run as deploy.mjs runs
// it and passed through). Any other list, `--next-build` beside `--placeholder` included, goes on whole.
export function spikeDeps(argv, { spawnSync: run = spawnSync, now = () => new Date().toISOString(), log = console.log } = {}) {
  if (argv.length !== 1 || argv[0] !== '--next-build') return { argv };
  const stamp = now();
  return {
    argv: [],
    spawn(cmd, args, opts = {}) {
      const r = run(cmd, args, { stdio: 'inherit', ...opts });
      const result = { status: r.status, error: r.error };
      const isBuild = cmd === 'npm' && args[0] === 'run' && args[1] === 'build';
      if (isBuild && !result.error && result.status === 0) {
        try {
          const outDir = args[args.indexOf('--outDir') + 1];
          if (!outDir) throw new Error('the build named no --outDir');
          markNextBuild(outDir, stamp);
          log(`BUILD next-build ${stamp}`);
        } catch (error) {
          // A build that cannot be marked is not deployed: the step reports a failed build.
          log(`BUILD FAIL next-build: ${error.message}`);
          return { status: 1, error: undefined };
        }
      }
      return result;
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runDeploy({
    site: SPIKE_SITE,
    config: { mainHost: SPIKE_HOST, teamHost: TEAM_HOST, workersDevSubdomain: WORKERS_DEV_SUBDOMAIN },
    ...spikeDeps(process.argv.slice(2)),
  }).then((code) => process.exit(code));
}
