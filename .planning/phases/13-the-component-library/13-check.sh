#!/bin/sh
# Phase 13's checks in one command, ending "PHASE13 PASS".
#
#   sh .planning/phases/13-the-component-library/13-check.sh
#
# Steps, in order:
#   suite      the whole app suite (`npx vitest run` from app/, which `npm --prefix app test` runs; the npm
#              form has hung inside linked worktrees), the ring test in app/tests/components-ring.test.js included
#   frozen     the tabindex scan's frozen list of 50 existing .jsx files equals the tree at the phase start,
#              d640fb72 (13-04's provenance command; the suite reads no git history, so this step holds the list)
#   build      one scratch production build under ${TMPDIR}/sprinkles-13
#   board      13-board-check.mjs over the three board specs with --selftest --complete --evidence: every
#              target cell of sketch 018's boards side by side with /components in Playwright WebKit, the
#              checks shown able to fail, every cell accounted for, evidence pairs written for Bishop
#   routes     13-route-shots.mjs compare: the eleven states of the existing destinations equal to
#              13-baseline.json (COMP-04, second proof)
#   unchanged  13-unchanged-check.mjs: no existing file changed outside what D-19 allows (COMP-04, first proof)
#   walk       13-tab-walk.mjs: the iPad rows' steps walked in WebKit with a coarse pointer (D-03)
#
# It never writes app/dist (Mark deploys that by hand) and starts no dev server: the build goes to a scratch
# folder, and the scripts serve it on an ephemeral 127.0.0.1 port. Every result is Playwright WebKit or jsdom
# and device-unverified. PHASE13 PASS is the automated gate only: the phase is accepted when Mark passes his
# two iPad rows (13-ipad-rows.md), which the line before it says are still pending.
set -eu

cd "$(git rev-parse --show-toplevel)"

PHASE=.planning/phases/13-the-component-library
T="${TMPDIR:-/tmp}"
S="${T%/}/sprinkles-13"
mkdir -p "$S"

# Runs a command, shows its output, and stops the script when it exits non-zero or prints a line
# starting FAIL. The output is kept in $S/check-<name>.txt.
step() {
  NAME="$1"
  shift
  echo "== $NAME"
  if ! "$@" > "$S/check-$NAME.txt" 2>&1; then
    cat "$S/check-$NAME.txt"
    echo "FAIL $NAME exited non-zero"
    exit 1
  fi
  cat "$S/check-$NAME.txt"
  if grep -q '^FAIL' "$S/check-$NAME.txt"; then
    echo "FAIL $NAME printed a FAIL line"
    exit 1
  fi
}

# Stops the script unless the step's output holds a line matching the pattern.
need() {
  if ! grep -Eq "$2" "$S/check-$1.txt"; then
    echo "FAIL $1 printed no line matching $2"
    exit 1
  fi
}

step suite sh -c 'cd app && npx vitest run'
if ! grep -Eq 'Tests +[0-9]+ passed' "$S/check-suite.txt" || grep -Eq '[0-9]+ failed' "$S/check-suite.txt"; then
  echo "FAIL suite did not end with every test passing"
  exit 1
fi

# The frozen list's provenance, 13-04's command: d640fb72's tree listed with git ls-tree, compared
# with the test's literal list, entry for entry.
frozen() {
  git ls-tree -r --name-only d640fb72 -- app/src > "$S/tree-start.txt"
  grep '\.jsx$' "$S/tree-start.txt" | grep -v '\.test\.' | sed 's#^app/src/##' | sort > "$S/frozen-start.txt"
  node -e 'const fs = require("fs"); const src = fs.readFileSync("app/src/ui/tabindex-scan.test.js", "utf8"); const m = src.match(/FROZEN_EXISTING_JSX\s*=\s*\[([\s\S]*?)\]/); if (!m) { console.log("FAIL frozen list not found"); process.exit(1); } const list = [...m[1].matchAll(/[\x27"]([^\x27"]+)[\x27"]/g)].map((x) => x[1]).sort(); const start = fs.readFileSync(process.argv[1], "utf8").split("\n").filter(Boolean).sort(); const same = list.length === 50 && list.length === start.length && list.every((v, i) => v === start[i]); console.log(same ? "PASS frozen " + list.length + " entries match d640fb72" : "FAIL frozen list differs from d640fb72"); process.exit(same ? 0 : 1)' "$S/frozen-start.txt"
}
step frozen frozen
need frozen '^PASS frozen 50 entries match d640fb72$'

step build npm --prefix app run build -- --outDir "$S/dist-check" --emptyOutDir
export PROBE_DIST="$S/dist-check"

step board node "$PHASE/13-board-check.mjs" \
  "$PHASE/13-board-actions.mjs" "$PHASE/13-board-pieces.mjs" "$PHASE/13-board-sheet.mjs" \
  --selftest --complete --evidence "$S/evidence"
if [ "$(grep -c '^PASS coverage' "$S/check-board.txt")" -lt 3 ]; then
  echo "FAIL board printed fewer than three PASS coverage lines"
  exit 1
fi
need board '^BOARD PASS '

step routes node "$PHASE/13-route-shots.mjs" compare "$PHASE/13-baseline.json" --shots "$S/shots-end"
need routes '^ROUTES PASS 11$'

step unchanged node "$PHASE/13-unchanged-check.mjs"
need unchanged '^UNCHANGED PASS '

step walk node "$PHASE/13-tab-walk.mjs"
need walk '^WALK PASS '

echo "NOTE device-unverified: Mark's iPad rows check-p13-components-tab-walk and check-p13-components-taps are pending; the phase is accepted only when he passes both"
echo "PHASE13 PASS"
