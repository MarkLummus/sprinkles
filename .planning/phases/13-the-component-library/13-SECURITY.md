---
phase: "13"
slug: "the-component-library"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-30"
---

# Phase 13 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| npm registry to app/node_modules | third-party code enters the dev toolchain | playwright-core 1.63.0 (dev only) |
| caller to library component | a page passes words and handlers into a component | caller text, rendered as React children |
| production build to anyone at the address | /components ships in the build and is reachable by its address | sample words only; no store read |
| scratch build to Mark's deployed build | a probe build must never land where Mark's `vite preview --host` and his deploys read | build output |
| the test run to Mark's deployed build | the ring test builds the app; app/dist must not be touched | build output |
| probe and test servers to the LAN | the preview and probe servers must not be reachable from the network | the built app |
| WebKit results to device claims | a Playwright pass must not be read as the iPad's | verification claims |

---

## Threat Register

Severity and mitigation text are each plan's own `<threat_model>` entry; evidence (file:line) is in the audit of 2026-11-30, summarised here.

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-13-01 (13-01) | Tampering | app/dist, the build Mark deploys | medium | mitigate | 13-route-shots.mjs refuses PROBE_DIST = app/dist (path and realpath); dist listing unchanged | closed |
| T-13-02 (13-01) | Information disclosure | the probe's static servers | low | mitigate | servers bind 127.0.0.1; other origins aborted | closed |
| T-13-03 (13-01) | Repudiation | the phase-start baseline | medium | mitigate | fixed clock, twice-shot byte-equal states, startSha in manifest | closed |
| T-13-SC (13-02) | Tampering | npm install of playwright-core | high | mitigate | Mark's package-legitimacy approval 2026-11-30; exact pin 1.63.0; lockfile integrity; one-entry lockfile diff | closed |
| T-13-04 (13-02) | Elevation of privilege | package install hooks | medium | mitigate | no install scripts; scratch `npm ci --ignore-scripts`; no browser download | closed |
| T-13-05 (13-02) | Tampering | dependency drift through the lockfile | low | mitigate | 13-unchanged-check.mjs lockfile rule with self-test | closed |
| T-13-26 (13-02) | Tampering | the main checkout's node_modules | medium | mitigate | `--package-lock-only`, then a `--no-save` install at a human-action checkpoint | closed |
| T-13-06 (13-03) | Tampering | caller words in the library Button and on /components | low | mitigate | library-source.test.js raw-HTML scan | closed |
| T-13-07 (13-03) | Information disclosure | /components in the production build | low | mitigate | store/domain import scan; import graph traced clean | closed |
| T-13-08 (13-03) | Tampering | library CSS bundled into the one stylesheet | medium | mitigate | every library selector names `.sc-`; ROUTES PASS 11 | closed |
| T-13-25 (13-03) | Tampering | a busy Button running its action twice | low | mitigate | busy drops onClick; Button.test.jsx | closed |
| T-13-09 (13-04) | Tampering | the scan's frozen list | medium | mitigate | frozen-list checks plus provenance against d640fb72 | closed |
| T-13-10 (13-04) | Repudiation | the planted-file proof | low | mitigate | trap-removed planted files; none in history | closed |
| T-13-27 (13-04) | Tampering | a new page's stylesheet restyling a library control | medium | mitigate | pageStylesheetViolations scan; className/style dropped | closed |
| T-13-11 (13-04) | Tampering | markup injection through caller words | low | mitigate | raw-HTML scan with planted cases | closed |
| T-13-12 (13-05) | Tampering | a TextLink destination from a caller (a script URL) | low | accept | see Accepted Risks Log | closed |
| T-13-13 (13-05) | Tampering | link words rendered as markup | low | mitigate | children rendered as text; scan | closed |
| T-13-14 (13-06) | Tampering | the Bar status item's words rendered as markup | low | mitigate | BarStatusItem.test.jsx text case; scan | closed |
| T-13-15 (13-06) | Information disclosure | the Bar status item showing real data in Phase 13 | low | mitigate | import allow-list test; literal sample words | closed |
| T-13-16 (13-06) | Spoofing | a state shown by colour only | low | mitigate | distinct mark shape per state; attention is an ink border | closed |
| T-13-23 (13-07) | Tampering | Result line and State block words as markup | low | mitigate | StateBlock.test.jsx text cases; scan | closed |
| T-13-17 (13-08) | Tampering | In-place choice and Entry row words as markup | low | mitigate | pieces.test.jsx text cases; scan | closed |
| T-13-19 (13-08) | Denial of service | a live choice or entry list that strands focus | low | mitigate | focus return to Sign out / next row / heading; page tests and WebKit walk | closed |
| T-13-24 (13-09) | Tampering | State panel and Reading layout words as markup | low | mitigate | pieces.test.jsx text cases; scan | closed |
| T-13-18 (13-09) | Repudiation | a still announcing as if it were live | low | mitigate | stills inert; one live page-status; page tests | closed |
| T-13-20 (13-10) | Tampering | app/dist during the ring test and the walk | medium | mitigate | mkdtemp builds; walk refuses app/dist | closed |
| T-13-21 (13-10) | Information disclosure | the test's preview server | low | mitigate | host 127.0.0.1; no `--host` in phase scripts | closed |
| T-13-22 (13-10) | Repudiation | WebKit results read as iPad proof | medium | mitigate | device-unverified labels; NOTE before PHASE13 PASS; two iPad check rows | closed |
| T-13-28 (13-11) | Tampering | --evidence writing PNGs | low | mitigate | evidence dir refused inside PROBE_DIST or app/dist | closed |
| T-13-29 (13-11) | Repudiation | a live comparison that cannot fail | medium | mitigate | self-test (c) deletes state rules and requires a FAIL | closed |
| T-13-SC (13-01, 03–11) | Tampering | npm/pip/cargo installs | low | accept | see Accepted Risks Log | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-13-01 | T-13-SC in 13-01, 13-03, 13-04, 13-05, 13-06, 13-07, 13-08, 13-09, 13-10, 13-11 | These plans install no package. Verified: 43aba6cf (13-02) is the only commit since d640fb72 that touches a package file. | plan-time disposition in each plan's threat model; reason verified by gsd-security-auditor | 2026-11-30 |
| AR-13-02 | T-13-12 (13-05) | Every TextLink and Bar status item destination in the phase is the constant `'/components'`; only Components*.jsx use them; React 19 blocks `javascript:` URLs. A page that passes caller-supplied destinations must revisit this. | plan-time disposition in 13-05's threat model; reason verified by gsd-security-auditor | 2026-11-30 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-30 | 40 | 40 | 0 | gsd-security-auditor (ASVS L1, block_on high); accepts logged by the execute-phase orchestrator |

Auditor notes, none changing a status: (1) T-13-25 covers onClick only; a busy `type="submit"` library Button in a form would still submit natively (also code review WR-01). (2) The store-import scan matches named paths only; the import graph is clean by direct trace today. (3) Mark's first install went to the repo root by mistake; the orchestrator removed it and reinstalled from the committed lockfile; end state verified. (4) app/dist changed at 10:39 from Mark's own build, not a phase script.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-30
