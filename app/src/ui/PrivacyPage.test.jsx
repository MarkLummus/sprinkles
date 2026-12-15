// @vitest-environment jsdom
//
// /privacy (Phase 14, POLICY-01): the policy page's structure and words, held to sketch 019 R2_Policy with
// D-22's cookie sentence and D-24's date line. jsdom, mounted through React's real render cycle inside a
// MemoryRouter. The side-by-side with the board in WebKit and Chrome is 15-policy-conform.mjs (Phase 15 took
// it over from Phase 14's 14-policy-conform.mjs); this holds the pieces.
//
// Phase 15 (OFFL-03, D-09, sketch 020): the storage line, "Kept on this device?", follows the approved
// paragraph of "What stays on this device" once the browser's answer is known, and arriving at
// /privacy#what-stays scrolls and focuses that heading (sketch 018 decision 43). The answer is driven
// through askToKeepStorage with a stand-in storage, and the device through navigator properties set in the
// test and put back after.
//
// Phase 15 plan 09 (OFFL-03, D-11, D-12, D-16): the Home Screen advice, in a Safari tab on the iPad or the
// iPhone and nowhere else, in the words Mark's answer to decision 12 recorded. The words are held below as a
// literal (this suite reads no planning file); plan 15-09's own check proves the literal equals the record.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useNavigate } from 'react-router';
import { PrivacyPage } from './PrivacyPage.jsx';
import { FirstCopyContext } from './firstCopyContext.js';
import { askToKeepStorage, resetKeptAnswer } from '../offline/persistence.js';
import { BELOW_724_QUERY } from './useBelowDesktop.js';

let mounted = [];
let navigateTo = null;

function Navigator() {
  navigateTo = useNavigate();
  return null;
}

function mountPage(entry = '/privacy', firstCopy = null) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const page = (
    <MemoryRouter initialEntries={[entry]}>
      <Navigator />
      <PrivacyPage />
    </MemoryRouter>
  );
  act(() => {
    root.render(firstCopy ? <FirstCopyContext value={firstCopy}>{page}</FirstCopyContext> : page);
  });
  mounted.push({ root, container });
  return container;
}

// The browser's storage, stood in for: granted, not granted, or with neither method.
const STORAGE = {
  granted: { persisted: async () => true },
  refused: { persisted: async () => false, persist: async () => false },
  missing: {},
};

async function answer(kind) {
  await act(async () => {
    await askToKeepStorage(STORAGE[kind]);
  });
}

// The iPad's Safari tab, as the spike read it (15-SPIKE.md): a Mac's user agent, Apple's vendor, five touch points.
const SAFARI_TAB = {
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15',
  vendor: 'Apple Computer, Inc.',
  platform: 'MacIntel',
  maxTouchPoints: 5,
};
let changedNavigator = [];
function actAs(device) {
  for (const [name, value] of Object.entries(device)) {
    Object.defineProperty(navigator, name, { value, configurable: true });
    changedNavigator.push(name);
  }
}
function actAsSafariTab() {
  actAs(SAFARI_TAB);
}

// Phase 15 (OFFL-03, D-11, D-16): the other devices the Home Screen advice is held to. The Mac and the iPad's
// Home Screen app are the spike's own readings (15-SPIKE.md "Runs": the Mac has no touch points; the Home Screen
// app is standalone); the iPhone and Chrome on iOS are research's examples, since the spike ran neither (phone
// work deferred).
const IPAD_SAFARI_TAB = SAFARI_TAB;
const MAC_SAFARI_TAB = { ...SAFARI_TAB, maxTouchPoints: 0 };
const IPAD_HOME_SCREEN_APP = { ...SAFARI_TAB, standalone: true };
const IPHONE_SAFARI_TAB = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  vendor: 'Apple Computer, Inc.',
  platform: 'iPhone',
  maxTouchPoints: 5,
};
const CHROME_ON_IOS = {
  ...IPHONE_SAFARI_TAB,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.37 Mobile/15E148 Safari/604.1',
};

// matchMedia stood in for jsdom, which has none: only the ladder's 724 cut answers yes, when `narrow` is true.
function actNarrow(narrow) {
  window.matchMedia = (query) => ({
    matches: query === BELOW_724_QUERY ? narrow : false,
    addEventListener() {},
    removeEventListener() {},
  });
}

afterEach(() => {
  for (const { root, container } of mounted) {
    act(() => root.unmount());
    container.remove();
  }
  mounted = [];
  navigateTo = null;
  for (const name of changedNavigator) delete navigator[name];
  changedNavigator = [];
  delete Element.prototype.scrollIntoView;
  delete window.matchMedia;
  delete window.history.scrollRestoration;
  resetKeptAnswer();
});

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

describe('PrivacyPage (/privacy)', () => {
  it('opens with the Back link "Home" to /', () => {
    const read = mountPage().querySelector('div.sc-read');
    const first = read.firstElementChild;
    expect(first.tagName).toBe('A');
    expect(first.classList.contains('sc-link--back')).toBe(true);
    expect(text(first)).toBe('Home');
    expect(first.getAttribute('href')).toBe('/');
  });

  it('has the title and the date line (D-08: Changed 3 Dec 2026)', () => {
    const page = mountPage();
    expect(text(page.querySelector('h1'))).toBe('Privacy and network policy');
    expect(text(page.querySelector('.sc-date'))).toBe('Changed 3 Dec 2026');
  });

  it('has the eight sections in the board order', () => {
    const heads = [...mountPage().querySelectorAll('h2.sc-h2')].map(text);
    expect(heads).toEqual([
      'What is sent',
      'When Sprinkles sends',
      'What stays on this device',
      'Where it is kept',
      'Who can read it',
      'How to remove everything',
      'What Sprinkles never does',
      'Changes',
    ]);
  });

  it('has 13 Body paragraphs while no storage answer is known, and 14 once one is (the storage line adds one)', async () => {
    const page = mountPage();
    expect(page.querySelectorAll('p.sc-body').length).toBe(13);
    await answer('granted');
    expect(page.querySelectorAll('p.sc-body').length).toBe(14);
  });

  it('holds the removal steps as one Steps list of three, led by their names', () => {
    const lists = mountPage().querySelectorAll('ol.sc-steps');
    expect(lists.length).toBe(1);
    expect(lists[0].getAttribute('role')).toBe('list');
    const steps = lists[0].querySelectorAll('li.sc-step');
    expect(steps.length).toBe(3);
    expect([...steps].map((li) => text(li.querySelector('span.sc-step__lead')))).toEqual([
      'End the sign-in.',
      'Delete the central copy.',
      'Clear each device.',
    ]);
  });

  it("says the removal step as D-07 words it, with the host twice and nowhere else", () => {
    const page = mountPage();
    const step = [...page.querySelectorAll('li.sc-step')].find(
      (li) => text(li.querySelector('span.sc-step__lead')) === 'Clear each device.',
    );
    expect(text(step.querySelector('p.sc-body'))).toBe(
      'Clear each device. On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkl.es. On the Mac, in Safari, choose Safari, Settings, Privacy, Manage Website Data, select sprinkl.es and click Remove. In another browser, remove the site\'s data in its settings. If Sprinkles is on a Home Screen, delete it there too.',
    );
    expect(text(page).split('sprinkl.es').length - 1).toBe(2);
  });

  it("says the cookie sentence as D-22 words it, and not the board's older one", () => {
    const all = text(mountPage());
    expect(all).toContain(
      'Signing in leaves cookies in the browser that keep you signed in for a month. They hold your email and when they run out.',
    );
    expect(all).not.toContain('leaves a cookie');
  });

  it('links nowhere but Home: one anchor, and no address in any text', () => {
    const page = mountPage();
    expect(page.querySelectorAll('a').length).toBe(1);
    for (const el of page.querySelectorAll('*')) {
      expect(el.textContent).not.toContain('http');
    }
  });

  it('puts focus on the Page title on arrival', () => {
    const page = mountPage();
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });
});

const APPROVED_PARAGRAPH =
  'Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.';

const WORDS = {
  yes: "Yes. This browser has agreed to keep Sprinkles' copy, so it will not clear it to make room.",
  notPromised:
    "Not promised. This browser may clear Sprinkles' copy if this device runs short of space. Sprinkles asks it again each time it opens.",
  safari:
    "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again.",
  noAnswer: "No answer. This browser does not say whether it will keep Sprinkles' copy.",
};

describe('PrivacyPage storage line ("Kept on this device?", D-09, sketch 020)', () => {
  it('leaves the block out of the markup while the first answer is awaited', () => {
    const page = mountPage();
    expect(page.querySelector('.sc-advice')).toBeNull();
    expect(text(page)).not.toContain('Kept on this device?');
  });

  const cases = [
    ['granted outside a Safari tab: Yes', 'granted', false, WORDS.yes],
    ['not granted outside a Safari tab: Not promised', 'refused', false, WORDS.notPromised],
    ['granted in a Safari tab: the Safari words, whatever persisted() says', 'granted', true, WORDS.safari],
    ['not granted in a Safari tab: the Safari words', 'refused', true, WORDS.safari],
    ['no storage answer outside a Safari tab: No answer', 'missing', false, WORDS.noAnswer],
    ['no storage answer in a Safari tab: No answer, not the Safari words', 'missing', true, WORDS.noAnswer],
  ];
  for (const [name, kind, inSafariTab, words] of cases) {
    it(`shows one block under the approved paragraph: ${name}`, async () => {
      if (inSafariTab) actAsSafariTab();
      const page = mountPage();
      await answer(kind);
      // In a Safari tab on the iPad the Home Screen advice follows as a second block of the same kind (plan 15-09).
      const blocks = [...page.querySelectorAll('.sc-advice')].filter((b) => text(b.querySelector('h3.sc-h3')) === 'Kept on this device?');
      expect(blocks.length).toBe(1);
      const block = blocks[0];
      expect(block.tagName).toBe('DIV');
      expect(text(block.querySelector('h3.sc-h3'))).toBe('Kept on this device?');
      expect(text(block.querySelector('p.sc-body'))).toBe(words);
      const before = block.previousElementSibling;
      expect(before.tagName).toBe('P');
      expect(text(before)).toBe(APPROVED_PARAGRAPH);
      expect(text(before.previousElementSibling)).toBe('What stays on this device');
      // 14 Body paragraphs with the storage line; the iPad's advice adds six (the sentence, three steps, the
      // closing and the clearing paragraph).
      expect(page.querySelectorAll('p.sc-body').length).toBe(inSafariTab ? 20 : 14);
    });
  }

  it('shows the block once the answer settles after the page is open', async () => {
    const page = mountPage();
    expect(page.querySelector('.sc-advice')).toBeNull();
    await answer('refused');
    expect(text(page.querySelector('.sc-advice p.sc-body'))).toBe(WORDS.notPromised);
  });

  it('leaves the eight sections, the Steps list, the date line and the one link to Home as they were', async () => {
    const page = mountPage();
    await answer('refused');
    expect([...page.querySelectorAll('h2.sc-h2')].map(text)).toEqual([
      'What is sent',
      'When Sprinkles sends',
      'What stays on this device',
      'Where it is kept',
      'Who can read it',
      'How to remove everything',
      'What Sprinkles never does',
      'Changes',
    ]);
    expect(page.querySelectorAll('ol.sc-steps').length).toBe(1);
    expect(page.querySelectorAll('li.sc-step').length).toBe(3);
    expect(text(page.querySelector('.sc-date'))).toBe('Changed 3 Dec 2026');
    expect(page.querySelectorAll('a').length).toBe(1);
    expect(page.querySelector('a').getAttribute('href')).toBe('/');
  });
});

describe('PrivacyPage arrival (sketch 018 decisions 30 and 43)', () => {
  const stays = (page) => [...page.querySelectorAll('h2.sc-h2')].find((h) => text(h) === 'What stays on this device');

  it('gives the section heading its id and keeps it out of the Tab order', () => {
    const heading = stays(mountPage());
    expect(heading.id).toBe('what-stays');
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('puts focus on the Page title at /privacy without the hash', () => {
    const page = mountPage('/privacy');
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('puts focus on the Page title at an address with another hash', () => {
    const page = mountPage('/privacy#elsewhere');
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('puts focus on the "What stays on this device" heading at /privacy#what-stays', () => {
    const page = mountPage('/privacy#what-stays');
    const heading = stays(page);
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('scrolls that heading to the top, then focuses it, where the element can scroll', () => {
    const seen = [];
    Element.prototype.scrollIntoView = function scrollIntoView(options) {
      seen.push({ options, element: this, focusedAlready: document.activeElement === this });
    };
    const heading = stays(mountPage('/privacy#what-stays'));
    expect(seen).toHaveLength(1);
    expect(seen[0].element).toBe(heading);
    expect(seen[0].options).toEqual({ block: 'start' });
    expect(seen[0].focusedAlready).toBe(false);
    expect(document.activeElement).toBe(heading);
  });

  it('does not scroll a heading at /privacy without the hash', () => {
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = scrolled;
    mountPage('/privacy');
    expect(scrolled).not.toHaveBeenCalled();
  });

  it('moves focus to the heading when the hash changes while the page is open', () => {
    Element.prototype.scrollIntoView = vi.fn();
    const page = mountPage('/privacy');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    act(() => navigateTo('/privacy#what-stays'));
    expect(document.activeElement).toBe(stays(page));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  // The browser keeps the scroll-restoration mode on the current history entry and copies it onto an entry
  // pushed from it. 'manual' on the #what-stays entry stops Back and Forward from restoring an old scroll
  // position after the scroll above; the cleanup writes 'auto', never a value read at mount.
  it('marks the #what-stays entry manual, so Back and Forward leave the scroll to the page', () => {
    Element.prototype.scrollIntoView = vi.fn();
    mountPage('/privacy#what-stays');
    expect(window.history.scrollRestoration).toBe('manual');
  });

  it('leaves the mode alone at /privacy without the hash', () => {
    window.history.scrollRestoration = 'auto';
    mountPage('/privacy');
    expect(window.history.scrollRestoration).toBe('auto');
  });

  it('writes auto when the hash goes, manual when it comes back, and auto when the page closes', () => {
    Element.prototype.scrollIntoView = vi.fn();
    const page = mountPage('/privacy#what-stays');
    expect(window.history.scrollRestoration).toBe('manual');
    act(() => navigateTo('/privacy'));
    expect(window.history.scrollRestoration).toBe('auto');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    act(() => navigateTo('/privacy#what-stays'));
    expect(window.history.scrollRestoration).toBe('manual');
    act(() => mounted[0].root.unmount());
    expect(window.history.scrollRestoration).toBe('auto');
  });

  it('writes auto on close even when the entry arrived already manual (Forward onto a marked entry)', () => {
    Element.prototype.scrollIntoView = vi.fn();
    window.history.scrollRestoration = 'manual';
    mountPage('/privacy#what-stays');
    act(() => mounted[0].root.unmount());
    expect(window.history.scrollRestoration).toBe('auto');
  });
});

// The Home Screen advice's words, the json block of the record: decision 12 (advise, no change written), and steps
// 1 and 3 by decide-privacy-tools-words-go; written as JSON so plan 15-09's check can prove it equals the record.
// words-that-ship:start
const ADVICE_WORDS = {
  "ipad": {
    "title": "Add Sprinkles to Home Screen",
    "sentence": "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file.",
    "steps": [
      { "lead": "Export.", "text": "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." },
      { "lead": "Add to Home Screen.", "text": "Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add." },
      { "lead": "Import.", "text": "Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported." }
    ],
    "closing": "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other.",
    "clearing": "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    "narrow": "In a narrow window the bar leaves out Export and Import. Make this window wider first."
  },
  "iphone": {
    "title": "Add Sprinkles to Home Screen",
    "sentence": "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own.",
    "steps": [
      { "lead": "Add to Home Screen.", "text": "Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add." }
    ],
    "closing": null,
    "clearing": "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    "narrow": null
  }
};
// words-that-ship:end

// The advice as the page lays it out after the storage line: the titled block, an optional narrow-window
// sentence, the Steps, then the closing and clearing paragraphs, up to the next section heading.
function adviceOf(page) {
  const block = [...page.querySelectorAll('.sc-advice')].find((b) => text(b.querySelector('h3.sc-h3')) === 'Add Sprinkles to Home Screen');
  if (!block) return null;
  const after = [];
  for (let el = block.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) after.push(el);
  return { block, after, sentence: text(block.querySelector('p.sc-body')) };
}

describe('PrivacyPage Home Screen advice (OFFL-03, D-11, D-12, D-16, sketch 020)', () => {
  const stepsOf = (advice) => advice.after.find((el) => el.matches('ol.sc-steps'));
  const leadsOf = (list) => [...list.querySelectorAll('li.sc-step span.sc-step__lead')].map(text);
  const paragraphsAfterSteps = (advice) => advice.after.filter((el) => el.matches('p.sc-body')).map(text);

  it('shows on the iPad after the storage line: a titled block, Steps led "Export.", "Add to Home Screen." and "Import.", then the closing and the clearing paragraphs, in the recorded words', async () => {
    actAs(IPAD_SAFARI_TAB);
    const page = mountPage();
    await answer('refused');
    const advice = adviceOf(page);
    expect(advice, 'expected the advice block').toBeTruthy();
    const words = ADVICE_WORDS.ipad;
    expect(advice.block.tagName).toBe('DIV');
    expect(advice.sentence).toBe(words.sentence);
    // right after the storage line, which stands right after the approved paragraph
    expect(text(advice.block.previousElementSibling.querySelector('h3.sc-h3'))).toBe('Kept on this device?');
    // no narrow-window sentence at a desktop width: the Steps follow the block directly
    expect(advice.after[0].matches('ol.sc-steps')).toBe(true);
    const list = stepsOf(advice);
    expect(list.getAttribute('role')).toBe('list');
    expect(leadsOf(list)).toEqual(['Export.', 'Add to Home Screen.', 'Import.']);
    expect(leadsOf(list)).toEqual(words.steps.map((step) => step.lead));
    expect([...list.querySelectorAll('li.sc-step > p.sc-body')].map(text)).toEqual(words.steps.map((step) => `${step.lead} ${step.text}`));
    expect(paragraphsAfterSteps(advice)).toEqual([words.closing, words.clearing]);
    const last = advice.after[advice.after.length - 1];
    expect(text(last)).toBe(words.clearing);
    // the next thing is the next section heading
    expect(last.nextElementSibling.tagName).toBe('H2');
    expect(text(last.nextElementSibling)).toBe('Where it is kept');
  });

  it('shows on the iPhone with the Add to Home Screen step only: no Export and no Import, the clearing paragraph last', async () => {
    actAs(IPHONE_SAFARI_TAB);
    const page = mountPage();
    await answer('refused');
    const advice = adviceOf(page);
    expect(advice, 'expected the advice block').toBeTruthy();
    const words = ADVICE_WORDS.iphone;
    expect(advice.sentence).toBe(words.sentence);
    expect(advice.sentence).toContain('this tab keeps its own');
    const list = stepsOf(advice);
    expect(leadsOf(list)).toEqual(['Add to Home Screen.']);
    expect([...list.querySelectorAll('li.sc-step > p.sc-body')].map(text)).toEqual([`${words.steps[0].lead} ${words.steps[0].text}`]);
    expect(paragraphsAfterSteps(advice)).toEqual([words.clearing]);
    const everything = [advice.sentence, ...advice.after.map(text)].join(' ');
    expect(everything).not.toContain('Export');
    expect(everything).not.toContain('Import');
  });

  it('shows the advice while the storage answer is awaited, and the storage line joins it once it settles', async () => {
    actAs(IPAD_SAFARI_TAB);
    const page = mountPage();
    expect(adviceOf(page)).toBeTruthy();
    expect(page.querySelectorAll('.sc-advice').length).toBe(1);
    await answer('refused');
    expect(page.querySelectorAll('.sc-advice').length).toBe(2);
  });

  const absent = [
    ['the default device', null],
    ['a Safari tab on the Mac', MAC_SAFARI_TAB],
    ['the iPad in a Home Screen app', IPAD_HOME_SCREEN_APP],
    ['Chrome on iOS', CHROME_ON_IOS],
  ];
  for (const [name, device] of absent) {
    it(`shows no advice on ${name}`, async () => {
      if (device) actAs(device);
      const page = mountPage();
      await answer('refused');
      expect(adviceOf(page)).toBeNull();
      expect(text(page)).not.toContain('Add Sprinkles to Home Screen');
      expect(text(page)).not.toContain('Home Screen app is not cleared');
      expect(page.querySelectorAll('ol.sc-steps').length).toBe(1);
      expect(page.querySelectorAll('p.sc-body').length).toBe(14);
    });
  }

  it("shows the iPad's narrow-window sentence directly before the Steps below 724, and not at 724 and above", () => {
    actAs(IPAD_SAFARI_TAB);
    actNarrow(true);
    const narrowAdvice = adviceOf(mountPage());
    expect(narrowAdvice.after[0].tagName).toBe('P');
    expect(text(narrowAdvice.after[0])).toBe(ADVICE_WORDS.ipad.narrow);
    expect(narrowAdvice.after[1].matches('ol.sc-steps')).toBe(true);
    actNarrow(false);
    const widePage = mountPage();
    const wideAdvice = adviceOf(widePage);
    expect(wideAdvice.after[0].matches('ol.sc-steps')).toBe(true);
    expect(text(widePage)).not.toContain(ADVICE_WORDS.ipad.narrow);
  });

  it('never shows a narrow-window sentence on the iPhone', () => {
    actAs(IPHONE_SAFARI_TAB);
    actNarrow(true);
    const page = mountPage();
    const advice = adviceOf(page);
    expect(ADVICE_WORDS.iphone.narrow).toBeNull();
    expect(advice.after[0].matches('ol.sc-steps')).toBe(true);
    expect(text(page)).not.toContain('In a narrow window');
  });

  it('names sprinkl.es exactly twice, in the removal step, whatever the device', async () => {
    for (const device of [null, IPAD_SAFARI_TAB, IPHONE_SAFARI_TAB]) {
      if (device) actAs(device);
      const page = mountPage();
      await answer('refused');
      expect(text(page).split('sprinkl.es').length - 1).toBe(2);
      const step = [...page.querySelectorAll('li.sc-step')].find((li) => text(li.querySelector('span.sc-step__lead')) === 'Clear each device.');
      expect(text(step).split('sprinkl.es').length - 1).toBe(2);
    }
  });

  it('is plain advice, never a nag: no link, button or dialog in it, and the page still links only to Home', async () => {
    actAs(IPAD_SAFARI_TAB);
    const page = mountPage();
    await answer('refused');
    const advice = adviceOf(page);
    for (const el of [advice.block, ...advice.after]) {
      expect(el.querySelector('a, button, dialog, input')).toBeNull();
    }
    expect(page.querySelectorAll('a').length).toBe(1);
    expect(page.querySelector('a').getAttribute('href')).toBe('/');
    expect(page.querySelector('[role="dialog"], [role="alertdialog"], [role="alert"]')).toBeNull();
  });

  it('leaves the eight sections, the removal Steps, the date line and the one link to Home as they were, on the iPad', async () => {
    actAs(IPAD_SAFARI_TAB);
    const page = mountPage();
    await answer('refused');
    expect([...page.querySelectorAll('h2.sc-h2')].map(text)).toEqual([
      'What is sent',
      'When Sprinkles sends',
      'What stays on this device',
      'Where it is kept',
      'Who can read it',
      'How to remove everything',
      'What Sprinkles never does',
      'Changes',
    ]);
    const lists = page.querySelectorAll('ol.sc-steps');
    expect(lists.length).toBe(2);
    expect([...lists[1].querySelectorAll('li.sc-step span.sc-step__lead')].map(text)).toEqual([
      'End the sign-in.',
      'Delete the central copy.',
      'Clear each device.',
    ]);
    expect(text(page.querySelector('.sc-date'))).toBe('Changed 3 Dec 2026');
  });

  it('takes the focus at /privacy#what-stays on the iPad as it does elsewhere', () => {
    actAs(IPAD_SAFARI_TAB);
    Element.prototype.scrollIntoView = vi.fn();
    const page = mountPage('/privacy#what-stays');
    expect(document.activeElement).toBe(page.querySelector('h2#what-stays'));
  });
});

// Phase 16 plan 17 (D-11, review K44): read before the copy. On a device with no copy the page shows as
// built, under the panel's bar, and its Back link goes to the panel; the Home Screen advice (which talks of
// Export and Import, both out of the bar) is left out of the markup; the storage line stays.
describe('PrivacyPage before the first copy (SYNC-01, D-11, review K44)', () => {
  const noCopy = (panelAddress) => ({ central: true, joined: false, panelAddress });
  const first = (page) => page.querySelector('div.sc-read').firstElementChild;
  const adviceTitles = (page) => [...page.querySelectorAll('.sc-advice h3.sc-h3')].map(text);

  it('reads "Back" and goes to the address the panel stood on', () => {
    const link = first(mountPage('/privacy', noCopy('/notebook')));
    expect(link.classList.contains('sc-link--back')).toBe(true);
    expect(text(link)).toBe('Back');
    expect(link.getAttribute('href')).toBe('/notebook');
  });

  it('keeps the panel\'s search and hash on the way back', () => {
    expect(first(mountPage('/privacy', noCopy('/notebook?tab=1#top'))).getAttribute('href')).toBe('/notebook?tab=1#top');
  });

  it('with no panel address (opened straight at /privacy) goes to Home\'s address', () => {
    const link = first(mountPage('/privacy', noCopy(null)));
    expect(text(link)).toBe('Back');
    expect(link.getAttribute('href')).toBe('/');
  });

  it('leaves the Home Screen advice out of the markup on an iPad Safari tab, and keeps the storage line', async () => {
    actAsSafariTab();
    const page = mountPage('/privacy', noCopy('/'));
    await answer('refused');
    expect(page.textContent).not.toContain('Export. In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.');
    expect(page.textContent).not.toContain('Add Sprinkles to Home Screen');
    expect(adviceTitles(page)).toEqual(['Kept on this device?']);
  });

  it('once the copy is here, or with no provider, the page is as before: Back reads "Home" and the advice shows', async () => {
    for (const firstCopy of [{ central: true, joined: true, panelAddress: '/notebook' }, { central: false, joined: true }, null]) {
      actAsSafariTab();
      const page = mountPage('/privacy', firstCopy);
      // eslint-disable-next-line no-await-in-loop
      await answer('refused');
      expect(text(first(page))).toBe('Home');
      expect(first(page).getAttribute('href')).toBe('/');
      expect(adviceTitles(page)).toEqual(['Kept on this device?', 'Add Sprinkles to Home Screen']);
      for (const name of changedNavigator) delete navigator[name];
      changedNavigator = [];
    }
  });
});
