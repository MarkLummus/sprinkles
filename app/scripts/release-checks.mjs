// The fixed list behind `npm --prefix app run release-check`. Data only: adding a check is one entry.
//
// name     what the run's line and its log file are called.
// script   the check, from the repository root.
// args     what it is given.
// engines  one run for each, with --engine=<engine> added; null is one run of a script that takes no
//          engine and runs both itself.
// env      each variable it gets beside PATH, HOME and TMPDIR, with the value it names: 'central' the
//          switch-on build, 'plain' the build without it, 'wrangler' the repository's own.
// last     its last line when it passes, the count included, for one run. Nothing but this exact line
//          passes: a script that ran nothing still exits 0 ("PASS 0 checks").
//
// Left out: 17-sync-walk --recount (a timing; over its limit it prints a line and still passes),
// --serve-lan (no walk, it serves until stopped) and 17-cpu-harness.mjs (its header: a reading, not a
// gate).

const QUICK = '.planning/quick';
const PHASES = '.planning/phases';
const BOARDS = '.planning/canvas-generators';
const BOTH = ['webkit', 'chrome'];

const central = { PROBE_DIST: 'central', WRANGLER: 'wrangler' };
const withPlain = { PROBE_DIST: 'central', PROBE_PLAIN: 'plain', WRANGLER: 'wrangler' };

const probe = (name, folder, count, env = central) => ({
  name,
  script: `${QUICK}/${folder}/${name}-probe.mjs`,
  args: [],
  engines: BOTH,
  env,
  last: `PROBE PASS ${count} checks`,
});

const walk = (mode, count) => ({
  name: `17-sync-walk-${mode ?? 'default'}`,
  script: `${PHASES}/17-changes-travel-between-the-devices/17-sync-walk.mjs`,
  args: mode ? [`--${mode}`] : [],
  engines: BOTH,
  env: central,
  last: `WALK PASS ${count} checks`,
});

export const RELEASE = {
  // Short ones first.
  checks: [
    // No Worker serves it, so it takes the plain build; on the other one it fails.
    {
      name: '261224-b6q',
      script: `${QUICK}/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs`,
      args: [],
      engines: null,
      env: { PROBE_DIST: 'plain' },
      last: 'PROBE PASS 14 checks',
    },
    // The same: the plain build, and both engines in its own run.
    {
      name: '261224-gjd',
      script: `${QUICK}/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs`,
      args: [],
      engines: null,
      env: { PROBE_DIST: 'plain' },
      last: 'PROBE PASS 62 checks',
    },
    {
      name: '261224-r76',
      script: `${QUICK}/261224-r76-a-kept-edit-that-no-longer-fits-is-read-/261224-r76-probe.mjs`,
      args: [],
      engines: null,
      env: { PROBE_DIST: 'plain' },
      last: 'PROBE PASS 54 checks',
    },
    // Both engines in its own run, on both builds.
    {
      name: '17.1-one-window',
      script: `${PHASES}/17.1-one-editing-window-per-browser/17.1-probe.mjs`,
      args: [],
      engines: null,
      env: withPlain,
      last: 'PROBE PASS 212 checks',
    },
    {
      name: '261225-041',
      script: `${QUICK}/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs`,
      args: [],
      engines: null,
      env: withPlain,
      last: 'PROBE PASS 112 checks',
    },
    probe('261224-b6t', '261224-b6t-a-next-version-keeps-its-parent-as-it-wa', 33),
    probe('261223-mow', '261223-mow-the-recipe-page-reads-again-in-place-wit', 40),
    probe('261223-8u6', '261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w', 67),
    probe('261224-62h', '261224-62h-a-kept-correct-draft-keeps-what-changed-', 171, withPlain),
    probe('261223-rsk', '261223-rsk-one-draft-per-version-an-opener-brings-k', 317, withPlain),
    walk(null, 15),
    walk('clash', 18),
    walk('late', 10),
    walk('pens', 34),
    walk('two-tabs', 32),
    walk('offline', 6),
    walk('import', 11),
    walk('signin', 11),
    walk('couldnt-check', 23),
    walk('set-aside', 10),
    walk('print', 3),
    walk('narrow', 40),
  ],
  // The files under .planning that the scripts above read beside themselves. The record's key holds them.
  shared: [
    `${PHASES}/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs`,
    `${PHASES}/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs`,
    `${BOARDS}/boards/OD_Draft.dc.html`,
    `${BOARDS}/boards/OD_Other.dc.html`,
    `${BOARDS}/boards/TR_Window.dc.html`,
    `${BOARDS}/boards/TR_Controls.dc.html`,
    `${BOARDS}/onedraft-measure.json`,
    `${BOARDS}/threerules-measure.json`,
  ],
};
