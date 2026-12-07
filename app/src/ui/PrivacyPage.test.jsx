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
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useNavigate } from 'react-router';
import { PrivacyPage } from './PrivacyPage.jsx';
import { askToKeepStorage, resetKeptAnswer } from '../offline/persistence.js';

let mounted = [];
let navigateTo = null;

function Navigator() {
  navigateTo = useNavigate();
  return null;
}

function mountPage(entry = '/privacy') {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[entry]}>
        <Navigator />
        <PrivacyPage />
      </MemoryRouter>,
    );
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
function actAsSafariTab() {
  for (const [name, value] of Object.entries(SAFARI_TAB)) {
    Object.defineProperty(navigator, name, { value, configurable: true });
    changedNavigator.push(name);
  }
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
      const blocks = page.querySelectorAll('.sc-advice');
      expect(blocks.length).toBe(1);
      const block = blocks[0];
      expect(block.tagName).toBe('DIV');
      expect(text(block.querySelector('h3.sc-h3'))).toBe('Kept on this device?');
      expect(text(block.querySelector('p.sc-body'))).toBe(words);
      const before = block.previousElementSibling;
      expect(before.tagName).toBe('P');
      expect(text(before)).toBe(APPROVED_PARAGRAPH);
      expect(text(before.previousElementSibling)).toBe('What stays on this device');
      expect(page.querySelectorAll('p.sc-body').length).toBe(14);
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
});
