#!/bin/bash
# Runs Claude Fable as one more reviewer lane for /gsd-review, as a separate headless agent.
# /gsd-review skips the Claude lane when it runs inside Claude Code, so the orchestrator
# calls this script beside the configured lanes. See README.md in this folder.
#
# usage: fable-lane.sh <prompt-file> <output-file> [commit]
#   prompt-file  absolute path of the review prompt every lane receives (gsd-review-prompt.md)
#   output-file  absolute path for the review; stderr goes to <output-file>.err
#   commit       what the reviewer reads; default HEAD. Give the commit from before
#                REVIEWS.md was written when this lane runs after the other lanes.
#
# The reviewer gets the prompt file on standard input and nothing else: no wrapper text,
# no CLAUDE.md, no memory, no user settings (they carry an output style), no skills or
# connectors. It works in a throwaway checkout, so other reviewers' untracked output is
# not there to read. Tools: Read, Grep, Glob, Bash.
set -eu
PROMPT=$1
OUT=$2
REV=${3:-HEAD}
REPO=$(git rev-parse --show-toplevel)
TMP=$(mktemp -d "${TMPDIR:-/tmp}/fable-lane-XXXXXX")
WT="$TMP/checkout"
git -C "$REPO" worktree add --detach "$WT" "$REV" >/dev/null 2>&1
trap 'git -C "$REPO" worktree remove --force "$WT" >/dev/null 2>&1; rmdir "$TMP" 2>/dev/null || true' EXIT
if [ -d "$REPO/app/node_modules" ]; then ln -s "$REPO/app/node_modules" "$WT/app/node_modules"; fi
cd "$WT"
CLAUDE_CODE_DISABLE_CLAUDE_MDS=1 CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 \
  claude --model "${FABLE_MODEL:-fable}" --effort "${FABLE_EFFORT:-high}" \
    --setting-sources project --strict-mcp-config --disable-slash-commands \
    --tools "Read,Grep,Glob,Bash" --allowedTools "Read,Grep,Glob,Bash" \
    --no-session-persistence -p - < "$PROMPT" > "$OUT" 2> "$OUT.err"
