// /privacy (Phase 14, POLICY-01): the privacy and network policy page, as sketch 019 R2_Policy draws it
// (approved by Mark 2026-11-30). A page new in v2.1, so every heading and link is a library piece
// (COMP-01): Reading layout, Heading, Body, Steps and the Back link. The words are the board's, with D-22's
// cookie sentence and D-24's date line; every other word ships as drawn (D-14). Words render as text,
// never as markup. On arrival the Page title takes focus once (sketch 018 decision 30).
//
// Phase 15 (OFFL-03, D-09, sketch 020): under the approved paragraph of "What stays on this device" the
// Result line's Advice, "Kept on this device?", says whether this browser has agreed to keep Sprinkles'
// copy, in the words sketch 020 approved (decision 42: the block stands 20px below the paragraph). While
// the first answer is awaited the block is left out of the markup. Arriving at /privacy#what-stays,
// on first load or by a hash change while the page is open, scrolls that section heading to the top
// under the bar and focuses it (decision 43); arriving without the hash focuses the Page title (decision 30).
//
// Phase 15 (OFFL-03, D-11, D-12, D-16, sketch 020): in a Safari tab on the iPad or iPhone, and nowhere else,
// the Home Screen advice follows the storage line: a titled block, then Steps, then a closing paragraph and the
// sentence on clearing website data. Words are the record's (ADVICE below); below 724 on the iPad the narrow-window
// sentence stands before the steps, because the bar leaves out Export and Import there (shell.css).
//
// Phase 16 (SYNC-01, D-11, review K44): on a device with no copy yet the page shows as built under the first
// copy's bar, reached from the panel's policy link. Its Back link then reads "Back" and goes to the address the
// panel stood on (or to Home's address when /privacy was opened straight), and the Home Screen advice is left
// out of the markup: it talks of Export and Import, and neither is in the bar until the copy is here. The
// storage line stays. The first copy is read through firstCopyContext.js, never through FirstCopyPanel.jsx,
// which src/main.jsx alone imports. Once the copy is here the page is exactly as before.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { Heading } from './library/Heading.jsx';
import { Body } from './library/Body.jsx';
import { ResultLine } from './library/ResultLine.jsx';
import { TextLink } from './library/TextLink.jsx';
import { Steps, Step } from './library/Steps.jsx';
import { subscribeKeptAnswer, keptAnswerSnapshot, storageLineState } from '../offline/persistence.js';
import { readDevice, isSafariTab, isIosSafariTab, iosDevice } from '../offline/safariTab.js';
import { useBelow724 } from './useBelowDesktop.js';
import { useFirstCopy } from './firstCopyContext.js';

// Sketch 020's README table, the words that ship (D-09, D-14), keyed by storageLineState.
const KEPT_WORDS = {
  yes: "Yes. This browser has agreed to keep Sprinkles' copy, so it will not clear it to make room.",
  'not-promised':
    "Not promised. This browser may clear Sprinkles' copy if this device runs short of space. Sprinkles asks it again each time it opens.",
  safari:
    "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again.",
  'no-answer': "No answer. This browser does not say whether it will keep Sprinkles' copy.",
};

// The Home Screen advice's words, copied character for character from the json between the words-that-ship
// markers in 15-SPIKE.md: Mark's answer to decision 12 (decide-home-screen-advice, option advise, resolved
// 2026-12-06T23:58:40Z), who wrote no change, so row 14's proposed sentences ship as proposed. D-16: the iPhone
// keeps the Add to Home Screen step only. Every lead keeps its full stop: Steps adds no punctuation. A null
// closing, clearing or narrow is left out of the markup. Steps 1 and 3: decide-privacy-tools-words-go, 2026-12-15.
const ADVICE = {
  ipad: {
    title: "Add Sprinkles to Home Screen",
    sentence: "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file.",
    steps: [
      { lead: "Export.", text: "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." },
      { lead: "Add to Home Screen.", text: "Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add." },
      { lead: "Import.", text: "Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported." },
    ],
    closing: "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other.",
    clearing: "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    narrow: "In a narrow window the bar leaves out Export and Import. Make this window wider first.",
  },
  iphone: {
    title: "Add Sprinkles to Home Screen",
    sentence: "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own.",
    steps: [
      { lead: "Add to Home Screen.", text: "Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add." },
    ],
    closing: null,
    clearing: "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    narrow: null,
  },
};

export function PrivacyPage() {
  const titleRef = useRef(null);
  const staysRef = useRef(null);
  const { hash } = useLocation();
  const answer = useSyncExternalStore(subscribeKeptAnswer, keptAnswerSnapshot);
  const device = readDevice();
  const state = storageLineState(answer, isSafariTab(device));
  const firstCopy = useFirstCopy();
  const beforeCopy = firstCopy.central && !firstCopy.joined;
  const advice = !beforeCopy && isIosSafariTab(device) ? ADVICE[iosDevice(device)] : null;
  // A hook, so called whether or not the advice shows; only the iPad's words carry a narrow-window sentence.
  const below724 = useBelow724();
  useEffect(() => {
    const heading = hash === '#what-stays' ? staysRef.current : null;
    if (!heading) {
      titleRef.current?.focus();
      return;
    }
    // The browser keeps the scroll-restoration mode on the current history entry, so 'manual' here stops Back
    // and Forward from restoring this entry's old scroll position after the scroll below (audit 2026-12-07,
    // claim 6). A pushState copies the mode onto the next entry, and after Forward onto this entry the mode is
    // already 'manual'. So the cleanup writes 'auto', the mode every other route uses, never a value read here.
    window.history.scrollRestoration = 'manual';
    // focus() alone would not move a heading already in view, and the board draws it under the bar:
    // scrollIntoView honours shell.css's scroll-padding-top. jsdom has no scrollIntoView.
    if (typeof heading.scrollIntoView === 'function') heading.scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
    return () => {
      window.history.scrollRestoration = 'auto';
    };
  }, [hash]);
  return (
    <ReadingLayout
      back={
        <TextLink variant="back" to={beforeCopy ? (firstCopy.panelAddress ?? '/') : '/'}>
          {beforeCopy ? 'Back' : 'Home'}
        </TextLink>
      }
      title="Privacy and network policy"
      titleRef={titleRef}
      date="Changed 3 Dec 2026"
    >
      <Body>
        Sprinkles keeps your recipes on this device.
        This page says what leaves it, where it goes, who can read it, and how to remove all of it.
      </Body>
      <Heading kind="section">What is sent</Heading>
      <Body>
        Opening Sprinkles fetches the app from its hosting service, as any website does.
        Beyond that, Sprinkles sends two things: your sign-in and your recipes.
        Your sign-in is your email and the one-time code emailed to you, so your email provider carries the code too.
        Your recipes, versions and batches, each batch with what you made and how it tasted, go to one central copy, so every device you sign in on has the same recipes.
      </Body>
      <Heading kind="section">When Sprinkles sends</Heading>
      <Body>
        A device sends your recipes only when you open Sprinkles, come back to it, come back online, save, or ask it to send.
        It never sends on a timer, and never while Sprinkles is closed.
      </Body>
      <Heading kind="section" id="what-stays" ref={staysRef}>
        What stays on this device
      </Heading>
      <Body>
        Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems.
        None of these is sent.
      </Body>
      <ResultLine variant="advice" title="Kept on this device?">
        {state ? KEPT_WORDS[state] : null}
      </ResultLine>
      {advice ? (
        <>
          <ResultLine variant="advice" title={advice.title}>
            {advice.sentence}
          </ResultLine>
          {below724 && advice.narrow ? <Body>{advice.narrow}</Body> : null}
          <Steps>
            {advice.steps.map(({ lead, text }) => (
              <Step key={lead} lead={lead}>
                {text}
              </Step>
            ))}
          </Steps>
          {advice.closing ? <Body>{advice.closing}</Body> : null}
          {advice.clearing ? <Body>{advice.clearing}</Body> : null}
        </>
      ) : null}
      <Heading kind="section">Where it is kept</Heading>
      <Body>
        On each device, in the browser's own storage.
        Anyone who can unlock the device and open Sprinkles can read that copy.
        The central copy is kept in a database at the hosting service, which keeps its earlier states too: the database can be put back as it was at any time in the last 7 days.
        Signing in leaves cookies in the browser that keep you signed in for a month. They hold your email and when they run out.
      </Body>
      <Heading kind="section">Who can read it</Heading>
      <Body>
        You, on any device you have signed in on.
        Only emails on the sign-in list can sign in, and each person sees only their own records.
        The hosting service runs the computers that serve Sprinkles and hold the central copy, so everything sent passes through it, as with any host.
        It records each sign-in: your email, the time, the network address and country it came from, and whether it was let in.
        It keeps that record for 24 hours, and only you can read it.
      </Body>
      <Heading kind="section">How to remove everything</Heading>
      <Body>
        Export first if you want to keep anything.
        Then do these three steps, in this order.
      </Body>
      <Steps>
        <Step lead="End the sign-in.">
          In Cloudflare Zero Trust, go to Team & Resources, then Users.
          Select your email and, from the Action menu, revoke its session.
          Every device is signed out at once.
        </Step>
        <Step lead="Delete the central copy.">
          In Cloudflare, go to the D1 SQL database page and select the Sprinkles database.
          Select Settings, then Delete, and type the database's name to confirm.
          If there is no Sprinkles database, skip this step.
        </Step>
        <Step lead="Clear each device.">
          On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkl.es.
          On the Mac, in Safari, choose Safari, Settings, Privacy, Manage Website Data, select sprinkl.es and click Remove.
          In another browser, remove the site's data in its settings.
          If Sprinkles is on a Home Screen, delete it there too.
        </Step>
      </Steps>
      <Body>
        After these steps, the hosting service still has your email, on its list of people who have signed in.
        It does not say how long it keeps a database after it is deleted.
      </Body>
      <Heading kind="section">What Sprinkles never does</Heading>
      <Body>
        No analytics, no advertising and no tracking.
        Sprinkles loads only its own files, so no fonts, scripts or anything else come from anywhere else.
        It sends nothing to an AI service.
      </Body>
      <Heading kind="section">Changes</Heading>
      <Body>
        This page changes before Sprinkles sends anything it does not name here.
        The date at the top is the day it last changed.
      </Body>
    </ReadingLayout>
  );
}
