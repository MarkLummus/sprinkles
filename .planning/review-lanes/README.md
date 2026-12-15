# Review lanes

How plan reviews are run on Sprinkles, which models review, and the evidence behind the choice.
Mark's rule (2026-12-13): "The goal is a thorough and complete review, not multiple parrots." A lane
earns its place by what it finds that the other lanes miss, not by how many findings it confirms.

## Current lanes (chosen by Mark, 2026-12-13)

| Lane | Model | How it runs |
|---|---|---|
| `opencode-astra` | `openrouter/openai/gpt-6.3-astra` | `/gsd-review`, from `review.default_reviewers` in `.planning/config.json` |
| `opencode-qwen` | `openrouter/qwen/qwen4-max` | the same |
| `claude-fable` | Claude Fable, latest (`claude --model fable`) | `.planning/review-lanes/fable-lane.sh`, run by the orchestrator beside the other two |

Mark asked for the latest Astra and the latest Fable. The Fable script follows the `fable` alias. The Astra
lane is a pinned id, because the `~openai/...-latest` alias failed silently in October 2026: before a big
review, list OpenRouter's newest models and move the pin if there is a newer Astra.

The other instances stay defined in `review.reviewer_instances` and are not defaults: `opencode-carbon`
(add it when a complete sweep is worth half an hour), `opencode-neon`, `opencode-ergo`, `opencode-glm`.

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

## Measuring uniqueness (trialling a new lane)

Run the candidate beside the current lanes on a real phase, score every lane, then have one Bishop
cross-match the verdict tables: confirmed rows only, rows describing the same defect grouped into one
finding, each finding given the highest severity any of its rows carries. A finding is unique to a lane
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
