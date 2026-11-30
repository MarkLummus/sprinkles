// @vitest-environment jsdom
//
// /components (Phase 13, COMP-02, D-04, D-15): on arrival the Page title takes focus, every heading
// on the page carries tabindex -1 and is never a Tab stop, every still is inert, and no live control
// sits inside an inert stage.
import { describe, it, expect } from 'vitest';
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

describe('the /components page', () => {
  it('leaves focus on the Page title, the h1 "Components", on arrival', () => {
    const { container, unmount } = mountPage();
    const h1 = container.querySelector('h1');
    expect(h1).not.toBeNull();
    expect(h1.textContent).toBe('Components');
    // The board's Page title stills are h1s too, but sit in inert stages, out of the page's structure.
    const live = [...container.querySelectorAll('h1')].filter((heading) => heading.closest('[inert]') === null);
    expect(live).toEqual([h1]);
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
    for (const node of current) {
      if (node.hasAttribute('data-status')) {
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
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16]) {
      expect(container.querySelector(`[data-board-cell="actions-and-places/Link/${i}"]`), `Link cell ${i}`).not.toBeNull();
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
    for (const id of ['status-waiting', 'status-attention', 'status-current']) {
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
  });
});
