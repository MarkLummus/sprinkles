#!/bin/sh
# Phase 17's checks in one command, ending "PHASE17 PASS".
#
#   sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh
#
# It takes a long while (two builds, every walk in two engines): run it to its last line. Set TMPDIR to a
# folder of your own first; everything it makes goes under ${TMPDIR}/sprinkles-17-check (the walks' own scratch
# folders are put under that too, so nothing here touches a folder another run uses, and the walk's own folder
# sprinkles-17 and the conform's sprinkles-17-conform are never this script's build folder).
#
# Two scratch builds, never app/dist:
#   dist-check    a default build (no SPRINKLES_CENTRAL), the one every Phase 15 step runs on, unchanged in what it
#                 requires: 15-check.sh's steps, with the same need lines
#   dist-central  SPRINKLES_CENTRAL=on, the one every Phase 16 and Phase 17 walk runs on, served through the dev
#                 entry (app/worker-dev: the real Worker, the real API, a local D1; only the identity provider is
#                 replaced)
#
# Before its first walk or conform step it sets and exports WRANGLER to the repo's own
# app/node_modules/.bin/wrangler (4.169.0) as 16-check.sh lines 98-99 do, and sets PROBE_DIST to the build each step
# runs on (dist-check for the Phase 15 steps, dist-central for the rest) as 16-check.sh lines 117-118 and 158-159 do:
# 15-offline-walk.mjs, which every walk and conform imports, exits at import without either (K90).
#
# Steps, in order:
#   suite-app, suite-worker   the whole app suite as its two vitest projects (app in node and jsdom, worker in workerd),
#                    each by name from app/ (the npm form has hung inside linked worktrees, as 13-check.sh records)
#   build, build-central
#   Phase 15 and Phase 16, every step of 16-check.sh with its need line, in its order:
#     walk, update, pens   15-offline-walk.mjs plain, --update, --pens (exactly six "keeps typing across Update" lines)
#     offer, policy        15-offer-conform.mjs --selftest and 15-policy-conform.mjs --selftest
#     board-webkit, board-chrome   13-board-check.mjs over the six board specs, --selftest --complete --evidence, once
#                          per engine through --engine, at least six PASS coverage lines
#     rows15               15-row-check.mjs
#     copy-selftest, copy, behind, tools, fake   the three Phase 16 conformance scripts and 16-api-fake.mjs --selftest
#     first-copy, old-profile, failed-upgrade, two-tabs, second-identity   every mode of 16-first-copy-walk.mjs
#     rows-selftest, rows  16-row-check.mjs --selftest, then over 16-device-checks.md
#     inside-script        16-inside-check.js reads no cookie, holds no line comment, and is the script line of
#                          check-api-inside's row byte for byte; no row says "median"
#     policy-03            the POLICY-03 sweep (the register, the two settled labels, PRODUCT.md)
#   Phase 17:
#     upgrade, upgrade-failed   17-upgrade-walk.mjs plain and --failed-upgrade (the 11 to 12 database upgrade)
#     sync, sync-clash, sync-late, sync-pens, sync-two-tabs, sync-signin, sync-offline, sync-couldnt-check,
#     sync-set-aside, sync-import, sync-print, sync-narrow, sync-recount   every mode of 17-sync-walk.mjs
#                          (--serve-lan is no walk: it serves a build for the iPad until a signal, and is not run here)
#     conform17            17-sync-conform.mjs --selftest
#     rows17               16-row-check.mjs over 17-device-checks.md
#     privacy-gate         D-18: app/src/ui/PrivacyPage.jsx is unchanged since 974f6b69
#     parity               the two merge.js and the two canonical.js (app/src/domain and app/worker) are one file each,
#                          byte for byte
#
# Pins that Phase 17 moved on purpose, so a Phase 16 step above passes on this build (K21, N43):
#   - 16-first-copy-walk.mjs (steps first-copy, old-profile, failed-upgrade, two-tabs, second-identity): its four
#     database-version pins (11 to 12), moved by plan 17-04, the plan that raised DB_VERSION to 12
#   - 16-behind-conform.mjs (step behind): the joined device at the central version shows the status item first in the
#     tools, reading Up to date (it showed no status item), moved by plan 17-15 (the item came with plan 17-10)
#   - 16-tools-conform.mjs (step tools): at 723 the status item stands alone in the bar, with none of Tools, Search,
#     Import, Export or Update, moved by plan 17-15 (the item came with plan 17-10)
#
# Playwright WebKit and desktop Chrome on the Mac are not the iPad: every result is device-unverified, and the rows in
# 17-device-checks.md are Mark's. PHASE17 PASS is the automated gate only, not acceptance (17-RECORD.md, "Open at
# UAT"). It writes nothing under app/ and sends nothing to Cloudflare: no deploy, no remote wrangler command, no
# token, no Keychain read.
#
# The last line is PHASE17 PASS (exit 0) or PHASE17 FAIL <step> (exit 1).
set -u

cd "$(git rev-parse --show-toplevel)" || { echo "PHASE17 FAIL root"; exit 1; }

PHASE=.planning/phases/17-changes-travel-between-the-devices
P16=.planning/phases/16-the-central-store-and-each-device-s-first-copy
P15=.planning/phases/15-sprinkles-opens-with-no-connection
P13=.planning/phases/13-the-component-library
T="${TMPDIR:-/tmp}"
S="${T%/}/sprinkles-17-check"
mkdir -p "$S/tmp"
# The scripts put their own scratch sites under os.tmpdir(): keep it inside this run's folder.
TMPDIR="$S/tmp"
export TMPDIR

# Runs a command, shows its output, and stops the script when it exits non-zero or prints a line
# starting FAIL. The output is kept in $S/check-<name>.txt.
step() {
  NAME="$1"
  shift
  echo "== $NAME"
  if ! "$@" > "$S/check-$NAME.txt" 2>&1; then
    cat "$S/check-$NAME.txt"
    echo "FAIL $NAME exited non-zero"
    echo "PHASE17 FAIL $NAME"
    exit 1
  fi
  cat "$S/check-$NAME.txt"
  if grep -q '^FAIL' "$S/check-$NAME.txt"; then
    echo "FAIL $NAME printed a FAIL line"
    echo "PHASE17 FAIL $NAME"
    exit 1
  fi
}

# Stops the script unless the step's output holds a line matching the pattern.
need() {
  if ! grep -Eq "$2" "$S/check-$1.txt"; then
    echo "FAIL $1 printed no line matching $2"
    echo "PHASE17 FAIL $1"
    exit 1
  fi
}

# Stops the script unless the command succeeds; the command's own words are the reason.
must() {
  NAME="$1"
  shift
  if ! "$@"; then
    echo "FAIL $NAME"
    echo "PHASE17 FAIL $NAME"
    exit 1
  fi
}

WRANGLER="$(pwd)/app/node_modules/.bin/wrangler"
export WRANGLER

# Both vitest projects, each by name, so a project that ran no tests cannot hide behind the other's count: app
# (node and jsdom) and worker (workerd).
for PROJECT in app worker; do
  step "suite-$PROJECT" sh -c "cd app && npx vitest run --project $PROJECT"
  if ! grep -Eq 'Test Files +[1-9][0-9]* passed' "$S/check-suite-$PROJECT.txt" || ! grep -Eq 'Tests +[1-9][0-9]* passed' "$S/check-suite-$PROJECT.txt" || grep -Eq '[0-9]+ failed' "$S/check-suite-$PROJECT.txt"; then
    echo "FAIL suite-$PROJECT did not end with every test passing"
    echo "PHASE17 FAIL suite-$PROJECT"
    exit 1
  fi
done

step build env -u SPRINKLES_CENTRAL npm --prefix app run build -- --outDir "$S/dist-check" --emptyOutDir
step build-central env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir

# ---- Phase 15's steps, on the default build -----------------------------------------------------------------

PROBE_DIST="$S/dist-check"
export PROBE_DIST

step walk node "$P15/15-offline-walk.mjs"
need walk '^WALK PASS '

step update node "$P15/15-offline-walk.mjs" --update
need update '^WALK PASS '

step pens node "$P15/15-offline-walk.mjs" --pens
need pens '^WALK PASS '
if [ "$(grep -Ec '^PASS pen .* keeps typing across Update$' "$S/check-pens.txt")" -ne 6 ]; then
  echo "FAIL pens printed other than six 'keeps typing across Update' lines"
  echo "PHASE17 FAIL pens"
  exit 1
fi

step offer node "$P15/15-offer-conform.mjs" --selftest
need offer '^CONFORM PASS '

step policy node "$P15/15-policy-conform.mjs" --selftest
need policy '^CONFORM PASS '

for ENGINE in webkit chrome; do
  step "board-$ENGINE" node "$P13/13-board-check.mjs" \
    "$P13/13-board-actions.mjs" "$P13/13-board-pieces.mjs" "$P13/13-board-sheet.mjs" "$P15/15-board-library.mjs" \
    "$P16/16-board-barlist.mjs" "$P16/16-board-round4.mjs" \
    --selftest --complete --evidence "$S/evidence-$ENGINE" --engine "$ENGINE"
  if [ "$(grep -c '^PASS coverage' "$S/check-board-$ENGINE.txt")" -lt 6 ]; then
    echo "FAIL board-$ENGINE printed fewer than six PASS coverage lines"
    echo "PHASE17 FAIL board-$ENGINE"
    exit 1
  fi
  need "board-$ENGINE" '^BOARD PASS '
done

step rows15 node "$P15/15-row-check.mjs"
need rows15 '^ROWS PASS '

# ---- Phase 16's steps, on the switch-on build ---------------------------------------------------------------

PROBE_DIST="$S/dist-central"
export PROBE_DIST

step copy-selftest node "$P16/16-copy-conform.mjs" --selftest
need copy-selftest '^CONFORM PASS '

step copy node "$P16/16-copy-conform.mjs"
need copy '^CONFORM PASS '

# Pin moved by plan 17-15: the joined device at the central version shows the status item (Up to date).
step behind node "$P16/16-behind-conform.mjs"
need behind '^CONFORM PASS '

# Pin moved by plan 17-15: at 723 the status item stands alone in the bar.
step tools node "$P16/16-tools-conform.mjs"
need tools '^CONFORM PASS '

step fake node "$P16/16-api-fake.mjs" --selftest
need fake '^FAKE PASS '

# The four database-version pins of 16-first-copy-walk.mjs were moved by plan 17-04 (11 to 12).
step first-copy node "$P16/16-first-copy-walk.mjs"
need first-copy '^WALK PASS '

step old-profile node "$P16/16-first-copy-walk.mjs" --old-profile
need old-profile '^WALK PASS '

step failed-upgrade node "$P16/16-first-copy-walk.mjs" --failed-upgrade
need failed-upgrade '^WALK PASS '

step two-tabs node "$P16/16-first-copy-walk.mjs" --two-tabs
need two-tabs '^WALK PASS '

step second-identity node "$P16/16-first-copy-walk.mjs" --second-identity
need second-identity '^WALK PASS '

# ---- Phase 16's rows -----------------------------------------------------------------------------------------

step rows-selftest node "$P16/16-row-check.mjs" --selftest
need rows-selftest '^SELFTEST PASS'

step rows node "$P16/16-row-check.mjs"
need rows '^ROWS PASS '

# The scripted inside check: no cookie read, no line comment (a paste cannot cut it), and the script line of
# check-api-inside's row is the file's text. check-api-inside is the first end-of-phase row.
inside_script() {
  INSIDE="$P16/16-inside-check.js"
  ROWS="$P16/16-device-checks.md"
  [ -f "$INSIDE" ] || { echo "FAIL no $INSIDE"; return 1; }
  if grep -q 'document.cookie' "$INSIDE"; then echo "FAIL 16-inside-check.js reads document.cookie"; return 1; fi
  if grep -q '//' "$INSIDE"; then echo "FAIL 16-inside-check.js holds a line comment"; return 1; fi
  [ "$(grep -c 'INSIDE PASS' "$INSIDE")" -ge 1 ] || { echo "FAIL no INSIDE PASS line in the script"; return 1; }
  [ "$(grep -c "'omit'" "$INSIDE")" -ge 1 ] || { echo "FAIL check 1 does not omit credentials"; return 1; }
  [ "$(grep -c 'passed' "$INSIDE")" -ge 1 ] || { echo "FAIL the line does not list the passing checks"; return 1; }
  [ "$(grep -c 'median' "$ROWS")" -eq 0 ] || { echo "FAIL a row says median"; return 1; }
  [ "$(grep -c 'straight away' "$ROWS")" -ge 3 ] || { echo "FAIL fewer than three rows accept Getting your copy straight away"; return 1; }
  node -e '
    const fs = require("fs");
    const script = fs.readFileSync(process.argv[1], "utf8").replace(/\n$/, "");
    const rows = fs.readFileSync(process.argv[2], "utf8");
    const lines = rows.split("\n");
    if (!lines.includes(script)) { console.log("FAIL no line of the rows file equals 16-inside-check.js"); process.exit(1); }
    const headings = [...rows.matchAll(/^## (\d+)\. (\S+)/gm)].map((m) => [Number(m[1]), m[2]]);
    const inside = headings.find(([, id]) => id === "check-api-inside");
    const later = headings.filter(([, id]) => /^check-first-copy-|^check-update-needed-|^check-worker-cpu$/.test(id));
    if (!inside || later.length < 6 || later.some(([n]) => n < inside[0])) { console.log("FAIL check-api-inside is not the first end-of-phase row"); process.exit(1); }
    const at = rows.indexOf("## " + inside[0] + ". check-api-inside");
    const section = rows.slice(at, rows.indexOf("\n## ", at + 5));
    if (!/open no Sprinkles/.test(section)) { console.log("FAIL check-api-inside does not ask that no Sprinkles be opened"); process.exit(1); }
    console.log("PASS the row holds the script line, check-api-inside is row " + inside[0] + ", before " + later.length + " device rows");
  ' "$INSIDE" "$ROWS" || return 1
}
step inside-script inside_script

# POLICY-03's sweep (research: the register, the two settled labels and the product brief agree). PRODUCT.md is
# read for its list of what is explicitly undecided only: line 147 of it names a "D16-adjacent" question about a
# council contract, which is not that list.
policy_sweep() {
  REGISTER=product-requirements/03-decision-register.md
  grep -q '^### D16 — Settled' "$REGISTER" || { echo "FAIL the register does not hold the heading 'D16 — Settled'"; return 1; }
  grep -q '^| D16 — Settled |' "$REGISTER" || { echo "FAIL the register's table does not hold the row 'D16 — Settled'"; return 1; }
  for FILE in .planning/PROJECT.md .claude/CLAUDE.md; do
    LABEL=$(grep -E '^- \*\*Persistence \(' "$FILE" || true)
    [ -n "$LABEL" ] || { echo "FAIL $FILE has no 'Persistence (' constraint label"; return 1; }
    printf '%s\n' "$LABEL" | grep -q 'settled, D16' || { echo "FAIL $FILE's Persistence label is not 'settled, D16'"; return 1; }
    if printf '%s\n' "$LABEL" | grep -qi 'provisional'; then echo "FAIL $FILE labels Persistence provisional"; return 1; fi
  done
  UNDECIDED=$(awk '/^\*\*Explicitly undecided/ { on = 1; next } on && /^- / { listed = 1; print; next } on && listed { exit }' PRODUCT.md)
  [ -n "$UNDECIDED" ] || { echo "FAIL PRODUCT.md has no 'Explicitly undecided' list"; return 1; }
  if printf '%s\n' "$UNDECIDED" | grep -q 'D16'; then echo "FAIL PRODUCT.md's undecided list still holds D16"; return 1; fi
  if grep -qiE 'open decision \(D16\)|storage and synchronization architecture \(D16\)' PRODUCT.md; then echo "FAIL PRODUCT.md still calls D16 an open decision"; return 1; fi
  grep -q 'Persistence is settled (D16)' PRODUCT.md || { echo "FAIL PRODUCT.md's Stack does not say persistence is settled (D16)"; return 1; }
  echo "PASS POLICY-03: the register holds D16 settled; both Persistence labels read 'settled, D16'; PRODUCT.md's list of what is explicitly undecided ($(printf '%s\n' "$UNDECIDED" | grep -c '') items) holds no D16"
}
step policy-03 policy_sweep

# ---- Phase 17's steps, on the switch-on build -----------------------------------------------------------------

# The 11 to 12 database upgrade, both modes (plan 17-04).
step upgrade node "$PHASE/17-upgrade-walk.mjs"
need upgrade '^WALK PASS '

step upgrade-failed node "$PHASE/17-upgrade-walk.mjs" --failed-upgrade
need upgrade-failed '^WALK PASS '

# Every mode of the two-device walk, WebKit then Chrome, one engine entry at a time (plan 17-14).
step sync node "$PHASE/17-sync-walk.mjs"
need sync '^WALK PASS '

step sync-clash node "$PHASE/17-sync-walk.mjs" --clash
need sync-clash '^WALK PASS '

step sync-late node "$PHASE/17-sync-walk.mjs" --late
need sync-late '^WALK PASS '

step sync-pens node "$PHASE/17-sync-walk.mjs" --pens
need sync-pens '^WALK PASS '

step sync-two-tabs node "$PHASE/17-sync-walk.mjs" --two-tabs
need sync-two-tabs '^WALK PASS '

step sync-signin node "$PHASE/17-sync-walk.mjs" --signin
need sync-signin '^WALK PASS '

step sync-offline node "$PHASE/17-sync-walk.mjs" --offline
need sync-offline '^WALK PASS '

step sync-couldnt-check node "$PHASE/17-sync-walk.mjs" --couldnt-check
need sync-couldnt-check '^WALK PASS '

step sync-set-aside node "$PHASE/17-sync-walk.mjs" --set-aside
need sync-set-aside '^WALK PASS '

step sync-import node "$PHASE/17-sync-walk.mjs" --import
need sync-import '^WALK PASS '

step sync-print node "$PHASE/17-sync-walk.mjs" --print
need sync-print '^WALK PASS '

step sync-narrow node "$PHASE/17-sync-walk.mjs" --narrow
need sync-narrow '^WALK PASS '

# The recount's own line is a reading, not a failure: RECOUNT OVER 25 names the dirty-marker todo (K77).
step sync-recount node "$PHASE/17-sync-walk.mjs" --recount
need sync-recount '^WALK PASS '
if grep -q '^RECOUNT OVER 25' "$S/check-sync-recount.txt"; then
  echo "NOTE sync-recount printed RECOUNT OVER 25: plan 17-16 writes todo-sync-dirty-marker (K77)"
fi

# The side-by-side check against sketch 021's boards (plan 17-15).
step conform17 node "$PHASE/17-sync-conform.mjs" --selftest
need conform17 '^CONFORM PASS '

step rows17 node "$P16/16-row-check.mjs" "$PHASE/17-device-checks.md"
need rows17 '^ROWS PASS '

# D-18: the policy page's words are not changed in this phase.
privacy_gate() {
  if ! git diff --quiet 974f6b69 HEAD -- app/src/ui/PrivacyPage.jsx; then
    echo "FAIL app/src/ui/PrivacyPage.jsx changed since 974f6b69 (D-18)"
    return 1
  fi
  if [ -n "$(git status --short -- app/src/ui/PrivacyPage.jsx)" ]; then
    echo "FAIL app/src/ui/PrivacyPage.jsx has an uncommitted change (D-18)"
    return 1
  fi
  echo "PASS app/src/ui/PrivacyPage.jsx is unchanged since 974f6b69 (D-18)"
}
step privacy-gate privacy_gate

# The Worker's copies of the clash rule and the canonical form are the device's files, byte for byte.
parity_gate() {
  for FILE in merge.js canonical.js; do
    if ! cmp -s "app/src/domain/$FILE" "app/worker/$FILE"; then
      echo "FAIL app/src/domain/$FILE and app/worker/$FILE differ"
      return 1
    fi
  done
  echo "PASS merge.js and canonical.js are the same file in app/src/domain and app/worker"
}
step parity parity_gate

echo "NOTE device-unverified: the rows in 17-device-checks.md are Mark's; every walk ran in Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad, never Access, never sprinkl.es; the pens walk of Phase 15 is WebKit only"
echo "PHASE17 PASS"
