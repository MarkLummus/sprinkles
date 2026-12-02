// /privacy (Phase 14, POLICY-01): the privacy and network policy page, as sketch 019 R2_Policy draws it
// (approved by Mark 2026-11-30). A page new in v2.1, so every heading and link is a library piece
// (COMP-01): Reading layout, Heading, Body, Steps and the Back link. The words are the board's, with D-22's
// cookie sentence and D-24's date line; every other word ships as drawn (D-14). Words render as text,
// never as markup. On arrival the Page title takes focus once (sketch 018 decision 30).
import { useEffect, useRef } from 'react';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { Heading } from './library/Heading.jsx';
import { Body } from './library/Body.jsx';
import { TextLink } from './library/TextLink.jsx';
import { Steps, Step } from './library/Steps.jsx';

export function PrivacyPage() {
  const titleRef = useRef(null);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);
  return (
    <ReadingLayout
      back={
        <TextLink variant="back" to="/">
          Home
        </TextLink>
      }
      title="Privacy and network policy"
      titleRef={titleRef}
      date="Changed 1 Dec 2026"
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
      <Heading kind="section">What stays on this device</Heading>
      <Body>
        Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems.
        None of these is sent.
      </Body>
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
          On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkles.marklummus.com.
          On the Mac, in Safari, choose Safari, Settings, Privacy, Manage Website Data, select sprinkles.marklummus.com and click Remove.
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
