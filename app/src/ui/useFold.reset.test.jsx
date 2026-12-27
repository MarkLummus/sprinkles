// @vitest-environment jsdom
//
// useFold's own rule (useBelowDesktop.js, quick 261226-tit): a section the maker has not opened or closed follows its
// width's default; once he has, it stays as he left it over every change of that default. Nothing is stored.
// The file keeps its old name (WR-02 of the 03.5 review, when the rule was a reset): other files' comments cite it.
//
// jsdom, because the choice lives in React state across renders, which renderToStaticMarkup cannot show. The default is
// varied directly, as a width crossing does, not through matchMedia (useBelowDesktop.test.js covers that plumbing).
import { describe, it, expect, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { useFold } from './useBelowDesktop.js';
import { BatchRow } from './BatchRow.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let current = null;

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  act(() => root.render(element));
  return current;
}

afterEach(() => {
  if (!current) return;
  act(() => current.root.unmount());
  current.container.remove();
  current = null;
});

describe('useFold', () => {
  const state = {};
  function Harness({ openByDefault }) {
    [state.open, state.toggle] = useFold(openByDefault);
    return null;
  }
  const at = (openByDefault) => {
    act(() => current.root.render(<Harness openByDefault={openByDefault} />));
    return state.open;
  };
  const start = (openByDefault) => mount(<Harness openByDefault={openByDefault} />);
  const press = () => act(() => state.toggle());

  it('untouched: it follows the default at every change, both ways', () => {
    start(true);
    expect([state.open, at(false), at(true), at(false)]).toEqual([true, false, true, false]);
  });

  it('closed at an open default: closed while the default goes false and true again', () => {
    start(true);
    press();
    expect([state.open, at(true), at(false), at(true)]).toEqual([false, false, false, false]);
  });

  it('opened at a closed default: open while the default goes true and false again', () => {
    start(false);
    press();
    expect([state.open, at(true), at(false)]).toEqual([true, true, true]);
  });

  it('a second press puts it back the other way', () => {
    start(true);
    press();
    press();
    expect([state.open, at(false)]).toEqual([true, true]);
  });
});

describe('the Tasting fold of the batch row', () => {
  const noop = () => {};
  const draft = {
    churnDate: '2026-08-02',
    asMade: {},
    stepChanges: {},
    outOfMachineTempC: '',
    churnDurationMinutes: '',
    exitConsistency: '',
    airiness: '',
    atDraw: '',
    atTheMachine: '',
    ingredientNotes: '',
    nextTimeNote: '',
    tastingOpen: false,
    tastedDate: '',
    temperingMinutes: '',
    tastingTempC: '',
    marks: {},
    note: '',
    defects: [],
    declaredDefects: [],
    fromFreezer: '',
    meltTestG: '',
    meltStyle: '',
  };

  const row = (props) => (
    <MemoryRouter>
      <BatchRow
        version={oliveOilVersion}
        catalog={SEED_CATALOG}
        batches={[augustSecondBatch]}
        openBatch={augustSecondBatch}
        fieldErrors={{}}
        onChangeRecordField={noop}
        onChangeSegment={noop}
        onChangeRecordMark={noop}
        onClearAxisMark={noop}
        onChangeDefect={noop}
        onToggleDeclaredDefect={noop}
        onRemoveTasting={noop}
        onUndoRemove={noop}
        onAddTasting={noop}
        onStartAmending={noop}
        onCancelRecording={noop}
        onSaveBatch={noop}
        onStartRecording={noop}
        {...props}
      />
    </MemoryRouter>
  );

  it('closed, then a Correct opened and cancelled: still closed', () => {
    const reading = { mode: 'reading', openPen: null, draft: null };
    const { container, root } = mount(row(reading));
    const fold = () => container.querySelector('button[aria-controls="fold-tasting"]');
    act(() => fold().click());
    expect(fold().getAttribute('aria-expanded')).toBe('false');
    act(() => root.render(row({ mode: 'recording', openPen: 'amend', draft })));
    act(() => root.render(row(reading)));
    expect(fold().getAttribute('aria-expanded')).toBe('false');
  });
});
