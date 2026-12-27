// /this-device (Phase 16, STORE-04, D-08; Phase 17, SYNC-05): the page the bar's status item leads to, as sketch
// 021's R4_Page draws it (this-device-page.html, couldnt-check.html). A Reading layout with no date line: the
// Page title, then the State block. A page new in v2.1, so every heading, block and button is a library piece
// (COMP-01).
//
// Under the block, "Drafts in this browser" lists every draft kept here (261225-041, board TR_Drafts), one row per
// keptDrafts row, with keptRowWords' lines and Go to draft to the page that draft has. It reads this browser only, so
// it stands in every state of the page, the plain build included, and is left out with no draft kept. It reads again
// when a draft changes (in this window or another), when the store changes and when the page becomes visible.
//
// An Import that something holds back comes here with the route state { importing: true } (261225-041, board
// TR_Import), and from 724 up the same section is "Before importing": its heading takes focus, each row says what to
// do, and the changes not sent are its last row, with Send now or Sign in again. When nothing is left it says so once
// and offers Import, the Shell's own press. Leaving the page ends it, and so does a good Import.
//
// While the device is behind, the State block is Phase 16's: the attention mark, the lead "Update needed", one
// line of detail, and Update when a new build is waiting. Update is the Shell's one Update (useShellUpdate,
// review K53), so it reads Updating together with the bar's and a refusal is said once, in the page notice.
//
// On a joined device that is not behind the block is what pageBlock (src/domain/syncState.js) answers for the
// state the bar shows, and its button is the one the board draws for that state: Send now in every state but
// Couldn't check, where it reads Check now, filled (sketch 021 decisions 15 to 17). The page writes none of
// these words itself. The button is the same press whatever it reads: run('send-now'). While the run lasts past
// SENDING_DELAY_MS the block reads Sending. When the run ends the Result line answers (resultLine of the
// engine's lastResult: what was sent, however the run ended), the State block's Lead takes focus and the
// page's own notice says the Result line's words once (K59), unseen: a press's answer is seen in the Result line
// only and draws no card (decide-sync-press-answer-shown-twice, Mark 2026-12-21). On a device that has never
// sent, a press answered with nothing to send also leaves the block's line out while that Result line stands
// (decide-sync-nothing-to-send-three-times, Mark 2026-12-21). What is not a press's answer, the sign-in refusal or
// a message from the Shell, still draws the card. The Result line stands
// only while the block's Lead is the one the press ended in: when the state changes it leaves, and it does not come
// back when that Lead returns. That block stands only
// once the device state is known (the open-time check has answered and the counts are read); before that, and in
// a build without the central store, the page shows the Page title only. The title takes focus on arrival
// (sketch 018 decision 30).
//
// Under the drafts, To look at lists what sync set aside for the maker, one entry per lookAtEntries row as the
// store answers them (newest first): entryWords' two lines, Open to the record that won (none for a record that is
// not on this device) and Clear, which puts the entry away and deletes nothing (D-05, D-07, D-08). A Clear moves
// focus to the next row's first link, the previous row's when the row was the last of several, and to the State
// block's Lead when the last entry goes and the section with it (the library's rule, ComponentsPieces.jsx). A row
// that leaves without a press here, with the focus in it, passes it on the same way. A change a kept draft holds
// back (sync.held, the list the bar counts) is said in that draft's row. Under To look at, "Not shown yet" lists
// the rest, held by a form with no draft, each with Go to draft to the page that holds it, no Clear (sketch 021
// decisions 19 to 22, change-held-behind-draft.html). The foot is the link to the policy page. The board's Sign-in
// section with Sign out is not built: Sign out is Phase 18's. Below 724 a device that is behind says where Update
// shows and offers the page's own Update once a build waits (D-16, this-device-under-724.html).
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { repository } from '../store/repository.js';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { StateBlock } from './library/StateBlock.jsx';
import { Button } from './library/Button.jsx';
import { Body } from './library/Body.jsx';
import { Actions } from './library/Actions.jsx';
import { Section } from './library/Heading.jsx';
import { EntryList, EntryRow } from './library/EntryRow.jsx';
import { TextLink } from './library/TextLink.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { usePlace } from './placeContext.js';
import { ShellImportContext, useImportHolds, useOnline, useShellUpdate } from './shellUpdate.js';
import { useBelow724 } from './useBelowDesktop.js';
import { entryWords, heldWords, pageBlock, resultLine, unsentRowWords } from '../domain/syncState.js';
import { keptRowWords } from './draftNotice.js';
import { editPath, notebookPath } from './notebookPaths.js';

// The board's words, character for character.
const DETAIL_WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const DETAIL_WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';
// Below 724 the bar has no Update and there is no Export (D-16, Mark's pick of 2026-12-15).
const DETAIL_WITH_BUILD_NARROW =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read.';
const DETAIL_WITHOUT_BUILD_NARROW =
  'This device has an older Sprinkles. Update shows here when it is ready. You can still read.';
const POLICY_LINK = 'Privacy and network policy';
const IMPORT_CLEAR = 'Nothing is in the way now.';
// What a Sign in again press says when a kept draft could not be written, so the page did not leave (K57). The
// sentence of the Update press's refusal (UPDATE_REFUSED_STATUS in Shell.jsx) with "signing in" for "updating".
export const SIGNIN_REFUSED_STATUS = 'This version is open in another tab. Save or cancel it there before signing in.';

// The route of the record an entry names: the batch, else the version, else the recipe; none when this device
// does not hold the record. Ids are stored text, so each is encoded as one path segment.
function openPath(route) {
  if (!route?.recipeId) return null;
  const base = `/notebook/${encodeURIComponent(route.recipeId)}`;
  if (!route.versionId) return base;
  const version = `${base}/${encodeURIComponent(route.versionId)}`;
  return route.batchId ? `${version}/batch/${encodeURIComponent(route.batchId)}` : version;
}

// The page whose draft holds a held record: a plan or record draft its version's page, an amend draft its batch's page,
// an edit draft the Edit route of its version, and a hold with no draft (a pen with nothing typed, a Rename form,
// another tab's pen) the recipe's page. None when this device does not hold the record's recipe.
function draftPath(entry) {
  const recipeId = entry.route?.recipeId;
  if (!recipeId) return null;
  const { kind, versionId, amendingBatchId } = entry.holder ?? {};
  if (kind === 'pen' || !versionId) return openPath({ recipeId });
  if (kind === 'edit') return editPath(recipeId, versionId);
  if (kind === 'amend' && typeof amendingBatchId === 'string') return notebookPath(recipeId, versionId, amendingBatchId);
  return notebookPath(recipeId, versionId);
}

// The page a kept draft has: a creation's editor, an Edit that fits its editor, a correction of a stored batch that
// batch's page, and every other (an Edit that no longer fits included) its version's page, where its words are.
function keptPath(row) {
  if (row.kind === 'create') return '/notebook/new';
  if (row.kind === 'edit' && row.fits && row.route?.recipeId) return editPath(row.route.recipeId, row.route.versionId);
  return openPath(row.route);
}

// A held record whose holder is a draft, not an open pen with nothing kept.
const heldByDraft = (entry) => Boolean(entry.holder?.versionId) && entry.holder.kind !== 'pen';

const rowId = (entry) => `${entry.source}:${entry.key}`;

export function ThisDevicePage() {
  const titleRef = useRef(null);
  const leadRef = useRef(null);
  const { behind, waiting, known, sync, run, signIn } = useDeviceState();
  const update = useShellUpdate();
  const below724 = useBelow724();
  const location = useLocation();
  // Below 724 there is no Import, so the section is the everyday one.
  const importing = location.state?.importing === true && !below724;
  const pressImport = useContext(ShellImportContext);
  const online = useOnline();
  const [notice, announce] = usePageNotice();
  const [result, setResult] = useState(null);
  const [unseenLine, setUnseenLine] = useState(null);
  const [ended, setEnded] = useState(0);
  const pressingRef = useRef(false);
  const [entries, setEntries] = useState([]);
  // The list as it is now, for a Clear that runs after its press.
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const place = usePlace();
  const nextFocusRef = useRef(null);
  const syncShown = !behind && known && Boolean(sync);
  const held = syncShown && Array.isArray(sync?.held) ? sync.held : [];
  // The kept drafts and the number of unsent changes, each null until it has been read. A read that fails keeps what
  // was read before, or counts none, so a held change falls back to Not shown yet.
  const [drafts, setDrafts] = useState(null);
  const [unsent, setUnsent] = useState(null);
  useImportHolds(
    repository,
    (read, count) => {
      setDrafts((before) => read ?? before ?? []);
      setUnsent((before) => count ?? before ?? 0);
    },
    waiting,
  );
  const draftsTitleRef = useRef(null);
  const rows = drafts ?? [];
  // The connection is the engine's last run or the browser's own word, whichever says offline, as in the bar.
  const unsentWords =
    importing && unsent > 0 ? unsentRowWords({ count: unsent, behind, signedOut: sync?.signedOut === true, offline: sync?.offline === true || !online }) : null;
  // Nothing in the way any more, once both reads have answered.
  const nothingInWay = importing && drafts !== null && unsent === 0 && rows.length === 0;
  // A held change is said in its draft's row. One whose draft the read did not find, or held by a pen with nothing
  // kept, is listed under Not shown yet; until the drafts are read, a draft's is in neither place, so nothing jumps.
  const heldFor = new Map();
  const notShown = held.filter((entry) => {
    if (!heldByDraft(entry)) return true;
    const { versionId } = entry.holder;
    if (!rows.some((row) => row.versionId === versionId)) return drafts !== null;
    heldFor.set(versionId, (heldFor.get(versionId) ?? 0) + 1);
    return false;
  });
  // Each row's first control (a link, else Clear or a button), by row, and the row that holds the focus.
  const rowLinksRef = useRef({});
  const focusedRowRef = useRef(null);
  const shownKeysRef = useRef([]);
  // `draft:` keys stand in the drafts' section, the unsent row's button and the section's Import among them.
  const rowKeys = [
    ...rows.map((row) => `draft:${row.versionId}`),
    ...(unsentWords?.press ? ['draft:~unsent'] : []),
    ...(nothingInWay ? ['draft:~import'] : []),
    ...(syncShown ? entries.map((entry) => `look:${rowId(entry)}`) : []),
    ...notShown.map((entry) => `held:${entry.key}`),
  ].join('\n');
  // Read before the rows are drawn again: a row about to leave still has its focus here.
  focusedRowRef.current =
    Object.keys(rowLinksRef.current).find((key) => {
      const link = rowLinksRef.current[key];
      return (link.closest('li') ?? link).contains(document.activeElement);
    }) ?? null;
  const rememberLink = (key) => (element) => {
    if (element) rowLinksRef.current[key] = element;
    else delete rowLinksRef.current[key];
  };
  // What the State block says now on a joined device that is not behind (pageBlock is pure). Its Lead names the
  // state the Result line answered, so the line is kept with it.
  const sentWords =
    !behind && known && sync
      ? pageBlock({
          signedOut: sync.signedOut,
          failed: sync.failed,
          lookAt: sync.lookAt,
          offline: sync.offline,
          sending: sync.sending,
          waiting: sync.waiting,
          held: held.length,
          sendingCount: sync.sendingCount,
          lastSentAt: sync.lastSentAt,
          lastCheckedAt: sync.lastCheckedAt,
          now: Date.now(),
        })
      : null;
  const currentLead = behind ? 'Update needed' : (sentWords?.lead ?? null);
  // The block's line is left out when the answer repeats it: nothing to send, on a block whose line is the
  // never-sent words.
  const saidOnce = (kind) => kind === 'nothing' && sentWords?.mark === 'up-to-date' && sync?.lastSentAt == null;

  useEffect(() => {
    if (!importing) titleRef.current?.focus();
    // The page's first focus, once; a width crossed later must not move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A refused Import lands on the section's heading, also when this page was already open.
  const headingWantedRef = useRef(false);
  useEffect(() => {
    headingWantedRef.current = importing;
    // Each arrival is the event, not a width crossed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
  useEffect(() => {
    if (!headingWantedRef.current || !draftsTitleRef.current) return;
    headingWantedRef.current = false;
    draftsTitleRef.current.focus();
  });

  // Said once when it comes, unseen: the section says it on screen.
  useEffect(() => {
    if (!nothingInWay) return;
    setUnseenLine(IMPORT_CLEAR);
    announce(IMPORT_CLEAR);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nothingInWay]);

  // A press's run has ended. This render holds the engine's snapshot as the run left it, so lastResult is the
  // press's own answer (null when it sent nothing and did not go through, Offline apart: the State block says the
  // state, DS28).
  const fromRowRef = useRef(false);
  useEffect(() => {
    if (ended === 0) return;
    const line = sync?.lastResult ? resultLine(sync.lastResult) : null;
    setResult(line ? { line, lead: currentLead, kind: sync.lastResult.kind } : null);
    // A press from the "Before importing" row keeps the focus there, or on its heading once the row has gone, and
    // says nothing of its own: "Nothing is in the way now." is what is heard.
    if (fromRowRef.current) {
      (rowLinksRef.current['draft:~unsent'] ?? draftsTitleRef.current ?? leadRef.current)?.focus();
      return;
    }
    // A run with no answer keeps unseenLine: the notice can still hold the earlier press's words.
    if (line) {
      setUnseenLine(line);
      announce(line);
    }
    leadRef.current?.focus();
    // Once per end; the snapshot read is this render's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  // The Result line answers the state the press ended in: when the block's Lead changes, the line is dropped for
  // good (declared after the ended effect, so a line stored in this very render is kept with this render's Lead).
  useEffect(() => {
    setResult((kept) => (kept && kept.lead !== currentLead ? null : kept));
  }, [currentLead]);

  // The To look at entries, read again on every change to the store (a pull, a send, a Save, a Clear in another
  // tab), only while the sync block stands.
  const loadEntries = useCallback(() => {
    repository.lookAtEntries().then(setEntries, () => {});
  }, []);
  useEffect(() => {
    if (!syncShown) return undefined;
    loadEntries();
    return repository.subscribeStoreChange(loadEntries);
  }, [syncShown, loadEntries]);

  // After a Clear: focus goes where the Clear decided, once the list has been redrawn.
  useEffect(() => {
    const target = nextFocusRef.current;
    if (target === null) return;
    nextFocusRef.current = null;
    (target === 'lead' ? leadRef.current : rowLinksRef.current[`look:${target}`])?.focus();
  }, [entries]);

  // A row that leaves with the focus in it (a draft saved or discarded, a row cleared in another window or taken by a
  // sync) passes the focus on: a draft's to the drafts' heading while that section stands; a To look at row's to the
  // next row, else the previous one, as its own Clear does; else to the State block's Lead, else to the title. The
  // row is read from the document in each render: a removed element fires no blur in every engine, and a row
  // remembered from a focus event would outlive a click elsewhere.
  useEffect(() => {
    const before = shownKeysRef.current;
    const now = rowKeys.split('\n');
    shownKeysRef.current = now;
    const key = focusedRowRef.current;
    if (key === null || now.includes(key)) return;
    const active = document.activeElement;
    if (active && active !== document.body && document.contains(active)) return;
    const at = before.indexOf(key);
    const next = key.startsWith('look:')
      ? [...before.slice(at + 1), ...before.slice(0, at).reverse()].find((other) => other.startsWith('look:') && now.includes(other))
      : undefined;
    const target = key.startsWith('draft:') ? draftsTitleRef.current : rowLinksRef.current[next];
    (target ?? leadRef.current ?? titleRef.current)?.focus();
  }, [rowKeys]);

  // Clear puts an entry away and deletes nothing; the entry leaves the list at once. It changes the list on every
  // device, so it takes the editing place (17.1, D-08), and finds its row when it runs, not when it was pressed.
  function clear(entry) {
    const id = rowId(entry);
    const pressedAt = entries.findIndex((candidate) => rowId(candidate) === id);
    return place.run(async () => {
      const list = entriesRef.current;
      const found = list.findIndex((candidate) => rowId(candidate) === id);
      const rest = list.filter((candidate) => rowId(candidate) !== id);
      const at = found < 0 ? pressedAt : found;
      const after = rest[at] ?? rest[at - 1];
      nextFocusRef.current = after ? rowId(after) : 'lead';
      entriesRef.current = rest;
      setEntries(rest);
      // Gone already: cleared in the other window, or by a sync.
      if (found >= 0) await repository.clearEntry(list[found]).catch(loadEntries);
    });
  }

  // Send now and Check now are one press, run('send-now'), whatever the button reads. Sign in again is its own:
  // the provider asks /api/state, then runs or leaves for the sign-in page. A second press while one is in hand
  // does nothing. A press that ended in a run answers like any other (Result line, the Lead's focus); one that left
  // the page, or was refused because a kept draft could not be written, says nothing of the kind.
  async function press(signingIn, fromRow = false) {
    if (pressingRef.current || !run) return;
    pressingRef.current = true;
    fromRowRef.current = fromRow;
    setResult(null);
    let ran = true;
    try {
      if (signingIn) {
        const answer = await signIn();
        if (answer === 'flush-failed') announce(SIGNIN_REFUSED_STATUS);
        ran = answer === 'ran' || answer === 'offline';
      } else {
        await run('send-now');
      }
    } finally {
      pressingRef.current = false;
      if (ran) setEnded((count) => count + 1);
    }
  }

  let block = null;
  if (behind) {
    // From 724 up the bar's Update is the offer; below it the bar has none, so the page's own stands once a build waits.
    const offer = below724 ? update.offered : update.shown;
    const words = below724
      ? offer
        ? DETAIL_WITH_BUILD_NARROW
        : DETAIL_WITHOUT_BUILD_NARROW
      : offer
        ? DETAIL_WITH_BUILD
        : DETAIL_WITHOUT_BUILD;
    block = (
      <StateBlock
        mark="attention"
        lead="Update needed"
        leadRef={leadRef}
        detail={words}
        action={
          offer ? (
            <Button busy={update.busy} onClick={update.press}>
              {update.busy ? 'Updating' : 'Update'}
            </Button>
          ) : undefined
        }
      />
    );
  } else if (known && sync) {
    const words = sentWords;
    const shown = result && result.lead === words.lead ? result : null;
    block = (
      <StateBlock
        mark={words.mark}
        lead={words.lead}
        leadRef={leadRef}
        detail={shown && saidOnce(shown.kind) ? null : words.detail}
        result={shown ? shown.line : null}
        action={
          <Button variant={words.variant} busy={words.busy} onClick={() => press(sync.signedOut && !sync.offline)}>
            {words.label}
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageNotice message={notice} unseen={notice !== '' && notice === unseenLine} />
      <ReadingLayout title="This device" titleRef={titleRef}>
        {block}
        {importing || rows.length > 0 ? (
          <Section title={importing ? 'Before importing' : 'Drafts in this browser'} titleRef={draftsTitleRef}>
            {nothingInWay ? (
              <>
                <Body>{IMPORT_CLEAR}</Body>
                <Actions>
                  <Button ref={rememberLink('draft:~import')} onClick={pressImport}>
                    Import
                  </Button>
                </Actions>
              </>
            ) : (
              <EntryList>
                {rows.map((row) => {
                  const words = keptRowWords(row, { held: heldFor.get(row.versionId) ?? 0, narrow: below724, now: Date.now(), importing });
                  const to = words.open ? keptPath(row) : null;
                  return (
                    <EntryRow
                      key={row.versionId}
                      what={words.what}
                      happened={words.happened}
                      actions={
                        to ? (
                          <TextLink to={to} ref={rememberLink(`draft:${row.versionId}`)}>
                            {words.open}
                          </TextLink>
                        ) : null
                      }
                    />
                  );
                })}
                {unsentWords ? (
                  <EntryRow
                    key="~unsent"
                    what={unsentWords.what}
                    happened={unsentWords.happened}
                    actions={
                      unsentWords.press && run ? (
                        <Button variant="word" ref={rememberLink('draft:~unsent')} onClick={() => press(unsentWords.press === 'sign-in', true)}>
                          {unsentWords.label}
                        </Button>
                      ) : null
                    }
                  />
                ) : null}
              </EntryList>
            )}
          </Section>
        ) : null}
        {syncShown && entries.length > 0 ? (
          <Section title="To look at">
            <EntryList>
              {entries.map((entry) => {
                const words = entryWords(entry);
                const to = words.open ? openPath(entry.route) : null;
                const id = rowId(entry);
                const remember = rememberLink(`look:${id}`);
                return (
                  <EntryRow
                    key={id}
                    what={words.what}
                    happened={words.happened}
                    actions={
                      <>
                        {to ? (
                          <TextLink to={to} ref={remember}>
                            {words.open}
                          </TextLink>
                        ) : null}
                        <Button variant="word" ref={to ? undefined : remember} onClick={() => clear(entry)}>
                          Clear
                        </Button>
                      </>
                    }
                  />
                );
              })}
            </EntryList>
          </Section>
        ) : null}
        {notShown.length > 0 ? (
          <Section title="Not shown yet">
            <EntryList>
              {notShown.map((entry) => {
                const words = heldWords(entry);
                const to = draftPath(entry);
                return (
                  <EntryRow
                    key={entry.key}
                    what={words.what}
                    happened={words.happened}
                    actions={
                      to ? (
                        <TextLink to={to} ref={rememberLink(`held:${entry.key}`)}>
                          {words.open}
                        </TextLink>
                      ) : null
                    }
                  />
                );
              })}
            </EntryList>
          </Section>
        ) : null}
        {syncShown ? (
          <Body>
            <TextLink to="/privacy">{POLICY_LINK}</TextLink>
          </Body>
        ) : null}
      </ReadingLayout>
    </>
  );
}
