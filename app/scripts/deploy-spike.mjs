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
// Plan 15-11 deletes this file, its config and the site seam in deploy.mjs.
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runDeploy({
    site: SPIKE_SITE,
    config: { mainHost: SPIKE_HOST, teamHost: TEAM_HOST, workersDevSubdomain: WORKERS_DEV_SUBDOMAIN },
  }).then((code) => process.exit(code));
}
