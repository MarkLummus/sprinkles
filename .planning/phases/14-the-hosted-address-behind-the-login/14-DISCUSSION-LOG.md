# Phase 14: The hosted address behind the login - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 14-the-hosted-address-behind-the-login
**Areas discussed:** Policy: removal and naming (decision 13), Sign-in session length, The deploy command's guards, Where the policy page sits

---

## Policy: removal and naming (decision 13)

**How everything is removed**

| Option | Description | Selected |
|--------|-------------|----------|
| Written checklist (Recommended) | One removal checklist, practised once like SIGN-06; the policy says what it removes and points to it | ✓ |
| A repo command plus device steps | A command (Phase 16) empties the central copy; device and sign-in steps in words | |
| Remove everything in the app | An in-app delete; ruled out this milestone by STORE-03 | |

**The 7-day earlier copy (D1 Time Travel)**

| Option | Description | Selected |
|--------|-------------|----------|
| Say it plainly (Recommended) | "Keeps an earlier copy for 7 days, then it is gone"; number confirmed first | ✓ |
| Leave it out | Shorter, but "removed" is true only after 7 days | |

**Naming who holds the data**

| Option | Description | Selected |
|--------|-------------|----------|
| Cloudflare, Mark's account (Recommended) | Names Cloudflare and that Mark owns the account | |
| Cloudflare only | Names the host, not whose account | |
| A hosting service | Does not name Cloudflare | ✓ |

**Sign-in records**

| Option | Description | Selected |
|--------|-------------|----------|
| Say it's kept (Recommended) | One line: recorded for a short time, only Mark reads it; retention checked | ✓ |
| Say it, with the exact time | Adds the retention period; must be verified | |
| Leave it out | Policy covers only what the app sends | |

**Notes:** Later in the discussion, "checklist on the page" clashed with "a hosting service" (steps must name Cloudflare's screens). Resolved: the prose keeps "a hosting service"; the steps name Cloudflare where an action happens there (see the last area).

---

## Sign-in session length

| Option | Description | Selected |
|--------|-------------|----------|
| 1 month (Recommended) | Longest Access offers from its list; revocation handles a lost device | ✓ |
| 1 week | About four codes a month per device | |
| 24 hours | A code nearly every day | |

**What the login page shows**

| Option | Description | Selected |
|--------|-------------|----------|
| The name Sprinkles (Recommended) | Access app named "Sprinkles", no logo | |
| Name and the app's mark | Also a logo; needs an image Sid draws | ✓ |
| Leave the defaults | Cloudflare's wording | |

**Where the logo loads from** (follow-up: Access loads the logo from a public address before sign-in; the Sprinkles address is gated and the portfolio is unchanged)

| Option | Description | Selected |
|--------|-------------|----------|
| Name now, mark later (Recommended) | Name only in Phase 14; mark deferred | ✓ |
| Separate public image host | A public bucket outside the app; a policy line | |
| One public path for the image | Access bypass for one path; reopens decision 8 | |

---

## The deploy command's guards

**What the deploy refuses (multi-select)**

| Option | Description | Selected |
|--------|-------------|----------|
| Not on main | Branch must be main | ✓ |
| Uncommitted changes | Working tree must be clean | ✓ |
| Not matching origin/main | Local main must equal GitHub | ✓ |
| Failing tests | Whole suite must pass first | ✓ |

**When the outside-the-login check runs**

| Option | Description | Selected |
|--------|-------------|----------|
| End of every deploy (Recommended) | Every address requested unsigned; fails loudly | ✓ |
| First deploy only | Once, then by hand | |
| A separate command | Run when Mark chooses | |

**Deploy credential**

| Option | Description | Selected |
|--------|-------------|----------|
| Wrangler login on the Mac (Recommended) | OAuth login kept in the home folder | |
| API token in the shell | Scoped Cloudflare API token | ✓ |

**Where the token lives**

| Option | Description | Selected |
|--------|-------------|----------|
| macOS Keychain (Recommended) | Read at run time, passed only to wrangler | ✓ |
| Shell profile export | Plain text in ~/.zshrc | |

---

## Where the policy page sits

**Reached from**

| Option | Description | Selected |
|--------|-------------|----------|
| A line at every page's foot (Recommended) | Quiet link in the shell foot | |
| A link in the bar | Beside Places and Search | |
| Home page only | One line at the foot of the Home recipe list | ✓ |

**How it reads**

| Option | Description | Selected |
|--------|-------------|----------|
| One page, a heading per question (Recommended) | ReadingLayout, a section per question, all visible | ✓ |
| Short summary, then details | Summary lines then sections | |
| Questions and answers | Headings as questions | |

**Where the removal checklist lives**

| Option | Description | Selected |
|--------|-------------|----------|
| On the policy page (Recommended) | Steps in the "how it's removed" section | ✓ |
| In the repo, named on the page | Steps in a repo file | |

**Naming clash (steps vs "a hosting service")**

| Option | Description | Selected |
|--------|-------------|----------|
| Name it in the steps only (Recommended) | Prose keeps "a hosting service"; steps name Cloudflare | ✓ |
| Name Cloudflare throughout | Consistent naming everywhere | |
| Steps go in the repo | Page stays free of the name | |

**Who drafts the wording**

| Option | Description | Selected |
|--------|-------------|----------|
| Sid drafts it on the board (Recommended) | Words and page approved in one look | ✓ |
| Words first, then the board | A look row for the words, then the board | |

---

## Claude's Discretion

- Workers.dev and preview addresses turned off in the Worker configuration (stated up front; Mark did not object).
- The policy route path and the Home link's words, within Sid's board.
- The deploy command's name and location (with Disagreement 8), and how the outside-the-login check is written.

## Deferred Ideas

- A Sprinkles mark on Cloudflare's login page, once a public place to host it exists.
