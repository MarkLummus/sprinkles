// @vitest-environment jsdom
//
// /components (Phase 13, COMP-02, D-04, D-15): on arrival the Page title takes focus, every heading
// on the page carries tabindex -1 and is never a Tab stop, every still is inert, and no live control
// sits inside an inert stage.
import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { ComponentsPage } from './ComponentsPage.jsx';

function mountPage() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/components']}>
        <ComponentsPage />
      </MemoryRouter>,
    );
  });
  return {
    container,
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

// A bubbling, cancelable Escape keydown, dispatched inside act on the element given.
function pressEscape(element) {
  act(() => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  });
}

// Counts the Escape keydowns that reach document in the bubble phase; stop() removes the listener.
function countEscapesAtDocument() {
  let seen = 0;
  const listener = (event) => {
    if (event.key === 'Escape') seen += 1;
  };
  document.addEventListener('keydown', listener);
  return { count: () => seen, stop: () => document.removeEventListener('keydown', listener) };
}

describe('the /components page', () => {
  it('leaves focus on the Page title, the h1 "Components", on arrival', () => {
    const { container, unmount } = mountPage();
    const h1 = container.querySelector('h1');
    expect(h1).not.toBeNull();
    expect(h1.textContent).toBe('Components');
    // The board's Page title stills are h1s too, but sit in inert stages, out of the page's structure. The
    // live State panel and Reading layout each carry their own Page title, and are the only other live h1s.
    const live = [...container.querySelectorAll('h1')].filter((heading) => heading.closest('[inert]') === null);
    expect(live[0]).toBe(h1);
    expect(live.slice(1).map((heading) => heading.closest('[data-live]')?.getAttribute('data-live'))).toEqual(['panel-live', 'reading-live']);
    expect(document.activeElement).toBe(h1);
    unmount();
  });

  it('every heading on the page carries tabindex "-1"', () => {
    const { container, unmount } = mountPage();
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    expect(headings.length).toBeGreaterThan(4);
    for (const heading of headings) expect(heading.getAttribute('tabindex'), heading.textContent).toBe('-1');
    unmount();
  });

  it('every still stage is inert, and no live element sits inside an inert ancestor', () => {
    const { container, unmount } = mountPage();
    const stages = container.querySelectorAll('[data-board-cell]');
    expect(stages.length).toBeGreaterThan(0);
    for (const stage of stages) expect(stage.hasAttribute('inert'), stage.getAttribute('data-board-cell')).toBe(true);
    const live = container.querySelectorAll('[data-live]');
    expect(live.length).toBeGreaterThan(0);
    for (const element of live) expect(element.closest('[inert]'), element.getAttribute('data-live')).toBeNull();
    unmount();
  });

  it('the Heading section stills carry the board cells page-pieces/Heading/0 to 7', () => {
    const { container, unmount } = mountPage();
    for (let i = 0; i < 8; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/Heading/${i}"]`), `cell ${i}`).not.toBeNull();
    }
    unmount();
  });

  it('the live heading takes focus from its mover button and is not a Tab stop itself', () => {
    const { container, unmount } = mountPage();
    const heading = container.querySelector('[data-live="heading-section"]');
    const mover = container.querySelector('[data-live="heading-mover"]');
    expect(heading.tagName).toBe('H2');
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(mover.getAttribute('tabindex')).toBe('0');
    act(() => mover.click());
    expect(document.activeElement).toBe(heading);
    unmount();
  });

  it('every link on the page leads to /components itself, and the Current text links are spans with no tab stop (A11)', () => {
    const { container, unmount } = mountPage();
    const anchors = container.querySelectorAll('a');
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) expect(anchor.getAttribute('href')).toBe('/components');
    const current = container.querySelectorAll('[aria-current="page"]');
    expect(current.length).toBeGreaterThan(0);
    // A Current text link is a span with no tab stop. The Bar status item is the exception: on its own page
    // it stays a link (the board draws it so, and it leads to its page), carrying aria-current and a tab stop.
    // So is the Bar list's current row (decision 45; the board's "On the Search page" cell draws a link), and
    // only inside .sc-barlist.
    for (const node of current) {
      if (node.hasAttribute('data-status') || node.closest('.sc-barlist')) {
        expect(node.tagName).toBe('A');
        expect(node.getAttribute('tabindex')).toBe('0');
        continue;
      }
      expect(node.tagName).toBe('SPAN');
      expect(node.hasAttribute('tabindex')).toBe(false);
    }
    unmount();
  });

  it('the Link and Sheet-look stills carry their board cells, and the live links sit outside any inert stage', () => {
    const { container, unmount } = mountPage();
    for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17]) {
      expect(container.querySelector(`[data-board-cell="actions-and-places/Link/${i}"]`), `Link cell ${i}`).not.toBeNull();
    }
    // Cells 5 and 18 are the board's Hit area notes and cell 12 is the as-built ring: none is drawn.
    for (const i of [5, 12, 18]) {
      expect(container.querySelector(`[data-board-cell="actions-and-places/Link/${i}"]`), `Link cell ${i}`).toBeNull();
    }
    for (const i of [2, 3, 4, 5, 6]) {
      expect(container.querySelector(`[data-board-cell="sheet-looks/Link · Sheet look/${i}"]`), `Sheet cell ${i}`).not.toBeNull();
    }
    for (const id of ['word-clear', 'link-standalone', 'link-inline', 'link-inline-wrapped', 'link-back', 'link-sheet']) {
      expect(container.querySelectorAll(`[data-live="${id}"]`), id).toHaveLength(1);
    }
    unmount();
  });

  it('the Bar status item stills carry the board cells 0 to 22, and each live item is drawn once (the cells placed in the shell bar, 23 to 26, are not)', () => {
    const { container, unmount } = mountPage();
    const section = 'Bar status item, with its five Status marks';
    for (let i = 0; i <= 22; i += 1) {
      expect(container.querySelector(`[data-board-cell="actions-and-places/${section}/${i}"]`), `Bar status cell ${i}`).not.toBeNull();
    }
    expect(container.querySelector(`[data-board-cell="actions-and-places/${section}/23"]`)).toBeNull();
    for (const id of ['status-waiting', 'status-attention', 'status-current', 'status-second']) {
      expect(container.querySelectorAll(`[data-live="${id}"]`), id).toHaveLength(1);
    }
    unmount();
  });

  it('the live State block shows its Result line and moves focus to its Lead when Send now is pressed', () => {
    const { container, unmount } = mountPage();
    const live = container.querySelector('[data-live="state-live"]');
    expect(live).not.toBeNull();
    expect(live.closest('[inert]')).toBeNull();
    expect(live.querySelector('.sc-result')).toBeNull();
    const send = live.querySelector('button');
    expect(send.textContent).toBe('Send now');
    act(() => send.click());
    const result = live.querySelector('.sc-result');
    expect(result).not.toBeNull();
    expect(result.textContent).toBe('No connection. Changes stay on this device.');
    expect(document.activeElement).toBe(live.querySelector('.sc-lead'));
    expect(document.activeElement.textContent).toBe('Offline');
    unmount();
  });

  it('the State block and Result line stills carry the board cells 0 to 7 and 0 to 5', () => {
    const { container, unmount } = mountPage();
    for (let i = 0; i < 8; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/State block/${i}"]`), `State block cell ${i}`).not.toBeNull();
    }
    for (let i = 0; i < 6; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/Result line/${i}"]`), `Result line cell ${i}`).not.toBeNull();
    }
    unmount();
  });
  it('the In-place choice and Entry row stills carry the board cells 0 to 3 and 0 to 2', () => {
    const { container, unmount } = mountPage();
    for (let i = 0; i < 4; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/In-place choice/${i}"]`), `In-place choice cell ${i}`).not.toBeNull();
    }
    for (let i = 0; i < 3; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/Entry row/${i}"]`), `Entry row cell ${i}`).not.toBeNull();
    }
    // Cell 3 is the board's Hit areas note: not drawn.
    expect(container.querySelector('[data-board-cell="page-pieces/Entry row/3"]'), 'Entry row cell 3').toBeNull();
    unmount();
  });

  it('the Entry row board\'s Without action cell keeps each row\'s Open link and has no Clear', () => {
    const { container, unmount } = mountPage();
    const cell = container.querySelector('[data-board-cell="page-pieces/Entry row/2"]');
    expect(cell.querySelectorAll('li.sc-entry')).toHaveLength(2);
    expect([...cell.querySelectorAll('a.sc-link')].map((link) => link.textContent)).toEqual(['Open batch', 'Open version']);
    expect(cell.querySelector('button')).toBeNull();
    unmount();
  });

  it('the In-place choice cells with warnings lead each line with the caller\'s own mark (attention, then offline)', () => {
    const { container, unmount } = mountPage();
    const two = container.querySelector('[data-board-cell="page-pieces/In-place choice/3"]');
    const lines = two.querySelectorAll('p.sc-choice__warn');
    expect(lines).toHaveLength(2);
    expect(lines[0].querySelector('circle').getAttribute('r')).toBe('1.2');
    expect(lines[1].querySelector('line')).not.toBeNull();
    const one = container.querySelector('[data-board-cell="page-pieces/In-place choice/2"]');
    expect(one.querySelectorAll('p.sc-choice__warn')).toHaveLength(1);
    const none = container.querySelector('[data-board-cell="page-pieces/In-place choice/1"]');
    expect(none.querySelector('.sc-choice__warn')).toBeNull();
    const closed = container.querySelector('[data-board-cell="page-pieces/In-place choice/0"]');
    expect(closed.querySelector('.sc-choice')).toBeNull();
    // A still never takes real focus on mount.
    expect(document.activeElement).toBe(container.querySelector('h1'));
    unmount();
  });

  it('the live In-place choice opens under Sign out with focus on its question, and Cancel closes it with focus back on Sign out', () => {
    const { container, unmount } = mountPage();
    const live = container.querySelector('[data-live="choice-live"]');
    expect(live).not.toBeNull();
    expect(live.closest('[inert]')).toBeNull();
    expect(live.querySelector('.sc-choice')).toBeNull();
    const signOut = [...live.querySelectorAll('button')].find((button) => button.textContent === 'Sign out');
    expect(signOut).toBeDefined();
    act(() => signOut.click());
    const choice = live.querySelector('.sc-choice');
    expect(choice).not.toBeNull();
    expect(document.activeElement).toBe(choice.querySelector('.sc-h3'));
    const buttons = [...choice.querySelectorAll('.sc-acts button')];
    expect(buttons[0].textContent).toBe('Cancel');
    act(() => buttons[0].click());
    expect(live.querySelector('.sc-choice')).toBeNull();
    expect(document.activeElement).toBe(signOut);
    unmount();
  });

  it('the live In-place choice closes the same way from its other two Buttons, signing nothing out', () => {
    const { container, unmount } = mountPage();
    const live = container.querySelector('[data-live="choice-live"]');
    const signOut = [...live.querySelectorAll('button')].find((button) => button.textContent === 'Sign out');
    for (const index of [1, 2]) {
      act(() => signOut.click());
      const buttons = [...live.querySelectorAll('.sc-choice .sc-acts button')];
      expect(buttons).toHaveLength(3);
      act(() => buttons[index].click());
      expect(live.querySelector('.sc-choice')).toBeNull();
      expect(document.activeElement).toBe(signOut);
    }
    unmount();
  });

  it('Escape on the live In-place choice\'s question closes it with focus back on Sign out, and goes no further', () => {
    const { container, unmount } = mountPage();
    const live = container.querySelector('[data-live="choice-live"]');
    const signOut = [...live.querySelectorAll('button')].find((button) => button.textContent === 'Sign out');
    const escapes = countEscapesAtDocument();
    act(() => signOut.click());
    const question = live.querySelector('.sc-choice .sc-h3');
    expect(document.activeElement).toBe(question);
    pressEscape(question);
    expect(live.querySelector('.sc-choice')).toBeNull();
    expect(document.activeElement).toBe(signOut);
    expect(escapes.count()).toBe(0);
    escapes.stop();
    unmount();
  });

  it('Escape on each of the live In-place choice\'s Buttons closes it with focus back on Sign out', () => {
    const { container, unmount } = mountPage();
    const live = container.querySelector('[data-live="choice-live"]');
    const signOut = [...live.querySelectorAll('button')].find((button) => button.textContent === 'Sign out');
    const escapes = countEscapesAtDocument();
    for (const index of [0, 1, 2]) {
      act(() => signOut.click());
      const button = [...live.querySelectorAll('.sc-choice .sc-acts button')][index];
      act(() => button.focus());
      pressEscape(button);
      expect(live.querySelector('.sc-choice')).toBeNull();
      expect(document.activeElement).toBe(signOut);
    }
    expect(escapes.count()).toBe(0);
    escapes.stop();
    unmount();
  });

  it('the In-place choice stills do not react to Escape', () => {
    const { container, unmount } = mountPage();
    const escapes = countEscapesAtDocument();
    const focusBefore = document.activeElement;
    for (const i of [1, 2, 3]) {
      const cell = container.querySelector(`[data-board-cell="page-pieces/In-place choice/${i}"]`);
      pressEscape(cell.querySelector('.sc-choice .sc-h3'));
      expect(container.querySelector(`[data-board-cell="page-pieces/In-place choice/${i}"] .sc-choice`)).not.toBeNull();
    }
    expect(escapes.count()).toBe(3);
    expect(document.activeElement).toBe(focusBefore);
    expect(document.activeElement).toBe(container.querySelector('h1'));
    escapes.stop();
    unmount();
  });

  it('the State panel, Page notice and Reading layout stills carry the board cells 0 to 3, 0 to 2 and 0', () => {
    const { container, unmount } = mountPage();
    for (let i = 0; i < 4; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/State panel/${i}"]`), `State panel cell ${i}`).not.toBeNull();
    }
    for (let i = 0; i < 3; i += 1) {
      expect(container.querySelector(`[data-board-cell="page-pieces/Page notice · as built/${i}"]`), `Page notice cell ${i}`).not.toBeNull();
    }
    expect(container.querySelector('[data-board-cell="page-pieces/Reading layout/0"]')).not.toBeNull();
    unmount();
  });

  it('draws the State panel variants with the board\'s words, the count only on the working one', () => {
    const { container, unmount } = mountPage();
    const cell = (i) => container.querySelector(`[data-board-cell="page-pieces/State panel/${i}"]`);
    expect(cell(0).querySelector('.sc-count').textContent).toBe('120 of 340');
    expect(cell(0).querySelector('.sc-acts a.sc-link').textContent).toBe('Privacy and network policy');
    expect(cell(1).querySelector('.sc-count')).toBeNull();
    expect(cell(1).querySelector('.sc-acts button').textContent).toBe('Start');
    expect([...cell(2).querySelectorAll('.sc-acts > *')].map((node) => node.textContent)).toEqual(['Try again', 'Privacy and network policy']);
    expect(cell(3).querySelector('.sc-h1').textContent).toBe('Signed out');
    expect(cell(3).querySelector('.sc-acts button').textContent).toBe('Sign in');
    unmount();
  });

  it("draws the State panel's fifth variant (sketch 018 decision 46) beside the other four: round-4-no-page-panel cells 1 to 3, the board's words, one link and no count or button; cell 0 is not drawn", () => {
    const { container, unmount } = mountPage();
    const stem = 'round-4-no-page-panel/46 · State panel, a fifth variant: no page at this address · proposed';
    const cell = (i) => container.querySelector(`[data-board-cell="${stem}/${i}"]`);
    expect(cell(0)).toBeNull();
    const states = { 1: null, 2: 'pressed', 3: 'focus' };
    for (const i of [1, 2, 3]) {
      const still = cell(i);
      expect(still, `cell ${i}`).not.toBeNull();
      expect(still.closest('[data-board-sec]').getAttribute('data-board-sec')).toBe('State panel');
      expect(still.querySelector('.sc-panel .sc-h1').textContent).toBe('Page not found');
      expect(still.querySelector('.sc-body').textContent).toBe('Sprinkles has no page at this address.');
      const acts = still.querySelector('.sc-acts');
      expect(acts.children).toHaveLength(1);
      const link = acts.children[0];
      expect(link.tagName).toBe('A');
      expect(link.classList.contains('sc-link')).toBe(true);
      expect(link.textContent).toBe('Home');
      expect(link.getAttribute('data-state')).toBe(states[i]);
      expect(still.querySelector('.sc-count')).toBeNull();
      expect(still.querySelector('button')).toBeNull();
    }
    unmount();
  });

  it('draws the Reading layout with its back link, title, date line and the policy\'s nine section headings', () => {
    const { container, unmount } = mountPage();
    const read = container.querySelector('[data-board-cell="page-pieces/Reading layout/0"] .sc-read');
    expect(read.firstElementChild.className).toContain('sc-link--back');
    expect(read.querySelector('.sc-h1').textContent).toBe('Privacy and network policy');
    expect(read.querySelector('.sc-date').textContent).toBe('Changed 29 Nov 2026');
    expect([...read.querySelectorAll('.sc-h2')].map((heading) => heading.textContent)).toEqual([
      'What is sent',
      'Where it is kept',
      'Who can read it',
      'What stays on this device',
      'When Sprinkles connects',
      'What Sprinkles never does',
      'How to remove everything',
      'Lost device',
      'Changes to this policy',
    ]);
    expect(read.querySelector('.sc-section')).toBeNull();
    unmount();
  });

  it('draws the Reading layout amendment: Steps with leads, Steps without, and the title at rest, each under its board tag', () => {
    const { container, unmount } = mountPage();
    const key = (i) => `page-pieces/Reading layout · amendment, approved by Mark 2026-11-30/${i}`;
    const cell = (i) => container.querySelector(`[data-board-cell="${key(i)}"]`);
    const tag = (i) => cell(i).closest('.cp-cell').querySelector('.cp-tag').textContent;

    expect(tag(2)).toBe('Steps, each led by its name');
    expect([...cell(2).querySelectorAll('li.sc-step')]).toHaveLength(3);
    expect([...cell(2).querySelectorAll('.sc-step__lead')].map((lead) => lead.textContent)).toEqual([
      'End the sign-in.',
      'Delete the central copy.',
      'Clear each device.',
    ]);

    expect(tag(3)).toBe('Steps without a lead');
    expect([...cell(3).querySelectorAll('li.sc-step')]).toHaveLength(3);
    expect(cell(3).querySelector('.sc-step__lead')).toBeNull();

    expect(tag(8)).toBe('At rest');
    expect(cell(8).querySelectorAll('.sc-h1')).toHaveLength(1);
    expect(cell(8).querySelector('.sc-h1').textContent).toBe('Privacy and network policy');
    expect(cell(8).querySelector('.sc-date').textContent).toBe('Changed 30 Nov 2026');
    expect(cell(8).querySelector('a')).toBeNull();
    unmount();
  });

  it('the live State panel and Reading layout sit outside any inert stage; the live Back link is a Tab stop', () => {
    const { container, unmount } = mountPage();
    const panel = container.querySelector('[data-live="panel-live"]');
    const reading = container.querySelector('[data-live="reading-live"]');
    expect(panel.closest('[inert]')).toBeNull();
    expect(reading.closest('[inert]')).toBeNull();
    expect(panel.querySelector('.sc-h1').textContent).toBe("Couldn't finish");
    expect(reading.querySelector('a.sc-link--back').getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('draws the notice stills through the built PageNotice, and the live notice speaks the sample line, then is empty again after five seconds', () => {
    vi.useFakeTimers();
    const { container, unmount } = mountPage();
    const still = container.querySelector('[data-board-cell="page-pieces/Page notice · as built/0"]');
    expect(still.querySelector('.page-status-anchor > p.page-status[role="status"]').textContent).toBe('Batch saved.');
    const live = [...container.querySelectorAll('.page-status')].filter((node) => node.closest('[inert]') === null);
    expect(live).toHaveLength(1);
    expect(live[0].textContent).toBe('');
    // The notice sits before the page's own root, never inside it.
    expect(live[0].closest('.cp-page')).toBeNull();
    const trigger = container.querySelector('[data-live="notice-live"]');
    expect(trigger.tagName).toBe('BUTTON');
    act(() => trigger.click());
    expect(live[0].textContent).toBe('Batch saved.');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(live[0].textContent).toBe('');
    unmount();
    vi.useRealTimers();
  });

  it('draws the notice with buttons after the built notice: at rest, with focus on Use it here, and with Use it here held', () => {
    const { container, unmount } = mountPage();
    const section = container.querySelector('[data-board-sec="Page notice · with buttons"]');
    expect(section.previousElementSibling.getAttribute('data-board-sec')).toBe('Page notice · as built');
    const stills = [0, 1, 2].map((i) => section.querySelector(`[data-board-cell="page-pieces/Page notice · with buttons/${i}"]`));
    const buttons = stills.map((still) => [...still.querySelectorAll('.cp-ask-still > .sc-ask > .sc-ask__acts > button')]);
    for (const [i, still] of stills.entries()) {
      expect(still.querySelector('.sc-ask__words').textContent).toBe('Sprinkles is being used in another window. What is typed there is kept.');
      expect(buttons[i].map((button) => button.textContent)).toEqual(['Cancel', 'Use it here']);
      expect(buttons[i][0].classList.contains('sc-link--word')).toBe(true);
      expect(buttons[i][1].classList.contains('sc-btn')).toBe(true);
    }
    expect(buttons.map(([, use]) => use.getAttribute('data-state'))).toEqual([null, 'focus', null]);
    expect(buttons.map(([, use]) => use.getAttribute('aria-busy'))).toEqual([null, null, 'true']);
    // A still never takes real focus on mount.
    expect(document.activeElement).toBe(container.querySelector('h1'));
    unmount();
  });

  it('the live announcer button writes the polite form region, which clears itself after five seconds', () => {
    vi.useFakeTimers();
    const { container, unmount } = mountPage();
    const trigger = container.querySelector('[data-live="announcer-live"]');
    expect(trigger.tagName).toBe('BUTTON');
    const region = trigger.closest('.cp-cell').querySelector('p.visually-hidden[role="status"][aria-live="polite"]');
    expect(region).not.toBeNull();
    expect(region.textContent).toBe('');
    act(() => trigger.click());
    expect(region.textContent).toBe('3 changes waiting');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(region.textContent).toBe('');
    unmount();
    vi.useRealTimers();
  });

  describe('the live Entry rows', () => {
    const linkOf = (row) => row.querySelector('a.sc-link');
    const clearOf = (row) => row.querySelector('button.sc-link--word');

    it('Clear on the first row leaves four rows and moves focus to the next row\'s link', () => {
      const { container, unmount } = mountPage();
      const live = container.querySelector('[data-live="entries-live"]');
      expect(live.closest('[inert]')).toBeNull();
      const rows = live.querySelectorAll('li.sc-entry');
      expect(rows).toHaveLength(5);
      const secondLink = linkOf(rows[1]);
      act(() => clearOf(rows[0]).click());
      const after = live.querySelectorAll('li.sc-entry');
      expect(after).toHaveLength(4);
      expect(after[0].querySelector('.sc-entry__what').textContent).toBe('Pineapple, version 2');
      expect(document.activeElement).toBe(linkOf(after[0]));
      expect(document.activeElement.textContent).toBe(secondLink.textContent);
      unmount();
    });

    it('Clear on the last row moves focus to the link of the row before it', () => {
      const { container, unmount } = mountPage();
      const live = container.querySelector('[data-live="entries-live"]');
      const rows = live.querySelectorAll('li.sc-entry');
      act(() => clearOf(rows[4]).click());
      const after = live.querySelectorAll('li.sc-entry');
      expect(after).toHaveLength(4);
      expect(document.activeElement).toBe(linkOf(after[3]));
      expect(document.activeElement.closest('li').querySelector('.sc-entry__what').textContent).toBe('Batch 2 Nov, Olive Oil Ice Cream, circulator');
      unmount();
    });

    it('clearing every row leaves focus on the Entry row section\'s block heading', () => {
      const { container, unmount } = mountPage();
      const live = container.querySelector('[data-live="entries-live"]');
      for (let left = 5; left > 0; left -= 1) {
        expect(live.querySelectorAll('li.sc-entry')).toHaveLength(left);
        act(() => clearOf(live.querySelector('li.sc-entry')).click());
      }
      expect(live.querySelectorAll('li.sc-entry')).toHaveLength(0);
      const heading = container.querySelector('[data-board-sec="Entry row"] > .sc-h3');
      expect(heading.textContent).toBe('Entry row');
      expect(document.activeElement).toBe(heading);
      unmount();
    });

    // An engine gives a click from a mouse or a finger a detail of 1 or more, and a click from Enter or
    // Space a detail of 0. jsdom's element.click() fires detail 0, so the three tests above model keyboard
    // presses and stay as they are. The tests below model the pointer (quick 261130-l60, audit N1; narrowed
    // to 350 ms and 22 px in quick 261130-r3z).
    const press = (element, detail, x = 0, y = 0) => {
      act(() => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: x, clientY: y }));
      });
    };
    const rowsOf = (container) => container.querySelectorAll('[data-live="entries-live"] li.sc-entry');
    const whatOf = (row) => row.querySelector('.sc-entry__what').textContent;

    it('a double press on Clear (detail 1, then detail 2 at once) clears one row, not two', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      press(clearOf(rowsOf(container)[0]), 1);
      press(clearOf(rowsOf(container)[0]), 2);
      const after = rowsOf(container);
      expect(after).toHaveLength(4);
      expect(whatOf(after[0])).toBe('Pineapple, version 2');
      expect(document.activeElement).toBe(linkOf(after[0]));
      unmount();
      vi.useRealTimers();
    });

    it('two pointer presses 150 ms apart, each with detail 1, clear one row, not two', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      press(clearOf(rowsOf(container)[0]), 1);
      act(() => {
        vi.advanceTimersByTime(150);
      });
      press(clearOf(rowsOf(container)[0]), 1);
      const after = rowsOf(container);
      expect(after).toHaveLength(4);
      expect(whatOf(after[0])).toBe('Pineapple, version 2');
      expect(document.activeElement).toBe(linkOf(after[0]));
      unmount();
      vi.useRealTimers();
    });

    it('two pointer presses more than 350 ms apart clear one row each, and focus moves on', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      const before = performance.now();
      press(clearOf(rowsOf(container)[0]), 1);
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(performance.now() - before).toBeGreaterThanOrEqual(600);
      press(clearOf(rowsOf(container)[0]), 1);
      const after = rowsOf(container);
      expect(after).toHaveLength(3);
      expect(whatOf(after[0])).toBe('Batch 9 Nov, Mexican Chocolate');
      expect(document.activeElement).toBe(linkOf(after[0]));
      unmount();
      vi.useRealTimers();
    });

    it('keyboard presses (detail 0) are never held: two at once clear one row each', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      const secondLink = linkOf(rowsOf(container)[1]);
      press(clearOf(rowsOf(container)[0]), 0);
      expect(document.activeElement).toBe(secondLink);
      // The Tab between the two Enters is walked in WebKit (the probe's keyboard case and 13-tab-walk.mjs's
      // clear step), because jsdom cannot Tab.
      press(clearOf(rowsOf(container)[0]), 0);
      const after = rowsOf(container);
      expect(after).toHaveLength(3);
      expect(document.activeElement).toBe(linkOf(after[0]));
      expect(whatOf(after[0])).toBe('Batch 9 Nov, Mexican Chocolate');
      unmount();
      vi.useRealTimers();
    });

    // quick 261130-r3z, Mark's List bug-p13-entry-list-hold-swallows-quick-presses: jsdom has no layout, so
    // each press carries the point a finger would, and Entry rows are 70 px apart at 1366.
    it('P5: a press on another row\'s Clear 250 ms later, 70 px below, clears its row', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      press(clearOf(rowsOf(container)[0]), 1, 1200, 400);
      act(() => {
        vi.advanceTimersByTime(250);
      });
      press(clearOf(rowsOf(container)[1]), 1, 1200, 470);
      const after = rowsOf(container);
      expect(after).toHaveLength(3);
      expect([...after].map(whatOf)).toEqual([
        'Pineapple, version 2',
        'Batch 2 Nov, Olive Oil Ice Cream, circulator',
        'Coconut, version 2',
      ]);
      expect(document.activeElement).toBe(linkOf(after[1]));
      unmount();
      vi.useRealTimers();
    });

    it('P6: five presses at one point, 400 ms apart, clear five rows', () => {
      vi.useFakeTimers();
      const { container, unmount } = mountPage();
      for (let i = 0; i < 5; i += 1) {
        press(clearOf(rowsOf(container)[0]), 1, 1200, 400);
        act(() => {
          vi.advanceTimersByTime(400);
        });
      }
      expect(rowsOf(container)).toHaveLength(0);
      const heading = container.querySelector('[data-board-sec="Entry row"] > .sc-h3');
      expect(document.activeElement).toBe(heading);
      unmount();
      vi.useRealTimers();
    });
  });
});
