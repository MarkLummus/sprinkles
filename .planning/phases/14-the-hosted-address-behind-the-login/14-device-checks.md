# Phase 14 device checks: the rows for Mark's List

Written by plan 14-06 on 2026-12-02 (UTC). The orchestrator writes these seven rows to Mark's List after plan 14-07's deploy, word for word: each `detail` is the text inside its fence. Every row has status `open`, `addedBy: "claude"`, `phase: "14"`, and `createdAt` and `updatedAt` read from the clock at the write. No row names an email address, an account id or a token; the rows say "your email".

Steps walked locally before writing: the iPad row's steps 3 to 6, in Playwright WebKit at 1366 by 1024 with touch, on a scratch build served by a static server standing in for the Worker (`14-ipad-walk.mjs`: `WALK PASS 4 steps`, 3 Tab presses from the last row's standing "Tasted", through "Next version" and "Adapt"). Playwright WebKit is not the iPad, so the rows stay Mark's checks. Every other step happens at Cloudflare or behind the sign-in, which exist only on the hosted address.

Order: the Mac row first, then the off-list emails, the iPad, the iPhone, the portfolio, the narrow token, and the removal practice last, because it signs every device out.

## 1. check-p14-mac-sign-in

- id: `check-p14-mac-sign-in`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: Sprinkles opens at its address on the Mac, behind the code
- where.label: On the Mac, Safari at sprinkles.marklummus.com
- source: Plan 14-06 for HOST-01, HOST-03 and POLICY-02. The Network, header and source steps are the only proof of POLICY-02 on the served page, because nothing outside the sign-in can see it. No step can be walked locally: the sign-in and the zone exist only on the hosted address. Steps 7 and 8 were proved against workerd in plan 14-03's walk.

detail:

```text
Set-up: Safari's Develop menu is on (Safari, Settings, Advanced, Show features for web developers).
1. In Safari, open a Private window and go to sprinkles.marklummus.com.
Expect: Cloudflare's sign-in page, naming Sprinkles, not the app.
2. Type your email and ask for a code.
Expect: a code arrives by email within two minutes.
3. Type the code.
Expect: Home shows with the seeded recipes.
4. Open Develop, Show Web Inspector, Network, then reload the page.
Expect: every request goes to sprinkles.marklummus.com. None goes to cloudflareinsights.com, and no path starts /cdn-cgi/rum or /cdn-cgi/challenge-platform or ends email-decode.min.js. Requests under /cdn-cgi/access/ are the sign-in's own and are expected.
5. In the Network list, select the page itself, the first request, and read its response headers.
Expect: Cache-Control includes no-transform.
6. Choose Develop, Show Page Source.
Expect: one script, /assets/index-….js, and no other script. One stylesheet link is expected too.
7. Open a recipe, then reload.
Expect: the same recipe page comes back.
8. Go to sprinkles.marklummus.com/assets/nope.js.
Expect: a blank or not-found page, not Sprinkles.
Pass: every Expect holds.
```

## 2. check-p14-off-list-emails

- id: `check-p14-off-list-emails`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: Only your own email gets a sign-in code
- where.label: On the Mac, Safari at sprinkles.marklummus.com, with your mail open
- source: Plan 14-06 for SIGN-01's edges, the backstop to the exact-match Emails rule read back in plan 14-05. No step can be walked locally, because only Cloudflare Access answers them.

detail:

```text
Set-up: on the Mac, with your mail open. Steps 3 and 4 mean something only if your mail delivers an address with +test added before the @. Skip them if it does not.
The sign-in page may offer a box for a code even when no code is sent. That is expected; only the inbox counts.
1. In Safari, open a Private window and go to sprinkles.marklummus.com.
Expect: the sign-in page.
2. Leave the email empty and ask for a code.
Expect: no code is sent, and the page asks for an email.
3. Type your email with +test added before the @, and ask for a code.
4. Wait two minutes, and look in the inbox and in spam.
Expect: no code for that address arrives.
5. In a new Private window, type another address you own, such as the same name at another domain, and ask for a code. Skip this step and the next if you have none.
6. Wait two minutes, and look in that inbox and its spam.
Expect: no code arrives there.
7. In a new Private window, type your own email and ask for a code.
Expect: a code arrives within two minutes.
Pass: no code for the empty entry or the other addresses, and a code for your own email, which shows the code mail works, so the silences mean something.
```

## 3. check-p14-ipad-sign-in

- id: `check-p14-ipad-sign-in`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: Sprinkles signs in on the iPad and the policy is one tap from Home
- where.label: On the iPad, Safari at sprinkles.marklummus.com, with the Magic Keyboard
- source: Plan 14-06 for HOST-01, POLICY-01 and SIGN-01. Steps 3 to 6 were walked in Playwright WebKit at 1366 by 1024 with touch on a scratch build (14-ipad-walk.mjs, WALK PASS 4 steps; 3 Tab presses from "Tasted" through "Next version" and "Adapt"). Steps 1 and 2 can only be walked on the hosted address.

detail:

```text
Set-up: Full Keyboard Access stays off. Tap, then Tab.
1. In Safari, go to sprinkles.marklummus.com.
Expect: the sign-in page, naming Sprinkles.
2. Type your email, ask for a code, and type the code from the email.
Expect: Home shows with the seeded recipes.
3. Tap the word "Tasted" in the last recipe row, then press Tab 3 times.
Expect: the ring passes "Next version" and "Adapt", and rests on "Privacy and network policy".
4. Press Return.
Expect: the policy page opens with its title ringed.
5. Reload.
Expect: the policy page comes back.
6. Go Home, open a recipe, and reload.
Expect: the same recipe page comes back.
Pass: every Expect holds.
```

## 4. check-p14-iphone-sign-in

- id: `check-p14-iphone-sign-in`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: Sprinkles signs in on the iPhone
- where.label: On the iPhone, Safari at sprinkles.marklummus.com
- source: Plan 14-06 for HOST-01, which names the iPhone. Nothing else is checked on the phone, because phone work waits for central storage.

detail:

```text
1. In Safari, go to sprinkles.marklummus.com.
Expect: the sign-in page, naming Sprinkles.
2. Type your email, ask for a code, and type the code from the email.
Expect: Home shows with the seeded recipes.
Pass: both Expects hold.
```

## 5. check-p14-portfolio-unchanged

- id: `check-p14-portfolio-unchanged`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: The portfolio at www.marklummus.com looks and counts as before
- where.label: On the Mac, Safari at www.marklummus.com and the Cloudflare dashboard
- source: Plan 14-06 for HOST-01: the new host changed nothing zone-wide (plan 14-05's rule is for sprinkles.marklummus.com only).

detail:

```text
1. In Safari, go to www.marklummus.com.
Expect: it looks as it did before.
2. In Cloudflare, open Web Analytics for marklummus.com.
Expect: it still counts today's visits.
Pass: both Expects hold.
```

## 6. run-p14-narrow-token-and-redeploy

- id: `run-p14-narrow-token-and-redeploy`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: Run: narrow the deploy token, then deploy again
- where.label: On the Mac, the Cloudflare dashboard and Terminal
- source: Plan 14-06 for HOST-04 and threat T-14-24. Step 1 is the dashboard's own reading of the switches the deploy's outside check probes from outside; the version listing is not an inventory of every address. The redeploy in step 6 proves the narrower token is enough and that a second deploy keeps workers.dev and Version URLs off.

detail:

```text
Set-up: after the first deploy passed. Phase 16 will widen this token again, for the database.
1. In Cloudflare, open Workers & Pages, sprinkles, Settings, Domains & Routes.
Expect: sprinkles.marklummus.com is the only custom domain, workers.dev shows Disabled, Version URLs (or Preview URLs) show Disabled, and no Previews are listed.
2. In Manage Account, Account API Tokens, create a Custom token with Workers, Editor, scoped to the Worker sprinkles. Keep Zone, Workers Routes, Edit for marklummus.com only if you prefer not to re-cut the token when the host changes.
3. Copy the new token.
4. In Terminal, run security add-generic-password -U -a "$USER" -s sprinkles-cloudflare-api-token -w and paste the token at the prompt.
5. Delete the old sprinkles-deploy token.
6. Run cd /Users/mark/Documents/projects/sprinkles && npm --prefix app run deploy
Expect: GATE PASS alternates, every OUTSIDE line PASS, and the last line DEPLOY PASS.
Pass: the dashboard shows the switches off, and the redeploy with the narrower token passes with them still off.
If step 6 stops with an authentication error naming routes or domains, add Zone, Workers Routes, Edit for marklummus.com to the new token and run step 6 again.
```

## 7. check-p14-removal-practice

- id: `check-p14-removal-practice`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `14`
- title: The policy's removal steps work, practised once
- where.label: On the Mac, the iPad and the iPhone, with the policy page at sprinkles.marklummus.com/privacy open
- source: Plan 14-06 for D-01 and POLICY-01: the page's three removal steps, in its own words, practised once. Run it last of the phase 14 rows, because it signs every device out. No step can be walked locally: every one acts at Cloudflare or in a device's settings.

detail:

```text
Set-up: the hosted address holds only the seed, so nothing needs exporting. The Mac, the iPad and the iPhone are signed in. Follow the policy page's own words beside these steps.
1. In Cloudflare Zero Trust, go to Team & Resources, then Users. Select your email and, from the Action menu, revoke its session.
2. Reload Sprinkles on the Mac, the iPad and the iPhone.
Expect: each shows the sign-in page, not Home.
3. In Cloudflare, open the D1 SQL database page.
Expect: there is no Sprinkles database, so the page's second step is skipped, as it says.
4. On the Mac, in Safari, choose Safari, Settings, Privacy, Manage Website Data, select sprinkles.marklummus.com and click Remove.
5. On the iPad, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkles.marklummus.com.
6. On the iPhone, do the same as on the iPad.
7. On the iPad, go to sprinkles.marklummus.com and sign in with a new code.
Expect: Home shows a fresh seeded copy.
8. Note any step whose words did not match the screen.
Pass: every Expect holds, and the page's words matched the screens, or the note says where they did not.
```
