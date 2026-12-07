#!/bin/sh
# Phase 15's checks in one command, ending "PHASE15 PASS".
#
#   sh .planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh
#
# Steps, in order:
#   suite      the whole app suite (`npx vitest run` from app/, which `npm --prefix app test` runs; the npm
#              form has hung inside linked worktrees, as 13-check.sh records)
#   build      one scratch production build under ${TMPDIR}/sprinkles-15/dist-check, never app/dist
#   walk       15-offline-walk.mjs: every route opened online and then with the server really stopped, in
#              Playwright WebKit and desktop Chrome (OFFL-01, success criterion 4)
#   update     15-offline-walk.mjs --update: build A installed, build B offered, Update pressed, a second tab
#              kept, closing every tab starting B (OFFL-02), in WebKit and Chrome
#   pens       15-offline-walk.mjs --pens: six pens kept across Update in a real reload, a refused drafts
#              write, a genuine rebuild (OFFL-02, success criterion 2), WebKit only
#   offer      15-offer-conform.mjs --selftest: the bar with Update against sketch 020's board, WebKit and Chrome
#   policy     15-policy-conform.mjs --selftest: the policy page's storage line, the advice and Home's foot
#              line against sketch 020's boards, WebKit and Chrome
#   board      13-board-check.mjs over the four board specs (13-board-actions, 13-board-pieces,
#              13-board-sheet, 15-board-library) with --selftest --complete --evidence, at least four PASS
#              coverage lines (plan 15-03 changed ReadingLayout.css, whose specimens are on the pieces board)
#   rows       15-row-check.mjs: every row in 15-device-checks.md passes the row check
#
# It never writes app/dist (Claude and Mark deploy that on purpose) and starts no dev server: the build goes
# to a scratch folder, and the scripts serve it on an ephemeral 127.0.0.1 port, with `wrangler dev` and no
# Cloudflare credential. Nothing here needs the spike's files, so it still runs after plan 15-11 removes
# them. Every result is Playwright WebKit or desktop Chrome (or jsdom) and device-unverified. PHASE15 PASS is
# the automated gate only: the device rows in 15-device-checks.md are Mark's, and the line before it says
# they are still pending.
#
# The last line is PHASE15 PASS (exit 0) or PHASE15 FAIL <step> (exit 1).
set -u

cd "$(git rev-parse --show-toplevel)" || { echo "PHASE15 FAIL root"; exit 1; }

PHASE=.planning/phases/15-sprinkles-opens-with-no-connection
P13=.planning/phases/13-the-component-library
T="${TMPDIR:-/tmp}"
S="${T%/}/sprinkles-15"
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
    echo "PHASE15 FAIL $NAME"
    exit 1
  fi
  cat "$S/check-$NAME.txt"
  if grep -q '^FAIL' "$S/check-$NAME.txt"; then
    echo "FAIL $NAME printed a FAIL line"
    echo "PHASE15 FAIL $NAME"
    exit 1
  fi
}

# Stops the script unless the step's output holds a line matching the pattern.
need() {
  if ! grep -Eq "$2" "$S/check-$1.txt"; then
    echo "FAIL $1 printed no line matching $2"
    echo "PHASE15 FAIL $1"
    exit 1
  fi
}

step suite sh -c 'cd app && npx vitest run'
if ! grep -Eq 'Tests +[0-9]+ passed' "$S/check-suite.txt" || grep -Eq '[0-9]+ failed' "$S/check-suite.txt"; then
  echo "FAIL suite did not end with every test passing"
  echo "PHASE15 FAIL suite"
  exit 1
fi

step build npm --prefix app run build -- --outDir "$S/dist-check" --emptyOutDir
PROBE_DIST="$S/dist-check"
WRANGLER="$(pwd)/app/node_modules/.bin/wrangler"
export PROBE_DIST WRANGLER

step walk node "$PHASE/15-offline-walk.mjs"
need walk '^WALK PASS '

step update node "$PHASE/15-offline-walk.mjs" --update
need update '^WALK PASS '

step pens node "$PHASE/15-offline-walk.mjs" --pens
need pens '^WALK PASS '
if [ "$(grep -Ec '^PASS pen .* keeps typing across Update$' "$S/check-pens.txt")" -ne 6 ]; then
  echo "FAIL pens printed other than six 'keeps typing across Update' lines"
  echo "PHASE15 FAIL pens"
  exit 1
fi

step offer node "$PHASE/15-offer-conform.mjs" --selftest
need offer '^CONFORM PASS '

step policy node "$PHASE/15-policy-conform.mjs" --selftest
need policy '^CONFORM PASS '

step board node "$P13/13-board-check.mjs" \
  "$P13/13-board-actions.mjs" "$P13/13-board-pieces.mjs" "$P13/13-board-sheet.mjs" "$PHASE/15-board-library.mjs" \
  --selftest --complete --evidence "$S/evidence"
if [ "$(grep -c '^PASS coverage' "$S/check-board.txt")" -lt 4 ]; then
  echo "FAIL board printed fewer than four PASS coverage lines"
  echo "PHASE15 FAIL board"
  exit 1
fi
need board '^BOARD PASS '

step rows node "$PHASE/15-row-check.mjs"
need rows '^ROWS PASS '

echo "NOTE device-unverified: the end-of-phase rows in 15-device-checks.md are Mark's; the pens walk is WebKit only; the offline walk, the update walk and both conformance scripts ran in WebKit and Chrome"
echo "PHASE15 PASS"
