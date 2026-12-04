// @vitest-environment jsdom
//
// /privacy (Phase 14, POLICY-01): the policy page's structure and words, held to sketch 019 R2_Policy with
// D-22's cookie sentence and D-24's date line. jsdom, mounted through React's real render cycle inside a
// MemoryRouter. The side-by-side with the board in WebKit is 14-policy-conform.mjs; this holds the pieces.
import { describe, it, expect, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { PrivacyPage } from './PrivacyPage.jsx';

let mounted = [];

function mountPage() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/privacy']}>
        <PrivacyPage />
      </MemoryRouter>,
    );
  });
  mounted.push({ root, container });
  return container;
}

afterEach(() => {
  for (const { root, container } of mounted) {
    act(() => root.unmount());
    container.remove();
  }
  mounted = [];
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

  it('has 13 Body paragraphs', () => {
    expect(mountPage().querySelectorAll('p.sc-body').length).toBe(13);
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
