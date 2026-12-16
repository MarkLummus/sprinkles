Cross-match already-verified review findings to measure how much each reviewer found that no other reviewer found. This is a reading and matching job; do not re-verify findings against the code, and change nothing in the repo.

**Inputs.** The verdict tables in {VERDICT_DIR}, one per reviewer of the same plans (Phase {PHASE} of the Sprinkles repo): {VERDICT_FILES}. Each has a table with one row per concern the reviewer rated HIGH or MEDIUM: an id, the plan, the claim, a verdict (confirmed / partial / refuted), evidence, and the checker's own severity (HIGH / MEDIUM / LOW) for confirmed and partial rows. Ignore any other file in that folder.

**Method.**
1. Take every row whose verdict is confirmed. Leave out partial and refuted rows.
2. Group rows from different reviewers that describe the same underlying problem into one cluster. Same problem means the same defect in the same plan or mechanism, even if worded differently or cited at different lines. Two different defects in the same plan are two clusters. When unsure, keep them separate and note it.
3. Give each cluster one severity, judged once by you from its rows' claims and evidence with this rubric, so that one cluster has one rating whichever checker scored its rows:
   - **HIGH**: executed as written, the plan loses or corrupts a maker's data, breaks a locked decision in CONTEXT.md, leaves a phase requirement unmet, or contains a step that cannot be carried out, and no test, verify step or device row in the plans would catch it before it ships.
   - **MEDIUM**: a real defect that a plan's own test, verify step or device row would catch, or one that costs rework without touching data, a locked decision or a requirement.
   - **LOW**: wording, a stale pointer, an estimate, or a risk the plans already name and accept.
   Where your rating differs from the highest checker severity among the cluster's rows, mark the cluster line with `(was H)`, `(was M)` or `(was L)` after the severity and list those clusters in your return.
4. A cluster is unique to a reviewer when no other reviewer has a confirmed row in it.
{SET_NOTE}

**Write** the full cluster list with a Bash heredoc to {CLUSTER_FILE} (the only file you may write): one line per cluster in the form `- K01 | short name | plan ids | severity | LANE:rowid(S), LANE:rowid(S)` where S is H, M or L, then the count table.

**Return to me, in under 450 words:**
- The total number of clusters, and how many are HIGH, MEDIUM, LOW.
- A table with one row per reviewer: confirmed rows, clusters it is in, unique clusters split as HIGH / MEDIUM / LOW.
- For each reviewer, the names of its unique HIGH and unique MEDIUM clusters (short names, one line per reviewer).
- How many clusters you were unsure about, which of those would change a HIGH or MEDIUM count, and whether any verdict table was hard to match.
