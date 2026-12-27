// @vitest-environment jsdom
//
// Phase 17.1 (D-03, D-09, D-11, D-15): the Shell's one notice, from a press to the act. A Shell around a small test
// page with two buttons and one form; the other window is a second instance of the editing place, over Node's real Web
// Locks and a real BroadcastChannel.
import 'fake-indexeddb/auto';
import { locks as nodeLocks } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router';
import { Shell } from './Shell.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { usePlace } from './placeContext.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PLACE = 'sprinkles-edit';
const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
const LOST = {
  draft: 'Sprinkles is now being used in another window. Your draft is kept.',
  empty: 'Sprinkles is now being used in another window.',
  typed: 'Sprinkles is now being used in another window. What you typed is still here.',
};
const NOT_KEPT = 'The other window couldn’t keep its draft. Save or cancel it there.';

let page;
let container = null;
let root = null;
let closers = [];
let originalMatchMedia;

// The test page's form: it takes the place when it is drawn, and says what a page says when it is refused or put away.
function Form({ onClose }) {
  const place = usePlace();
  useEffect(() => {
    let release = null;
    let gone = false;
    const putAway = () => {
      flushSync(onClose);
      return { kind: page.kind, again: () => page.again(), at: page.at, done: Promise.resolve() };
    };
    place.take({ putAway }).then((got) => {
      if (!got) {
        onClose();
        place.refused(() => page.again(), { pressed: true, back: () => button('Open') });
        return;
      }
      if (gone) got();
      else release = got;
    });
    return () => {
      gone = true;
      release?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p data-form="">form</p>;
}

function TestPage() {
  const place = usePlace();
  const navigate = useNavigate();
  const [message, announce] = usePageNotice();
  const [open, setOpen] = useState(false);
  const [drawn, setDrawn] = useState(0);
  const openForm = () => {
    page.opened += 1;
    setOpen(true);
  };
  const press = () => {
    const answer = place.press(openForm);
    page.openedByReturn = page.opened;
    // The moment the press has ended: now, or when the promise it answers has.
    if (answer) answer.then(() => page.onPressed());
    else page.onPressed();
    return answer;
  };
  Object.assign(page, { place, navigate, announce, press, redraw: () => setDrawn((n) => n + 1) });
  return (
    <>
      <PageNotice message={message} />
      <button key={drawn} type="button" onClick={press}>
        Open
      </button>
      <button type="button" onClick={() => place.run(() => page.act())}>
        Act
      </button>
      {open && <Form onClose={() => setOpen(false)} />}
    </>
  );
}

const pause = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

async function until(done, limit = 3000) {
  const end = Date.now() + limit;
  while (!done() && Date.now() < end) await pause(10);
  expect(done()).toBeTruthy();
}

const notice = () => container.querySelector('.sc-ask');
const words = () => notice()?.querySelector('.sc-ask__words') ?? null;
const acts = () => [...(notice()?.querySelectorAll('button') ?? [])].map((one) => one.textContent);
const button = (text) => [...container.querySelectorAll('button')].find((one) => one.textContent.trim() === text) ?? null;
const form = () => container.querySelector('[data-form]');
const region = () => container.querySelector('p.visually-hidden[aria-atomic="false"]');
const click = (element) => act(async () => element.click());
const held = async () => (await nodeLocks.query()).held.filter((lock) => lock.name === PLACE).length;

// A second window: the module again, on its own channel. `drop(message)` true loses what it says.
function otherWindow({ flush = async () => true, drop = () => false } = {}) {
  const place = createEditingPlace({ locks: () => nodeLocks });
  const channel = new BroadcastChannel(PLACE);
  const end = { onmessage: null, postMessage: (data) => drop(data) || channel.postMessage(data), close: () => channel.close() };
  channel.onmessage = (event) => end.onmessage?.(event);
  const lost = [];
  closers.push(place.connect({ channel: end, flush, onLost: (left) => lost.push(...left) }));
  const own = (release) => {
    if (release) closers.push(release);
    return release;
  };
  return {
    place,
    lost,
    takes: async (of) => own(await place.takePlace(of)),
    takesOver: async (of) => own(await place.takeOver(of)),
  };
}

// The other window with a form open, and this one aware of it.
async function formElsewhere(options) {
  const other = otherWindow(options);
  other.release = await other.takes({ putAway: () => ({ kind: 'draft', done: Promise.resolve() }) });
  await until(() => editingPlace.seemsElsewhere());
  return other;
}

async function mount() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <CatalogFixture>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/" element={<TestPage />} />
              <Route path="/other" element={<p>Elsewhere</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await until(() => !editingPlace.seemsElsewhere());
}

// A promise settled by hand.
function deferred() {
  let resolve;
  const promise = new Promise((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  page = { kind: 'draft', opened: 0, ran: 0, onPressed: () => {}, again: () => page.press(), act: () => void (page.ran += 1) };
  Object.defineProperty(navigator, 'locks', { value: nodeLocks, configurable: true });
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (media) => ({ media, matches: !media.includes('max-width'), addEventListener() {}, removeEventListener() {} });
  await mount();
});

afterEach(async () => {
  vi.useRealTimers();
  await act(async () => root.unmount());
  container.remove();
  for (const close of closers.splice(0).reverse()) close();
  window.matchMedia = originalMatchMedia;
  await vi.waitFor(async () => expect(await held()).toBe(0));
  delete navigator.locks;
});

describe('a press while another window has a form open', () => {
  it('opens nothing and asks, with Cancel and Use it here, the words focused', async () => {
    await formElsewhere();
    await click(button('Open'));
    await until(() => notice());
    expect(words().textContent).toBe(USED);
    expect(acts()).toEqual(['Cancel', 'Use it here']);
    expect(document.activeElement).toBe(words());
    expect([form(), page.opened]).toEqual([null, 0]);
    expect(container.querySelector('main').firstElementChild.className).toBe('page-status-anchor');
  });

  it('with nothing pressed the first button reads Close and focus does not move', async () => {
    await formElsewhere();
    button('Act').focus();
    await act(async () => page.place.refused(() => {}));
    expect(words().textContent).toBe(USED);
    expect(acts()).toEqual(['Close', 'Use it here']);
    expect(document.activeElement).toBe(button('Act'));
    await click(button('Close'));
    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(button('Act'));
  });

  it.each([
    ['Cancel', () => click(button('Cancel'))],
    ['Escape', () => act(async () => void words().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))],
  ])('%s puts the notice away and focus is on the button that was pressed, after a mouse press too', async (_name, away) => {
    await formElsewhere();
    // A click that moves no focus, as a mouse does in WebKit.
    await click(button('Open'));
    await until(() => notice());
    await away();
    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(button('Open'));
  });

  it('gives the focus to what `back` answers when the pressed button has been drawn anew', async () => {
    const other = otherWindow({ drop: () => true });
    await other.takes();
    await click(button('Open'));
    await until(() => notice());
    const pressed = button('Open');
    await act(async () => page.redraw());
    expect(pressed.isConnected).toBe(false);
    await click(button('Cancel'));
    expect(document.activeElement).toBe(button('Open'));
  });

  it('pressed again while the notice stands, the words are focused again', async () => {
    await formElsewhere();
    await click(button('Open'));
    await until(() => notice());
    button('Open').focus();
    await click(button('Open'));
    await until(() => document.activeElement === words());
  });

  it('draws no plain notice while it stands, and keeps it in its live region', async () => {
    await formElsewhere();
    await click(button('Open'));
    await until(() => notice());
    await act(async () => page.announce('Updated from another device.'));
    const plain = container.querySelector('.page-status');
    expect([plain.getAttribute('role'), plain.textContent]).toEqual(['status', 'Updated from another device.']);
    expect(plain.closest('[data-asks]')).toBe(container.querySelector('main'));
    await click(button('Cancel'));
    expect(container.querySelector('[data-asks]')).toBeNull();
    const rule = readFileSync(resolve(import.meta.dirname, '../styles/app.css'), 'utf8').match(/\n\[data-asks\] \.page-status \{([^}]*)\}/);
    expect(rule[1]).toContain('clip-path: inset(50%)');
  });

  it('goes by itself when the place becomes free', async () => {
    const other = await formElsewhere();
    await click(button('Open'));
    await until(() => notice());
    await pause(1100);
    expect(notice()).not.toBeNull();
    other.release();
    await until(() => !notice(), 2000);
  });
});

describe('Use it here', () => {
  it('is held until the other window has answered, then the act runs once', async () => {
    const gate = deferred();
    await formElsewhere({ flush: () => gate.promise });
    await click(button('Act'));
    await until(() => notice());
    expect(page.ran).toBe(0);
    await click(button('Use it here'));
    await pause(50);
    expect(button('Use it here').getAttribute('aria-busy')).toBe('true');
    await click(button('Use it here'));
    expect(page.ran).toBe(0);
    await act(async () => gate.resolve(true));
    await until(() => page.ran > 0);
    await pause(50);
    expect([page.ran, notice()]).toEqual([1, null]);
    await until(() => !editingPlace.seemsElsewhere());
  });

  it('refused: no act, focus back on the pressed button, and the page’s own notice says why for 5 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await formElsewhere({ flush: async () => false });
    await click(button('Act'));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => !notice());
    expect(page.ran).toBe(0);
    expect(document.activeElement).toBe(button('Act'));
    const plain = () => container.querySelectorAll('.page-status');
    expect([...plain()].map((one) => one.textContent)).toEqual([NOT_KEPT]);
    expect(container.querySelector('[data-asks]')).toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(4000));
    expect(plain()[0].textContent).toBe(NOT_KEPT);
    await act(async () => vi.advanceTimersByTimeAsync(1100));
    expect(plain()[0].textContent).toBe('');
  });

  it.each([
    ['Cancel', () => click(button('Cancel'))],
    ['a move to another page', () => act(async () => page.navigate('/other'))],
  ])('%s while the answer is out: the place is given back and nothing runs', async (_name, away) => {
    const gate = deferred();
    await formElsewhere({ flush: () => gate.promise });
    await click(button('Act'));
    await until(() => notice());
    await click(button('Use it here'));
    await pause(50);
    await away();
    expect(notice()).toBeNull();
    await act(async () => gate.resolve(true));
    await pause(300);
    expect([page.ran, await held()]).toEqual([0, 0]);
  });

  it('on an act: another window’s press works as soon as the act has ended', async () => {
    const acting = deferred();
    page.act = () => {
      page.ran += 1;
      return acting.promise;
    };
    await formElsewhere();
    await click(button('Act'));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => page.ran === 1);
    const other = otherWindow();
    expect(await other.takes()).toBeNull();
    await act(async () => acting.resolve());
    await pause(30);
    expect(await other.takes()).not.toBeNull();
  });

  it('on something that opens: the form holds the place from the moment `again` ends', async () => {
    const elsewhere = await formElsewhere();
    let waiting = 0;
    const stop = new AbortController();
    page.again = async () => {
      // Granted the moment nothing holds the place.
      nodeLocks.request(PLACE, { signal: stop.signal }, () => void (waiting += 1)).catch(() => {});
      await page.press();
    };
    await click(button('Open'));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => form());
    await pause(100);
    expect([waiting, await held()]).toEqual([0, 1]);
    expect(await elsewhere.takes()).toBeNull();
    stop.abort();
  });
});

describe('the window that lost the place', () => {
  async function openForm() {
    await click(button('Open'));
    await until(() => form());
    await pause(30);
  }

  it.each(['draft', 'empty', 'typed'])('says what its form left (%s), with Close and Use it here, and moves no focus', async (kind) => {
    page.kind = kind;
    await openForm();
    button('Act').focus();
    const other = otherWindow();
    await act(async () => void (await other.takesOver()));
    await until(() => notice());
    expect(words().textContent).toBe(LOST[kind]);
    expect(acts()).toEqual(['Close', 'Use it here']);
    expect(document.activeElement).toBe(button('Act'));
    expect(form()).toBeNull();
    expect([...region().querySelectorAll('span')].filter((span) => span.textContent === LOST[kind])).toHaveLength(1);
    await click(button('Close'));
    expect(region().textContent).not.toContain('Sprinkles');
  });

  it('takes its words, and what Use it here does, from the strongest of what its forms left', async () => {
    const ran = [];
    const left = (kind) => ({ putAway: () => ({ kind, again: () => void ran.push(kind) }) });
    for (const kind of ['empty', 'typed', 'draft']) {
      await act(async () => void (await page.place.take(left(kind))));
    }
    await pause(30);
    const other = otherWindow();
    await act(async () => void (await other.takesOver()));
    await until(() => notice());
    expect(words().textContent).toBe(LOST.typed);
    await click(button('Use it here'));
    await until(() => ran.length > 0);
    expect(ran).toEqual(['typed']);
  });

  it('Use it here brings the form back', async () => {
    await openForm();
    const other = otherWindow();
    await act(async () => void (await other.takesOver({ putAway: () => ({ kind: 'draft' }) })));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => form());
    await pause(100);
    expect([notice(), other.lost.length, await held()]).toEqual([null, 1, 1]);
  });

  it('keeps the notice on the address it belongs to, and drops it on any other', async () => {
    page.at = '/other';
    await openForm();
    const other = otherWindow();
    await act(async () => void (await other.takesOver()));
    await until(() => notice());
    await act(async () => page.navigate('/other'));
    expect(words().textContent).toBe(LOST.draft);
    await act(async () => page.navigate('/'));
    expect(notice()).toBeNull();
  });
});

describe('an act under way', () => {
  it('lets another window in only when it has ended', async () => {
    const acting = deferred();
    page.act = () => acting.promise;
    await click(button('Act'));
    await pause(30);
    const other = otherWindow();
    let answer;
    const asked = other.takesOver().then((release) => (answer = release));
    await pause(150);
    expect(answer).toBeUndefined();
    await act(async () => {
      acting.resolve();
      await asked;
    });
    expect(answer).not.toBeNull();
    expect(notice()).toBeNull();
  });
});

describe('two windows press at the same moment', () => {
  it.each([
    ['this window knows of no other', false],
    ['this window still takes the other to hold the place', true],
  ])('the form that opened is never without the place: %s', async (_name, stale) => {
    let other = null;
    if (stale) {
      other = otherWindow({ drop: (message) => message.type === 'free' });
      const release = await other.takes();
      await until(() => editingPlace.seemsElsewhere());
      release();
    } else {
      other = otherWindow();
    }
    let theirs;
    let waiting = 0;
    const stop = new AbortController();
    // A microtask after: what was asked for in the press has reached the lock manager, as it has for a second window.
    page.onPressed = () =>
      queueMicrotask(() => {
        theirs = other.takes();
        nodeLocks.request(PLACE, { signal: stop.signal }, () => void (waiting += 1)).catch(() => {});
      });
    await click(button('Open'));
    await until(() => form() && theirs);
    await pause(100);
    expect([await theirs, waiting, await held()]).toEqual([null, 0, 1]);
    expect(notice()).toBeNull();
    stop.abort();
  });
});

describe('one window', () => {
  it('runs an act with no message but held and free, and opens by press in the same task', async () => {
    const heard = [];
    const listener = new BroadcastChannel(PLACE);
    listener.onmessage = ({ data }) => heard.push(data.type);
    closers.push(() => listener.close());
    await click(button('Act'));
    await until(() => heard.includes('free'));
    expect(page.ran).toBe(1);
    await click(button('Open'));
    expect(page.openedByReturn).toBe(1);
    await until(() => heard.filter((type) => type === 'held').length === 2);
    expect(heard.filter((type) => type !== 'held' && type !== 'free')).toEqual([]);
    expect(notice()).toBeNull();
  });

  it('asks for no place while the page is going away, and again once it is back', async () => {
    await click(button('Open'));
    await vi.waitFor(async () => expect(await held()).toBe(1));
    await act(async () => void window.dispatchEvent(new Event('pagehide')));
    await act(async () => void (await nodeLocks.request(PLACE, { steal: true }, () => {})));
    await pause(30);
    expect(await held()).toBe(0);
    await act(async () => void window.dispatchEvent(new Event('pageshow')));
    await vi.waitFor(async () => expect(await held()).toBe(1));
    expect(form()).not.toBeNull();
  });

  it('looks who holds the place when the page becomes visible', async () => {
    const look = vi.spyOn(editingPlace, 'look');
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(look).toHaveBeenCalledTimes(1);
    look.mockRestore();
  });
});
