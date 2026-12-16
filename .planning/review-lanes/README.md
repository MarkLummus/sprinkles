# Review lanes

How plan reviews are run on Sprinkles, which models review, and the evidence behind the choice.
Mark's rule (2026-12-13): "The goal is a thorough and complete review, not multiple parrots." A lane
earns its place by what it finds that the other lanes miss, not by how many findings it confirms.

## Current lanes (chosen by Mark, 2026-12-15)

| Lane | Model | How it runs |
|---|---|---|
| `opencode-astra` | `openrouter/openai/gpt-6.3-astra` | `/gsd-review`, from `review.default_reviewers` in `.planning/config.json` |
| `opencode-deepseek` | `openrouter/deepseek/deepseek-v4.1-flash-1214` | the same |
| `claude-fable` | Claude Fable, latest (`claude --model fable`) | `.planning/review-lanes/fable-lane.sh`, run by the orchestrator beside the other two |

Mark chose these three on 2026-12-15, after all eight lanes were run on Phase 17 and DeepSeek was replayed on
Phase 16 (results below). Astra 6.3 + Fable + Carbon was the smallest set that covered every HIGH on both
phases, and Mark ruled Carbon out as too slow (about half an hour a run). DeepSeek replaces Qwen4 Max, which
was chosen on 2026-12-13 and added nothing unique on Phase 17. Known gap: on Phase 17 these three covered 9
of the 10 HIGH findings; the one they missed (K52, the under-724 board mismatch) was found by Carbon, Neon
and Ergo.

Mark asked for the latest Astra and the latest Fable. The Fable script follows the `fable` alias. The Astra
and DeepSeek lanes are pinned ids, because the `~openai/...-latest` alias failed silently in October 2026:
before a big review, list OpenRouter's newest models and move a pin if there is a newer one. A new pin may
need `opencode models --refresh` before OpenCode lists it.

The other instances stay defined in `review.reviewer_instances` and are not defaults: `opencode-qwen`,
`opencode-carbon` (add it when a complete sweep is worth half an hour), `opencode-neon`, `opencode-ergo`,
`opencode-glm`.

## Running a review

The `plan-review` project skill (`.claude/skills/plan-review/`) runs these steps and holds Bishop's two
briefs as fixed text: `/plan-review N` for a review, `/plan-review N --trial <instance>` to try new lanes.
The steps are kept here as the reference.

1. Run `/gsd-review --phase N` with no reviewer flag. `--all` leaves configured instances out.
2. Check the OpenRouter balance first (`curl https://openrouter.ai/api/v1/credits` with the key from the
   shell environment). The six-lane Phase 16 run cost about $21.60, and Astra 6.3 alone about $4.50.
3. While the OpenCode lanes run, run the Fable lane on the same prompt file:
   `.planning/review-lanes/fable-lane.sh "$RUN_DIR/gsd-review-prompt.md" "$RUN_DIR/gsd-review-claude-fable.md"`
   It takes about 15 minutes, so start it in the background. Add a third argument, a commit, only when
   Fable runs after `REVIEWS.md` has been committed: give the commit from before it.
4. Fold Fable's file into `REVIEWS.md` as `## Claude Review (claude-fable)`, with `claude-fable` in the
   `reviewers`, `models` and `model_sources` frontmatter.
5. Have Bishop score each lane (next section) before the consensus is written, and write the consensus
   from Bishop's verdicts, with Bishop's severities. Reviewers rate most findings one step too high.

### Every lane gets the same prompt

No lane gets any instruction the others do not. On 2026-12-13 a Fable run was given a wrapper with a line
asking it not to inflate severity. It rated nothing HIGH, missed a finding the clean run caught, and took
longer. `fable-lane.sh` exists so that cannot happen again: the prompt file goes in on standard input with
nothing added, and `CLAUDE.md`, memory, user settings (which carry an output style), skills and connectors
are all off. The reviewer works in a throwaway checkout, so other reviewers' output is not there to read.

## Scoring a lane (Bishop)

One Bishop per lane, in parallel, read-only. Each one:

- takes every concern the review rates HIGH or MEDIUM and opens the plan text and the cited code;
- marks it confirmed (fact and consequence hold), partial (fact right, consequence overstated or already
  handled, or citation wrong while the point stands) or refuted;
- gives confirmed and partial rows its own severity, counts LOW concerns without checking them, and lists
  wrong citations;
- writes a table to a scratch file and returns counts plus its confirmed HIGH findings.

Give Bishop the review as claims to test, never the conclusion you expect.

### Severity rubric (since 2026-12-16)

Mark asked for a rubric after the Phase 15 replay, where separate Bishops rated the same defect HIGH in three
verdict tables and MEDIUM in four. It is in both briefs. The lanes' prompt is unchanged and carries no rubric.

- **HIGH**: executed as written, the plan loses or corrupts a maker's data, breaks a locked decision in
  CONTEXT.md, leaves a phase requirement unmet, or contains a step that cannot be carried out, and no test,
  verify step or device row in the plans would catch it before it ships.
- **MEDIUM**: a real defect that a plan's own test, verify step or device row would catch, or one that costs
  rework without touching data, a locked decision or a requirement.
- **LOW**: wording, a stale pointer, an estimate, or a risk the plans already name and accept.

The cross-match Bishop rates each finding once with the same rubric and marks where that differs from the
highest row rating. Every result below dated before 2026-12-16, and the Kimi and MiniMax replays on Phases 16
and 17 scored that night, were rated without the rubric; their HIGH and MEDIUM counts are not comparable with
later ones.

## Measuring uniqueness (trialling a new lane)

Run the candidate beside the current lanes on a real phase, score every lane, then have one Bishop
cross-match the verdict tables: confirmed rows only, rows describing the same defect grouped into one
finding, each finding rated once by that Bishop with the severity rubric above (before 2026-12-16: the
highest severity any of its rows carries). A finding is unique to a lane
when no other lane confirmed it. Then work out which sets of lanes cover the confirmed HIGH and MEDIUM
findings. Keep the smallest set that covers them; a lane that adds nothing above LOW is a parrot.

Limits to state with any result: it is one phase and one run per lane; some matches are judgment calls;
LOW findings are not checked, so LOW counts are not comparable between lanes.

## Results: Phase 16, 2026-12-13

Seventeen plans, one prompt of 397,784 bytes, every lane at high effort. Bishop scored 76 distinct confirmed
findings across the seven lanes below (11 HIGH, 31 MEDIUM, 34 LOW). The findings themselves are in
`.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-REVIEWS.md`; the cluster list is
`2026-12-13-phase-16-clusters.md` in this folder.

| Lane | Time | Confirmed findings | Unique HIGH | Unique MEDIUM | Unique LOW | Refuted | Wrong citations |
|---|---|---|---|---|---|---|---|
| Astra 6.3 (`gpt-6.3-astra`) | 5 min | 53 | 1 | 8 | 13 | 1 | 0 |
| Fable (`claude-fable-5-2`) | 14 min | 27 | 1 | 1 | 6 | 1 | 0 |
| Carbon (`gemini-4-carbon`) | 29 min | 16 | 0 | 1 | 0 | 3 | 4 |
| Qwen4 Max | 8 min | 7 | 0 | 1 | 2 | 0 | 3 |
| Ergo 1.0 | 12 min | 11 | 0 | 0 | 2 | 2 | 3 |
| Neon (`gemini-4-neon`) | 10 min | 20 | 0 | 0 | 1 | 2 | 5 |
| GLM 5.4 | 2 min | 6 | 0 | 0 | 1 | 2 | 8 |
| Old Astra (`gpt-6-astra`), against the same six | 6 min | 30 | 0 | 1 | 9 | 2 | 1 |

Only Fable's LOW findings were checked, so its unique LOW figure is not comparable with the others.

| Lanes | HIGH covered | MEDIUM covered | LOW covered |
|---|---|---|---|
| Astra 6.3 | 9 of 11 | 24 of 31 | 20 of 34 |
| Astra 6.3 + Fable | 11 of 11 | 26 of 31 | 27 of 34 |
| Astra 6.3 + Fable + Qwen4 Max | 11 of 11 | 29 of 31 | 30 of 34 |
| Astra 6.3 + Fable + Qwen4 Max + Carbon | 11 of 11 | 31 of 31 | 30 of 34 |

What each lane was good at, in Bishop's words:

- **Astra 6.3:** where a plan contradicts an existing test, another plan or the installed tool's real
  behaviour, with exact citations. Rates most of it HIGH when it fails loudly on first run.
- **Fable:** follows a plan's words into tools and tests the plan never names; exact citations. Stops at
  function boundaries (it did not read the `validateStoreFile` body or the nav code in `Shell.jsx`) and
  under-rates what it finds.
- **Qwen4 Max:** traces a step through the real runtime order (service worker lifecycle, refusal order,
  deploy gates). Nothing refuted; few findings.
- **Carbon:** collisions with existing tests and guards, accurately cited. Slow, and pads with hypothetical
  mistakes.
- **Neon:** the same ground as Carbon and Astra in a third of Carbon's time; nothing of its own above LOW.
- **Ergo:** accurate, redundant on this phase.
- **GLM 5.4:** gaps at the edges of the system; unreliable on ordered logic inside one plan, and its
  headline HIGH was wrong.

Nine of the 76 matches were judgment calls; they are listed in the cluster file. Astra 6.3's one unique HIGH
shares a mechanism with a finding every lane had and was kept apart because the fix differs.

## Results: DeepSeek V4.1 Flash 1214 replayed on Phase 16, 2026-12-15

Mark asked whether a new model could be measured on a phase that is already complete. It can. The round-one
prompt was not kept, so it was rebuilt from the commit before the first `16-REVIEWS.md` (`2558297c`). The
builder was first proven on round two, whose prompt was kept: it reproduces that file byte for byte. The
rebuilt round-one prompt is 397,784 bytes, the size recorded above. DeepSeek
(`openrouter/deepseek/deepseek-v4.1-flash-1214`, instance `opencode-deepseek`, high effort) ran in a
throwaway checkout at that commit, so it could read neither the other reviews nor the code built since.
Bishop scored it with `briefs/score-lane.md` against the same commit, then matched its confirmed rows into the
2026-12-13 cluster list (Set A). The list with DeepSeek added is `2026-12-15-phase-16-clusters-deepseek.md`.

DeepSeek: 4 minutes, about $0.04. 29 HIGH or MEDIUM concerns scored: 15 confirmed, 12 partial, 2 refuted,
no wrong citations (it gives three), five uncited statements of fact wrong. It rated eight concerns HIGH;
Bishop rated none of them HIGH. Twelve confirmed rows fell into existing clusters and three made new ones,
so there are 79 clusters (11 HIGH, 32 MEDIUM, 36 LOW).

| Lane | Confirmed findings | Unique HIGH | Unique MEDIUM | Unique LOW |
|---|---|---|---|---|
| Astra 6.3 | 53 | 1 | 7 | 12 |
| Fable | 28 | 0 | 1 | 6 |
| Neon | 20 | 0 | 0 | 1 |
| Carbon | 16 | 0 | 1 | 0 |
| DeepSeek V4.1 Flash 1214 | 15 | 0 | 1 | 2 |
| Ergo | 12 | 0 | 0 | 2 |
| Qwen4 Max | 7 | 0 | 1 | 2 |
| GLM 5.4 | 6 | 0 | 0 | 1 |

DeepSeek's unique MEDIUM is K82 (the Privacy page still says Export and Import are "in the bar"). It also
found K79, the lapsed sign-in dead end, which had been Fable's only unique HIGH (Bishop rated DeepSeek's row
MEDIUM), and two findings that had been unique to Astra 6.3 (K61, K62).

| Lanes | HIGH covered | MEDIUM covered | LOW covered |
|---|---|---|---|
| Astra 6.3 | 9 of 11 | 24 of 32 | 20 of 36 |
| Astra 6.3 + Fable | 11 of 11 | 26 of 32 | 27 of 36 |
| Astra 6.3 + DeepSeek | 10 of 11 | 26 of 32 | 22 of 36 |
| Astra 6.3 + Fable + Qwen4 Max | 11 of 11 | 29 of 32 | 30 of 36 |
| Astra 6.3 + Fable + DeepSeek | 11 of 11 | 28 of 32 | 29 of 36 |
| Astra 6.3 + Fable + Qwen4 Max + DeepSeek | 11 of 11 | 30 of 32 | 32 of 36 |
| Astra 6.3 + Fable + Qwen4 Max + Carbon | 11 of 11 | 31 of 32 | 30 of 36 |
| Astra 6.3 + Fable + Qwen4 Max + Carbon + DeepSeek | 11 of 11 | 32 of 32 | 32 of 36 |

Bishop on DeepSeek: it finds places where a plan leans on existing code that does less than the plan assumes,
and interaction gaps between a new control and the shell. It rates by worst case without checking Mark's
decisions or the approved board, so its severities run high and two of its remedies contradict what is approved.

Limits: one phase, one run. Five of the DeepSeek matches were judgment calls (three would move a MEDIUM count,
none a HIGH count). LOW concerns were not checked. The seven older lanes were not re-scored: their rows come
from the 2026-12-13 list. Nothing was checked on a device. The default lanes are unchanged.

## Results: Phase 17, all eight lanes, 2026-12-15

Mark asked for the full test on a second phase with DeepSeek added, to judge the lanes on two phases. Sixteen
plans, one prompt of 373,101 bytes, every lane at high effort, repo at `fd079163`. The OpenCode lanes cost
$18.85 together. Bishop scored every HIGH and MEDIUM concern in all eight reviews: 160 confirmed rows in 89
distinct findings (10 HIGH, 43 MEDIUM, 36 LOW). The findings are in
`.planning/phases/17-changes-travel-between-the-devices/17-REVIEWS.md`; the cluster list is
`2026-12-15-phase-17-clusters.md` in this folder.

| Lane | Time | Confirmed rows | Findings it is in | Unique HIGH | Unique MEDIUM | Unique LOW | Refuted | Wrong citations |
|---|---|---|---|---|---|---|---|---|
| Astra 6.3 (`gpt-6.3-astra`) | 6 min | 45 | 47 | 1 | 5 | 10 | 1 | 0 |
| Carbon (`gemini-4-carbon`) | 32 min | 30 | 32 | 0 | 4 | 3 | 2 | 2 |
| Neon (`gemini-4-neon`) | 11 min | 25 | 28 | 0 | 1 | 2 | 4 | 3 |
| Fable (`claude-fable-5-2`) | 10 min | 19 | 20 | 0 | 1 | 2 | 0 | 0 |
| Ergo 1.0 | 9 min | 18 | 19 | 0 | 3 | 4 | 2 | 6 |
| DeepSeek V4.1 Flash 1214 | 6 min | 15 | 17 | 0 | 0 | 4 | 3 | 3 |
| Qwen4 Max | 18 min | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| GLM 5.4 | 2 min | 4 | 4 | 0 | 0 | 1 | 0 | 3 |

| Lanes | HIGH covered | MEDIUM covered | LOW covered |
|---|---|---|---|
| Astra 6.3 | 8 of 10 | 25 of 43 | 14 of 36 |
| Astra 6.3 + Fable | 9 of 10 | 28 of 43 | 18 of 36 |
| Astra 6.3 + Fable + Qwen4 Max (the default lanes) | 9 of 10 | 28 of 43 | 20 of 36 |
| Astra 6.3 + Fable + DeepSeek | 9 of 10 | 29 of 43 | 24 of 36 |
| Astra 6.3 + Carbon | 10 of 10 | 35 of 43 | 19 of 36 |
| Astra 6.3 + Carbon + Fable | 10 of 10 | 38 of 43 | 22 of 36 |
| Astra 6.3 + Carbon + Ergo | 10 of 10 | 40 of 43 | 24 of 36 |
| Astra 6.3 + Carbon + Ergo + Fable | 10 of 10 | 42 of 43 | 27 of 36 |
| Astra 6.3 + Carbon + Ergo + Fable + Neon | 10 of 10 | 43 of 43 | 29 of 36 |

The coverage rows were computed by script from the cluster list, over every set of one to five lanes; the
rows shown are the best set of each size and the sets that include today's defaults.

What differs from Phase 16:

- The default lanes missed a HIGH here: K52 (under 724 the plan puts the status item in a different place
  from the approved board), found by Carbon, Neon and Ergo. On Phase 16 the defaults covered every HIGH.
- Carbon was the second strongest lane (6 of 10 HIGH, 4 unique MEDIUM); on Phase 16 it had one unique MEDIUM.
- Qwen4 Max, in the defaults for what it added on Phase 16, added nothing unique here: 4 confirmed rows, all
  found by others.
- Fable's four HIGH findings were all confirmed and none refuted, but every one was also found by another lane.
- Ergo had three unique MEDIUM here and none on Phase 16.
- DeepSeek confirmed two HIGH (both also found by others) and had no unique HIGH or MEDIUM; on Phase 16 it had
  one unique MEDIUM.
- Astra 6.3 was the strongest single lane on both phases, with the only unique HIGH on each.

Limits: two phases, one run per lane on each. Thirteen matches were judgment calls; none changes a HIGH count,
five would change a unique MEDIUM count (four of them could take Astra 6.3's unique MEDIUM from five to one).
LOW concerns were counted and not checked. Nothing was run on a device or in a browser, since no Phase 17
screen exists; one finding (K01) was reproduced by a probe. The default lanes are unchanged.

## Results: Phase 15 replay, ten lanes, 2026-12-15

Mark asked for the full test on a third phase, and added Kimi K3.1 Pro and MiniMax M4 as new lanes after a
look at recent releases on OpenRouter. Phase 15 is closed, so this is a replay: the round-one prompt was
rebuilt from commit `3c2467fc` (the commit before the first review, `ab9250d4`) and every lane ran in a
checkout at that commit. Twelve plans, one prompt of 415,360 bytes, every lane at high effort. The nine
OpenCode lanes cost $32.09 together. Bishop scored every HIGH and MEDIUM concern in all ten reviews: 129
confirmed rows in 69 distinct findings (7 HIGH, 35 MEDIUM, 27 LOW). The cluster list is
`2026-12-15-phase-15-clusters.md` in this folder. The phase's `15-REVIEWS.md` from 2026-12-06 is unchanged.

| Lane | Time | Confirmed rows | Findings it is in | Unique HIGH | Unique MEDIUM | Unique LOW | Refuted | Wrong citations |
|---|---|---|---|---|---|---|---|---|
| Astra 6.3 (`gpt-6.3-astra`) | 6 min | 30 | 31 | 1 | 7 | 6 | 1 | 0 |
| Kimi K3.1 Pro (`kimi-k3.1-pro`) | 8 min | 23 | 23 | 0 | 2 | 6 | 2 | 0 |
| Ergo 1.0 | 25 min | 19 | 20 | 0 | 1 | 3 | 1 | 0 |
| Neon (`gemini-4-neon`) | 10 min | 14 | 14 | 0 | 0 | 1 | 5 | 0 |
| Carbon (`gemini-4-carbon`) | 28 min | 13 | 15 | 0 | 1 | 0 | 0 | 12 |
| Fable (`claude-fable-5-2`) | 12 min | 13 | 13 | 0 | 3 | 4 | 0 | 1 |
| Qwen4 Max | 11 min | 6 | 6 | 0 | 0 | 1 | 1 | 1 |
| GLM 5.4 | 3 min | 4 | 4 | 0 | 0 | 0 | 1 | 0 |
| MiniMax M4 (`minimax-m4`) | 10 min | 4 | 4 | 0 | 0 | 0 | 6 | 8 |
| DeepSeek V4.1 Flash 1214 | 2 min | 3 | 3 | 0 | 0 | 1 | 2 | 1 |

Carbon's twelve wrong citations are plan line numbers off by 3 to 19 lines with the quoted text right; no
repo citation of Carbon's was wrong. Six of MiniMax's eight say something the plan or code does not.

| Lanes | HIGH covered | MEDIUM covered | LOW covered |
|---|---|---|---|
| Astra 6.3 | 5 of 7 | 19 of 35 | 7 of 27 |
| Astra 6.3 + DeepSeek | 6 of 7 | 19 of 35 | 8 of 27 |
| Astra 6.3 + Fable | 5 of 7 | 25 of 35 | 11 of 27 |
| Astra 6.3 + Kimi | 5 of 7 | 26 of 35 | 14 of 27 |
| Astra 6.3 + Ergo | 6 of 7 | 27 of 35 | 12 of 27 |
| Astra 6.3 + DeepSeek + Fable (the default lanes) | 6 of 7 | 25 of 35 | 12 of 27 |
| Astra 6.3 + Fable + Neon | 6 of 7 | 28 of 35 | 13 of 27 |
| Astra 6.3 + Fable + Carbon | 6 of 7 | 29 of 35 | 13 of 27 |
| Astra 6.3 + Kimi + Fable | 5 of 7 | 31 of 35 | 18 of 27 |
| Astra 6.3 + DeepSeek + Neon | 7 of 7 | 23 of 35 | 10 of 27 |
| Astra 6.3 + Carbon + Ergo | 7 of 7 | 28 of 35 | 13 of 27 |
| Astra 6.3 + DeepSeek + Fable + Kimi | 6 of 7 | 31 of 35 | 19 of 27 |
| Astra 6.3 + Carbon + Ergo + Kimi | 7 of 7 | 31 of 35 | 19 of 27 |
| Astra 6.3 + Carbon + Ergo + Fable + Kimi | 7 of 7 | 34 of 35 | 23 of 27 |
| The eight lanes without Kimi and MiniMax | 7 of 7 | 33 of 35 | 21 of 27 |

The coverage rows were computed by script from the cluster list, over every set of one to five lanes; the
rows shown are the best set of each size and the sets that include today's defaults or a new lane.

What this phase shows:

- The default lanes missed one HIGH: K06 (no spike row puts a real sign-in through an installed worker),
  found by Carbon and Neon. DeepSeek earned its place on one finding: K07 (a failed spike deploy prints the
  production placeholder hint), which only DeepSeek and Ergo confirmed.
- Astra 6.3 was the strongest single lane for the third phase running, again with the only unique HIGH (K02,
  the probe address).
- Kimi K3.1 Pro was the second largest lane (23 confirmed rows, no wrong citations, 2 unique MEDIUM, 6 unique
  LOW) and it is quick. Most of what it found Astra 6.3 also found; added to the defaults it lifts MEDIUM
  from 25 to 31 and adds no HIGH.
- MiniMax M4 added nothing unique: 4 confirmed rows, 6 refuted, 8 wrong citations. Its one HIGH (K04, the
  first-visit tab) was measured by Bishop in WebKit and Chromium and was also found by Astra 6.3 and Carbon.
- Fable had three unique MEDIUM here against one on Phase 17; two of the three are doubtful matches (below).
- Carbon and Ergo were the slowest lanes again (28 and 25 minutes). Ergo took 9 and 12 minutes on the
  earlier phases.
- Qwen4 Max, GLM 5.4 and Neon had no unique HIGH or MEDIUM.

Limits: three phases, one run per lane on each. This is a replay on plans that have since been revised and
executed; the prompt was rebuilt by a script checked byte for byte against the kept Phase 17 prompt, not
kept from the first review, and it covers 12 of the phase's 13 plans (15-13 came later). Ten matches were
judgment calls: none removes Astra 6.3's unique HIGH; one would make K11 an eighth HIGH; merging every
doubtful pair takes unique MEDIUM to Astra 6.3 4, Fable 1, Carbon 0, with Kimi 2 and Ergo 1 unchanged.
Each lane had its own Bishop, and they rated the same defect differently: K01 is HIGH in three verdict
tables and MEDIUM in four, and a cluster takes its highest rating. "Unique" means no other lane has a
confirmed row; several unique findings were raised by another lane and scored partial (the write already
under way was confirmed for four lanes and partial for DeepSeek, whose Bishop probed it and lost 0 of 120
writes in WebKit and in Chromium). LOW concerns were counted and not checked. No Phase 15 code exists at
that commit, so most findings were read from the plans and the installed packages; a few were measured in
Playwright WebKit and Chromium, and nothing was run on a device. The default lanes are unchanged. Kimi and
MiniMax are in `review.reviewer_instances` as `opencode-kimi` and `opencode-minimax` for further trials.
