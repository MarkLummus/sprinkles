import { createContext, Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { repository } from '../store/repository.js';
import { exportStore, importStore } from '../store/transfer.js';
import { useBelow724, useBelow1100, useBelowRail } from './useBelowDesktop.js';
import { Button } from './Button.jsx';
import { useCatalog } from './CatalogContext.jsx';
import { draftMatchesCreate, draftMatchesEdit, newestDraft } from '../domain/draft.js';
import { creationTitle } from '../domain/creation.js';
import { NEW_RECIPE_PATH } from './notebookPaths.js';
import { PAGE_LOAD_ERROR } from './RecipePage.jsx';
import { PageNotice, PageNoticeContext, usePageNotice } from './PageNotice.jsx';
import { BarButton } from './library/BarButton.jsx';
import { BarList } from './library/BarList.jsx';
import { BarStatusItem } from './library/BarStatusItem.jsx';
import { useNewBuild } from './useNewBuild.js';
import { useFirstCopy } from './firstCopyContext.js';
import { ShellUpdateContext, updateHeldLine } from './shellUpdate.js';
import { useDeviceState } from './deviceStateContext.js';
import { barLine, spokenLine } from '../domain/syncState.js';

// Whether the browser says it has a connection, read through the window's online and offline events so the bar
// turns Offline when the connection drops with no other render (review K55). The offline event starts no run.
function subscribeOnline(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
const readOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

// One source of truth for the App's five destinations (DESIGN.md "App
// marks", D-09, D-10, D-16): the rail, the bottom tab row, and router.jsx's
// placeholder routes all read this array, so a place can never exist in
// one of the three without existing in the other two.
export const PLACES = [
  { path: '/notebook', name: 'Notebook', slug: 'notebook' },
  { path: '/recipe-book', name: 'Recipe book', slug: 'recipe-book' },
  { path: '/idea-log', name: 'Idea log', slug: 'idea-log' },
  { path: '/ingredients', name: 'Ingredients', slug: 'ingredients' },
  { path: '/kitchen', name: 'Kitchen', slug: 'kitchen' },
];

// The page notice for Import while a batch or version form is open (quick
// 261011-dz2, decide-import-refreshes-open-recipe-pens = refuse). The one home
// of the sentence. Wording by Mark (2026-10-25): decide-notice-copy, which
// supersedes decide-new-lines-import-block-and-too-long ("pen" is not the
// maker's word).
export const IMPORT_BLOCKED_STATUS = 'Save or cancel your changes before importing.';

// The page notice for Import while a new recipe draft is kept (Phase 10 D-10,
// decide-import-refreshes-open-recipe-pens = refuse): an import replaces the
// library a kept creation's rows link to. The one home of the sentence. Claude's
// wording within the shape of IMPORT_BLOCKED_STATUS; it names the creation and
// points at Cancel, which Resume reaches.
export const CREATION_IMPORT_BLOCKED_STATUS = 'Cancel the new recipe draft before importing.';

// The page notice for Import while an edit draft is kept on a saved first
// version (Phase 11 D-04): an import replaces the library the edit's rows link
// to, so it is refused on every route, and the notice names the recipe so the
// maker knows what to save or cancel. The recipe name is a React text child
// wherever the notice is drawn, never markup; 'Untitled' stands for a blank one.
// Claude's wording within the shape of IMPORT_BLOCKED_STATUS.
export function editImportBlockedStatus(name) {
  return `Save or cancel your changes to ${creationTitle(name)} before importing.`;
}

// The page notice after an Update press that could not write a kept draft
// (takeNewBuild's 'flush-failed', a throw included), so Update did not reload.
// Wording approved by Mark on 2026-12-08 on Sid's board R3_UpdateWhy
// (look-update-why-line). It is said in the page notice as Import's refusals
// are, never in the bar, and gone after 5 s as theirs is. The one home of the
// sentence.
export const UPDATE_REFUSED_STATUS = 'This version is open in another tab. Save or cancel it there before updating.';

// The edit route's address, /notebook/:recipeId/:versionId/edit: the editor is an
// open form, so Import is refused there even before the first change keeps a
// draft (D-23).
function isEditPath(pathname) {
  return /^\/notebook\/[^/]+\/[^/]+\/edit$/.test(pathname);
}

// What the address and the route state alone say about a kept creation (D-10a):
// 'present' on the creation editor's address, and on Cancel's landing when
// another creation remains (createKept true); 'absent' when none remains
// (createKept false); 'unknown' when Cancel's own drafts read failed (createKept
// left out), never absent on `discarded` alone; 'absent' too on the landing a
// creation's Save writes (state.saved 'created': Save deleted the draft in its
// own transaction). null: the route says nothing. The edit address is not the
// creation's, so it answers nothing here.
function creationStateFromRoute(pathname, state) {
  if (pathname === NEW_RECIPE_PATH) return 'present';
  if (state?.saved === 'created') return 'absent';
  if (state?.discarded === true) {
    if (state.createKept === true) return 'present';
    if (state.createKept === false) return 'absent';
    return 'unknown';
  }
  return null;
}

// One drafts read for the Shell. Wrapped so a repository stub without
// listDrafts rejects instead of throwing.
function readDrafts() {
  return Promise.resolve().then(() => repository.listDrafts());
}

// The one line of the recovery page the Shell shows when the catalog could not be
// reloaded after an import had committed (D-03a): the file did land, so the
// Import panel's "Nothing was changed" would be false. Claude's wording, on
// plan 09-17's look row for Mark.
export const IMPORT_RELOAD_LINE = 'The file was imported. Reload the page to see it.';

// A routed page with a pen open registers its page-notice function here
// through guardImport(announce) and gets back a release function. The Shell
// consults the registration at the Import click. Default: a no-op registrar,
// so a page rendered outside a Shell registers nothing.
export const ImportGuardContext = createContext(() => undefined);

// Line icons, one per place — inline SVG with stroke="currentColor" and
// plain numeric geometry (the GraduatedRule.jsx precedent: SVG
// presentation attributes take user-space units, so geometry is numbers,
// but colour is never a literal — shell.css's shell__place--{slug}
// modifiers override the stroke with the destination's own accent token).
// Decorative: the link's own text is the accessible name.
function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v9h12v-9" />
    </svg>
  );
}

function NotebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="1" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  );
}

function RecipeBookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 5c-2-1.5-5-2-8-1v14c3-1 6-.5 8 1 2-1.5 5-2 8-1V4c-3-1-6-.5-8 1Z" />
      <line x1="12" y1="5" x2="12" y2="19" />
    </svg>
  );
}

function IdeaLogIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3 11c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a6 6 0 0 0-3-11Z" />
    </svg>
  );
}

function IngredientsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M20 4c-8 0-14 5-14 12 0 2 1.5 3.5 3.5 3.5 7 0 12-6 12-14 0-.5 0-1-.1-1.5Z" />
      <path d="M6 20 17 9" />
    </svg>
  );
}

function KitchenIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 10a8 8 0 0 1 16 0Z" />
      <line x1="2" y1="10" x2="22" y2="10" />
      <line x1="12" y1="2" x2="12" y2="5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="10" cy="10" r="6" />
      <line x1="15" y1="15" x2="21" y2="21" />
    </svg>
  );
}

function ImportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="M7 10l5 5 5-5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 15V3" />
      <path d="M7 8l5-5 5 5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="5" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="19" cy="12" r="1.2" />
    </svg>
  );
}

const ICONS = {
  notebook: NotebookIcon,
  'recipe-book': RecipeBookIcon,
  'idea-log': IdeaLogIcon,
  ingredients: IngredientsIcon,
  kitchen: KitchenIcon,
};

function RailPlace({ place }) {
  const Icon = ICONS[place.slug];
  return (
    <NavLink to={place.path} className={`shell__place shell__place--${place.slug}`} tabIndex={0}>
      <Icon />
      {place.name}
    </NavLink>
  );
}

// The shell every route renders inside (D-09): a header with the wordmark
// (a link to Home at every width), the brand's five sprinkles, and a tools
// row (Search, Import, Export); the six destinations — Home, a divider,
// Notebook / Recipe book / Idea log, a divider, Ingredients / Kitchen — beside
// the routed page in .shell__main. NavLink supplies aria-current from the
// router's own match, never from hand-written state.
//
// Three states (sketch 011 decision 33, shell.css): below 724 the bottom tab
// row and the scrolling header; from 724 to 1589 the sticky bar and the nav as
// a fly-out, opened from the bar's menu button; from 1590 the 224px rail in the
// flex row. The fly-out follows brief (a) items (1) to (6):
//  - it is the one <nav aria-label="Places">; shell__rail--open makes it the
//    panel, and a scrim sits under it;
//  - it closes on a place chosen and on the route changing, on Escape, on the
//    menu button, on a scrim tap, and when the window crosses 1590 or 724 —
//    `open` is derived from the width, so the panel, the scrim and inert vanish
//    in the same render the cut is crossed;
//  - opening moves focus to Home; Tab and Shift-Tab cycle the bar's controls
//    and the six places; .shell__main is inert while open (the bar is not, so
//    its controls work); closing by the user returns focus to the menu button
//    (closeMore's pattern below).
//
// Every stop also carries an explicit tabindex (G-03.4-r3-3,
// .planning/debug/ipad-tab-never-enters-app.md): WebKit makes an <a href>
// keyboard-focusable only under the embedder's TabsToLinks preference —
// off on Apple platforms, with no iPadOS switch, and untouched by Full
// Keyboard Access, which widens only the form-control gate — or when the
// element carries an explicit tabindex, which routes it straight to
// Element::isKeyboardFocusable. Search is therefore the document's first
// keyboard-focusable element for Safari's chrome-to-page hand-off.
export function Shell() {
  const [importErrors, setImportErrors] = useState([]);
  const [storeRevision, setStoreRevision] = useState(0);
  const { reloadCatalog } = useCatalog();
  // True once an import has committed but the catalog could not be reloaded. The
  // routed page is then withheld (see the main element) and nothing in the app
  // clears it: only a page reload does, because the next boot reads and
  // validates the imported tables.
  const [catalogStale, setCatalogStale] = useState(false);
  const fileInputRef = useRef(null);
  const importGuardRef = useRef(null);
  const importRef = useRef(null);
  const importErrorsRef = useRef(null);

  const [moreOpen, setMoreOpen] = useState(false);
  const moreSummaryRef = useRef(null);
  const location = useLocation();
  const { pathname } = location;

  // Whether a create draft is kept, known at the click without awaiting
  // (D-10a): 'unknown' (no read has settled since boot), 'absent' or 'present'.
  // Only the newest read counts; a rejected read leaves the state as it was.
  const creationStateRef = useRef('unknown');
  const creationReadRef = useRef(0);
  // The name of the newest kept edit draft the same read found, or null when
  // none is kept (D-04): the third state beside the creation's and the open edit
  // route's. A Save-over's landing (state.saved 'edited') settles it to null at
  // the route's commit; any other stale moment can only refuse an import.
  const editNameRef = useRef(null);
  // The routed page's own notice announcer, when it has registered one; until
  // then the Shell shows the notice itself.
  const pageNoticeRef = useRef(null);
  const [routeOwnsNotice, setRouteOwnsNotice] = useState(false);
  const [shellNotice, announceShellNotice] = usePageNotice();

  const belowRail = useBelowRail();
  const below724 = useBelow724();
  const below1100 = useBelow1100();
  // The new-build offer (D-05 to D-08). Decided here, not by CSS (D-16): below 724 there is no Update
  // and nothing is announced; a new build starts on the next open (D-08).
  const { offered, busy, refused, take } = useNewBuild();
  const showUpdate = !below724 && offered;
  const flyout = belowRail && !below724;
  // Phase 16 (D-09, sketch 021 "Option C"): from 1099 down to 724 Search, Import and Export stand in one
  // Tools button's list; from 1100 up Tools is not in the markup and the three stand as before; below 724
  // the bar has no tools at all (sketch 020 D-16: More holds Search, and the phone leaves Import and Export
  // to the desk and the iPad, PHONE-01). Decided here, not by CSS: a rule scoped to a width range would
  // have to stand in a media block shell.test.js holds to .place rules.
  const barTools = !below724;
  const showTools = barTools && below1100;
  // Phase 16 (SYNC-01, D-11, D-14): a device in a build with the central store that has never taken its
  // copy has nothing to go to, search, import, export or report on. The bar holds the wordmark only (and
  // Update when a build waits), and the page's place holds the provider's Panel, on every address but
  // /privacy. With no provider mounted, useFirstCopy answers central false, joined true: the shell as
  // before Phase 16. The Panel comes from the context, never an import, so a default build holds none of
  // the central code (review round 2 A23, F5).
  const firstCopy = useFirstCopy();
  const noCopy = firstCopy.central && !firstCopy.joined;
  const Panel = firstCopy.Panel;
  const SigninOff = firstCopy.SigninOff;
  // Phase 16 (STORE-04, D-08) and Phase 17 (SYNC-05, SIGN-04): what this device says in the bar. Read from the
  // context main.jsx's provider fills (never mounted here: a default build, a device with no copy and every Shell
  // test without a provider have no provider and read { behind: false, waiting: 0, sync: null }). On a joined
  // device (sync present) the status item stands in every state barLine answers, from the engine's own state,
  // once the device state is known, so no opening shows Up to date ahead of the stored state; every word is
  // barLine's. With no sync the Phase 16 rule and words stand: the item only while the device is behind. The
  // connection is the engine's last run or the browser's own word, whichever says offline.
  const { behind, waiting, known, sync } = useDeviceState();
  const online = useSyncExternalStore(subscribeOnline, readOnline, () => true);
  let status = null;
  if (sync) {
    if (known) {
      status = barLine({
        behind,
        signedOut: sync.signedOut,
        failed: sync.failed,
        lookAt: sync.lookAt,
        offline: sync.offline || !online,
        sending: sync.sending,
        waiting,
        held: Array.isArray(sync.held) ? sync.held.length : 0,
      });
    }
  } else if (behind) {
    status = barLine({ behind: true, signedOut: false, failed: false, lookAt: 0, offline: false, sending: false, waiting });
  }
  // A joined device's item stands at every width: from 724 up first in the bar's tools, below 724 first in the
  // header's tools, where nothing else of the tools shows (sketch 021 sync-state-under-724.html, place A; the
  // library hides the second phrase from the eye from 983.98 down and keeps it in the name). With no sync the
  // Phase 16 rule holds: the item stands from 724 up only.
  const showStatus = status !== null && (sync ? true : !below724);
  // The status line's spoken sentence (spokenLine, plan 17-02): said once per change of the item's words. A null
  // answer clears the region, so the same words said again later are heard again (C46). visibleWait is true
  // only when a run ended while a waiting line stood, so a save that went straight through is not answered
  // 'Up to date.' (K11). Held in refs and set from an effect, so the region follows what is on screen. The line
  // shown before a Sending line is kept, so that Offline, Sending, Up to date is answered 'Up to date.' as
  // Offline, Up to date is.
  const shownLine = showStatus ? status : null;
  const lineRef = useRef(null);
  const runningRef = useRef(false);
  const visibleWaitRef = useRef(false);
  const beforeSendingRef = useRef(null);
  const [statusSpoken, setStatusSpoken] = useState('');
  const lineState = shownLine?.state ?? null;
  const lineFirst = shownLine?.first ?? null;
  const lineSecond = shownLine?.second ?? null;
  const running = sync?.running === true;
  useEffect(() => {
    const endedWhileWaiting = runningRef.current && !running && lineState === 'waiting';
    runningRef.current = running;
    if (endedWhileWaiting) visibleWaitRef.current = true;
    if (lineState === null) {
      lineRef.current = null;
      beforeSendingRef.current = null;
      visibleWaitRef.current = false;
      setStatusSpoken('');
      return;
    }
    const next = { state: lineState, first: lineFirst, second: lineSecond };
    const previous = lineRef.current;
    if (previous && previous.state === next.state && previous.first === next.first && previous.second === next.second) return;
    lineRef.current = next;
    const said = spokenLine(previous, next, { visibleWait: visibleWaitRef.current, beforeSending: beforeSendingRef.current });
    if (next.state === 'sending') beforeSendingRef.current = previous;
    if (lineState === 'up-to-date') visibleWaitRef.current = false;
    setStatusSpoken(said ?? '');
  }, [lineState, lineFirst, lineSecond, running]);
  // A pull that wrote records raises the engine's applied revision. The Shell raises storeRevision, which every
  // routed page reads through the Outlet context, so Home, the lists and the print sheet re-read with no notice and
  // no reload (notices.html: nothing open, the list is current). The revision at mount is not a change.
  const appliedRevision = sync?.applied?.revision ?? 0;
  const appliedSeenRef = useRef(appliedRevision);
  useEffect(() => {
    if (appliedRevision > appliedSeenRef.current) setStoreRevision((revision) => revision + 1);
    appliedSeenRef.current = appliedRevision;
  }, [appliedRevision]);
  // The region's lines, in their fixed order; a line with no text is left out.
  const regionLines = [
    ['first', firstCopy.spoken ?? ''],
    ['status', statusSpoken],
    ['offer', showUpdate && !busy && !refused ? 'Update ready.' : ''],
  ].filter(([, text]) => text !== '');
  const [placesOpen, setPlacesOpen] = useState(false);
  const open = flyout && placesOpen;
  const headRef = useRef(null);
  const navRef = useRef(null);
  const menuRef = useRef(null);
  // The Tools list's open state is held here; BarList is controlled. toolsRef is BarList's ref to its Tools
  // button, where focus goes when the list or the Import error panel closes (review N8).
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef(null);
  // The list is open only while Tools is in the bar and neither the Places fly-out nor the Import error
  // panel is: the three are never open together, so their capture-phase Escape listeners on document never
  // stand at once (a second listener on the same node is not stopped by stopPropagation, so one Escape
  // would close both; review round 2 Q6). Opening any of the others resets toolsOpen below, so the list
  // does not come back when the other one closes.
  const listOpen = showTools && toolsOpen && !open && importErrors.length === 0;

  useEffect(() => {
    setMoreOpen(false);
    setPlacesOpen(false);
    setToolsOpen(false);
    setImportErrors([]);
  }, [pathname]);

  // Crossing 1100 or 724 takes Tools out of the bar (or puts it back): the list is closed, and stays
  // closed when Tools returns. The render already hides it; this resets the held state.
  useEffect(() => {
    if (!showTools) setToolsOpen(false);
  }, [showTools]);

  // The fly-out opening, or the Import error panel opening, closes the list.
  useEffect(() => {
    if (open || importErrors.length > 0) setToolsOpen(false);
  }, [open, importErrors.length]);

  function readCreationState() {
    creationReadRef.current += 1;
    const mine = creationReadRef.current;
    readDrafts()
      .then((records) => {
        if (mine !== creationReadRef.current) return;
        creationStateRef.current = records.some(draftMatchesCreate) ? 'present' : 'absent';
        const keptEdit = newestDraft(records.filter(draftMatchesEdit));
        editNameRef.current = keptEdit ? keptEdit.payload.name : null;
      })
      .catch(() => {});
  }

  // Start and Cancel reach the Shell through the address and the route state they
  // land with: that word is written at the route's commit, bumping the counter so
  // no read started earlier can overwrite it, then a fresh read follows.
  useEffect(() => {
    const fromRoute = creationStateFromRoute(pathname, location.state);
    if (fromRoute) {
      creationReadRef.current += 1;
      creationStateRef.current = fromRoute;
    }
    if (location.state?.saved === 'edited') {
      creationReadRef.current += 1;
      editNameRef.current = null;
    }
    readCreationState();
  }, [pathname, location.state]);

  useEffect(() => {
    if (!flyout) setPlacesOpen(false);
  }, [flyout]);

  function closePlaces() {
    setPlacesOpen(false);
    menuRef.current?.focus();
  }

  // While the fly-out is open: focus Home without scrolling the page, and
  // watch the keyboard in the capture phase. Escape closes the panel and stops
  // there, so RecipePage's bubble-phase pen listener never sees it and an
  // untouched pen stays open. Tab and Shift-Tab wrap between the bar's links
  // and buttons and the six places; no visibility filter, because from 724 to
  // 1589 every control in the bar shows.
  useEffect(() => {
    // With no copy the nav is left out of the markup, so there is no panel to open and nothing to read
    // (a Tab press with no copy threw on navRef.current, review K45).
    if (!open || noCopy) return undefined;
    navRef.current?.querySelector('.shell__place')?.focus({ preventScroll: true });
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closePlaces();
        return;
      }
      if (event.key !== 'Tab') return;
      const stops = [
        ...headRef.current.querySelectorAll('a[href], button'),
        ...navRef.current.querySelectorAll('a[href]'),
      ];
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [open, noCopy]);

  function closeMore() {
    setMoreOpen(false);
    moreSummaryRef.current?.focus();
  }

  // Close on the Import error panel: when focus was inside the panel, it goes
  // back to the opener, the header's Import. Below 724 that control is not
  // drawn (More holds no Import, PHONE-01), yet a panel opened from 724 up can
  // still be showing after the window narrows, so focus goes to More's summary.
  // From 1099 down to 724 the opener is the Tools button (BarList's ref to it, review N8).
  function closeImportErrors() {
    const focusWasInside = importErrorsRef.current?.contains(document.activeElement);
    setImportErrors([]);
    if (focusWasInside) (below724 ? moreSummaryRef : below1100 ? toolsRef : importRef).current?.focus();
  }

  // The Tools list's own open and close. Opening it closes the Import error panel and the Places fly-out,
  // so the three are never open together. The fly-out's return of focus to Places (closePlaces) is left out:
  // focus goes to Tools, where the list is, and so does the focus of a panel that held it (a tap on a button
  // does not always focus it on WebKit, so it is set here rather than left to the tap). Closing the list
  // asks nothing of the others.
  function changeToolsOpen(next) {
    if (next) {
      const focusWasInside = importErrorsRef.current?.contains(document.activeElement);
      setImportErrors([]);
      setPlacesOpen(false);
      if (focusWasInside || open) toolsRef.current?.focus();
    }
    setToolsOpen(next);
  }

  // Escape closes the panel and stops there. The listener exists only while
  // errors show and the fly-out is closed: the fly-out's own capture listener
  // is also on document, and stopPropagation would not stop a second one on the
  // same node, so one Escape would close both.
  const importErrorsShowing = importErrors.length > 0;
  useEffect(() => {
    if (!importErrorsShowing || open) return undefined;
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      closeImportErrors();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [importErrorsShowing, open, below724, below1100]);

  // More's open state follows the details' own toggle. Opening More also closes
  // the Import error panel (sketch 011 decision 52, Mark 2026-10-05), because at
  // the phone the panel would cover More's list. It uses Close's own path, so
  // focus moves only when it was inside the panel.
  function toggleMore(event) {
    const nowOpen = event.currentTarget.open;
    setMoreOpen(nowOpen);
    if (nowOpen && importErrorsShowing) closeImportErrors();
  }

  // Export hands the maker a file, using the browser's own object URL and
  // an anchor click — no upload, no network, no external service (D-15).
  // Moved from RecipeList.jsx unchanged in behaviour so it keeps working
  // from every route, not just Home.
  async function handleExport() {
    const exported = await exportStore(repository);
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sprinkles-store.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  // The routed page's registrar: while a pen is open it hands over its own
  // page-notice function; the release it gets back clears the registration
  // only if it still holds that same function.
  const guardImport = useCallback((announce) => {
    importGuardRef.current = announce;
    return () => {
      if (importGuardRef.current === announce) importGuardRef.current = null;
    };
  }, []);

  // The routed page's registrar for its own page notice (D-10a), the same
  // pattern: the release clears the registration only if it still holds that
  // same function.
  const registerPageNotice = useCallback((announce) => {
    pageNoticeRef.current = announce;
    setRouteOwnsNotice(true);
    return () => {
      if (pageNoticeRef.current === announce) {
        pageNoticeRef.current = null;
        setRouteOwnsNotice(false);
      }
    };
  }, []);

  function refuseImport(message) {
    (pageNoticeRef.current ?? announceShellNotice)(message);
  }

  // The Update press. A kept draft that could not be written says why through the same routing as
  // refuseImport, with the message alone, so the line is gone after 5 s as Import's refusals are.
  // Every other result says nothing. A form that holds Update gives its own sentence instead.
  async function pressUpdate() {
    const result = await take();
    if (result === 'flush-failed') refuseImport(updateHeldLine() ?? UPDATE_REFUSED_STATUS);
  }

  // The header's Import opens the one hidden file input through here. A pen
  // open on the routed page refuses the click (decide-import-refreshes-open-
  // recipe-pens = refuse): no chooser, no file read, a notice instead. So does a
  // kept new recipe draft (D-10): only the state 'absent' opens the chooser. The
  // route's own word for this render comes before the ref, so it is never a
  // commit late. Three states are kept apart and refused in this order: an open
  // pen, a kept creation, a kept edit (named by its recipe, D-04), the open edit
  // route with nothing kept yet (the editor is an open form, D-23), and last an
  // unknown drafts read, which says the store sentence and reads again. Nothing
  // here awaits.
  function chooseImportFile() {
    if (importGuardRef.current) {
      importGuardRef.current(IMPORT_BLOCKED_STATUS);
      return;
    }
    const creationState = creationStateFromRoute(pathname, location.state) ?? creationStateRef.current;
    if (creationState === 'present') {
      refuseImport(CREATION_IMPORT_BLOCKED_STATUS);
      return;
    }
    if (editNameRef.current !== null) {
      refuseImport(editImportBlockedStatus(editNameRef.current));
      return;
    }
    if (isEditPath(pathname)) {
      refuseImport(IMPORT_BLOCKED_STATUS);
      return;
    }
    if (creationState === 'unknown') {
      refuseImport(PAGE_LOAD_ERROR);
      readCreationState();
      return;
    }
    fileInputRef.current?.click();
  }

  // Import reads a file the maker chose, using the browser's local file
  // reading. A pen open on the routed page refuses the click before it gets
  // here (decide-import-refreshes-open-recipe-pens = refuse). On rejection the errors render as text in the Import error panel; nothing is replaced
  // or cleared. On success storeRevision increments, which every routed
  // page reads through the Outlet context, so Home can reload its own
  // data without a page reload and without the shell reaching into any
  // route's state.
  async function handleImportChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;

    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setImportErrors(['$: the file is not valid JSON']);
      return;
    }

    // A creation may have started while the file was read (between Start's write
    // and its arrival at /notebook/new, or in another tab), and an older sight of
    // none cannot say none exists now: read the drafts again, and refuse when
    // one is kept or when the read fails.
    let records;
    try {
      records = await readDrafts();
    } catch {
      refuseImport(PAGE_LOAD_ERROR);
      return;
    }
    if (creationStateRef.current === 'present' || records.some(draftMatchesCreate)) {
      refuseImport(CREATION_IMPORT_BLOCKED_STATUS);
      return;
    }
    // The same for a kept edit: an older sight of none cannot say none exists
    // now, so a stale ref can only ever refuse here, never let an import through.
    const keptEdit = newestDraft(records.filter(draftMatchesEdit));
    if (keptEdit) {
      refuseImport(editImportBlockedStatus(keptEdit.payload.name));
      return;
    }

    const result = await importStore(repository, parsed);
    if (!result.ok) {
      setImportErrors(result.errors);
      return;
    }
    // The catalog is reloaded before any routed page re-renders for the new
    // store revision, so no page renders a scale or problem from the old
    // catalog (D-03a).
    try {
      await reloadCatalog();
    } catch {
      // The import has committed, so the old catalog no longer matches the
      // store, and the rail, the tab row and the address bar all stay live: a
      // different version route would mount a new RecipePage that reads the
      // imported records against the old catalog. Holding storeRevision would
      // stop one refresh and no navigation, so the routed page itself is
      // withheld until a page reload. The Import panel's title says the file
      // can't be imported, which is no longer true, so its lines are cleared
      // and the line goes on the recovery page instead.
      setImportErrors([]);
      setCatalogStale(true);
      return;
    }
    setImportErrors([]);
    setStoreRevision((revision) => revision + 1);
  }

  return (
    <div className="shell">
      {/* The shell's one polite region, with one owner (this component) and up to three lines in a fixed
          order, each its own child span, present only while its state holds:
            1. the first-copy line (Phase 16), FirstCopyProvider's spoken line, derived from the run's state on
               every address, the policy page included: "Getting your copy.", "Ready. Sprinkles now works
               without a connection.", ...;
            2. the status line (plans 16-11 and 17-10): spokenLine's answer for the item's words, once per
               change, "Update needed." when behind, "3 changes waiting.", "Offline · 3 waiting.", ...;
            3. the offer line, "Update ready." (D-14, sketch 020), derived as Phase 15 derived it.
          Nothing is cleared by a timer: a line stands while its state holds, and a new line is a new span
          added to a region that already holds the others, so only it is announced. role status implies
          aria-atomic true, which would read every standing line again each time one arrived, so it is set
          false here (review K56, E25, round 2 F6; no screen reader has heard it).
          The region is mounted at every width from the first render, with no tabIndex, and only its spans
          follow the state: a live region that is inserted already holding text is not reliably announced,
          and widening a window across 724 then changes text inside a region that is already present.
          The offer line stays out below 724 (D-16), while Updating (so a pass below 724 and back during the
          press does not say it again), and after a press that could not write a kept draft, because the page
          notice says why and that line is what is heard (look-update-why-line; 15-REVIEW.md IN-06). */}
      <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="false">
        {regionLines.map(([key, text], index) => (
          <Fragment key={key}>
            {index > 0 ? ' ' : null}
            <span>{text}</span>
          </Fragment>
        ))}
      </p>
      {/* A device that has its copy takes the signin marker off its address (the provider's SigninOff; with no provider there is none). */}
      {firstCopy.joined && SigninOff ? <SigninOff /> : null}
      <header className="shell__head" ref={headRef}>
        {/* With no copy the Places button is left out and its seat stays: the lead keeps the seat rule
            (shell.css, the board's own), so the wordmark does not move and the bar keeps its height. */}
        <div className={noCopy && flyout ? 'shell__lead shell__lead--no-places' : 'shell__lead'}>
          {flyout && !noCopy && (
            <Button
              className="shell__menu"
              aria-label="Places"
              aria-expanded={open}
              aria-controls="places"
              ref={menuRef}
              onClick={() => (open ? closePlaces() : setPlacesOpen(true))}
            >
              <MoreIcon />
            </Button>
          )}
          <div>
            {/* Its link goes to Home, and Home is where the panel stands: plain text until Start. */}
            <p className="shell__brand">
              {noCopy ? (
                'Sprinkles'
              ) : (
                <Link to="/" tabIndex={0}>
                  Sprinkles
                </Link>
              )}
            </p>
            <div className="shell__sprinkles" aria-hidden="true">
              {PLACES.map((place) => (
                <span key={place.slug} className={`shell__sprinkle shell__sprinkle--${place.slug}`} />
              ))}
            </div>
          </div>
        </div>
        <div className="shell__tools">
          {/* D-06 (sketch 020, update-offer.html): Update is first in the bar's tools, left of Search,
              on every route, whether or not a pen is open. The library's Bar button; no dismiss (D-07),
              and it stands inside the bar, which does not print. Pressed, it reads "Updating" with the
              pressed look held (aria-busy) while the kept drafts are written and the page reloads. When
              a kept draft cannot be written it returns to Update, and the page notice says why. */}
          {/* Phase 17 (SYNC-05, sketch 021 place-in-the-bar.html place A): the status item stands first in the
              tools, left of Update, and leads to /this-device. On a joined device it stands in every state barLine
              answers; with no provider only while the device is behind (Phase 16, update-needed.html), "Update
              needed" and "Update needed · N waiting" (D-08). The second phrase is hidden below 984 by the
              library and kept in the item's name. Every word is barLine's. A held change (state 'held') is drawn
              with the library's waiting kind, the ring (sketch 021 decision 22). */}
          {showStatus && (
            <BarStatusItem
              to="/this-device"
              state={status.state === 'held' ? 'waiting' : status.state}
              name="This device"
              second={status.second ?? undefined}
              current={pathname === '/this-device'}
            >
              {status.first}
            </BarStatusItem>
          )}
          {showUpdate && (
            <BarButton icon="update" busy={busy} onClick={pressUpdate}>
              {busy ? 'Updating' : 'Update'}
            </BarButton>
          )}
          {/* Phase 16 (D-09, sketch 021 tools-from-724-to-1099.html): from 1099 down to 724 the library's Bar
              list stands last in the tools, in place of Search, Import and Export, which stand only in its
              list; from 1100 up Tools is not in the markup and the three stand as before; below 724 the bar
              has no tools. Import runs the bar's own chooseImportFile inside the same tap (BarList calls the
              row's onPress inside its click), so every guard holds and WebKit opens the picker. */}
          {!noCopy && showTools && (
            <BarList
              ref={toolsRef}
              icon="tools"
              label="Tools"
              open={listOpen}
              onOpenChange={changeToolsOpen}
              rows={[
                { icon: 'search', words: 'Search', to: '/search', current: pathname === '/search' || pathname.startsWith('/search/') },
                { icon: 'import', words: 'Import', onPress: chooseImportFile },
                { icon: 'export', words: 'Export', onPress: handleExport },
              ]}
            />
          )}
          {!noCopy && barTools && !below1100 && (
            <>
              <NavLink to="/search" className="shell__place" tabIndex={0}>
                <SearchIcon />
                Search
              </NavLink>
              <Button
                className="shell__place"
                ref={importRef}
                onClick={chooseImportFile}
              >
                <ImportIcon />
                Import
              </Button>
              <Button className="shell__place" onClick={handleExport}>
                <ExportIcon />
                Export
              </Button>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="shell__file-input"
            onChange={handleImportChange}
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>
      </header>
      {/* The Import error panel (sketch 011 decision 52 B, Mark 2026-10-05):
          fixed under Import from 724 and above the tab row below it, over the
          page, so the bar never grows. It stays until Close, Escape, a good
          import, a page change or More opening. Its place in the stack is in tokens.css. */}
      {importErrorsShowing && (
        <div className="shell__import-errors" role="alert" ref={importErrorsRef}>
          <div className="shell__import-errors-head">
            <div>
              <p className="shell__import-errors-title">This file can’t be imported</p>
              <p className="shell__import-errors-count">
                {importErrors.length === 1 ? '1 problem found' : `${importErrors.length} problems found`}
              </p>
            </div>
            <Button className="shell__place" onClick={closeImportErrors}>
              Close
            </Button>
          </div>
          <ul className="shell__import-errors-list">
            {importErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="shell__body">
        {!noCopy && (
          <nav
            id="places"
            ref={navRef}
            className={open ? 'shell__rail shell__rail--open' : 'shell__rail'}
            aria-label="Places"
            onClick={open ? closePlaces : undefined}
          >
            <NavLink to="/" end className="shell__place shell__place--home" tabIndex={0}>
              <HomeIcon />
              Home
            </NavLink>
            <hr className="shell__divider" aria-hidden="true" />
            {PLACES.slice(0, 3).map((place) => (
              <RailPlace key={place.slug} place={place} />
            ))}
            <hr className="shell__divider" aria-hidden="true" />
            {PLACES.slice(3).map((place) => (
              <RailPlace key={place.slug} place={place} />
            ))}
          </nav>
        )}
        {open && <div className="shell__scrim" aria-hidden="true" onClick={closePlaces} />}
        <main className="shell__main" inert={open}>
          {/* The one Update (review K53): every page presses through the bar's own pressUpdate. */}
          <ShellUpdateContext value={{ shown: showUpdate, offered, busy, refused, press: pressUpdate }}>
            {catalogStale ? (
              // The placeholder page's own pattern (Placeholder.jsx): the place's
              // name as its title and one sentence naming its status. The rail is
              // the way out, and every route it reaches shows this page too.
              <div className="list-page place">
                <h1 className="place__title">Import</h1>
                <p className="place__note">{IMPORT_RELOAD_LINE}</p>
              </div>
            ) : (
              <>
                {/* The Shell's own notice, drawn only while no routed page has
                    registered one, so each page holds exactly one .page-status. */}
                {!routeOwnsNotice && <PageNotice message={shellNotice} />}
                {noCopy && pathname !== '/privacy' ? (
                  <Panel />
                ) : (
                  <ImportGuardContext value={guardImport}>
                    <PageNoticeContext value={registerPageNotice}>
                      <Outlet context={storeRevision} />
                    </PageNoticeContext>
                  </ImportGuardContext>
                )}
              </>
            )}
          </ShellUpdateContext>
        </main>
      </div>
      {/* D-16: below the phone step the rail becomes a bottom tab row of
          five coloured tabs, the fifth being More — Ingredients, Kitchen
          and Search. Rendered at every width; the
          phone cut (shell.css) decides which navigation is shown. Because the hidden one leaves the accessibility tree,
          both may share the rail's own label. The one hidden file input
          belongs to the header's Import alone. More's open state is
          React's now (G-03.4-3): a native <details> toggles only via its
          own <summary>'s activation behaviour, so choosing one of the
          items inside never closed it, and because the element sits
          outside the Outlet a route change used to reconcile it in place
          with `open` still set. The `<ul>`'s own click handler closes it
          on item activation and an effect keyed on the route closes it on
          navigation, in both cases returning focus to the summary. */}
      {!noCopy && (
        <nav className="shell__tabs" aria-label="Places">
          <NavLink to="/" end className="shell__place shell__place--home" tabIndex={0}>
            <HomeIcon />
            Home
          </NavLink>
          {PLACES.slice(0, 3).map((place) => (
            <RailPlace key={place.slug} place={place} />
          ))}
          <details className="shell__more" open={moreOpen} onToggle={toggleMore}>
            <summary className="shell__place" ref={moreSummaryRef} tabIndex={0}>
              <MoreIcon />
              More
            </summary>
            <ul onClick={closeMore}>
              <li>
                <RailPlace place={PLACES[3]} />
              </li>
              <li>
                <RailPlace place={PLACES[4]} />
              </li>
              {/* The hairline between the places (Ingredients, Kitchen) and Search,
                  grouped as the header groups them (sketch 011 decision 55; Mark
                  2026-10-05, Search below the hairline). It is the rail's own
                  divider, hidden from assistive tech. A tap on it closes More
                  like any tap in the list. Import and Export are not here: the
                  phone leaves them to the desk and the iPad (PHONE-01). */}
              <li className="shell__more-sep" aria-hidden="true">
                <hr className="shell__divider" />
              </li>
              <li>
                <NavLink to="/search" className="shell__place" tabIndex={0}>
                  <SearchIcon />
                  Search
                </NavLink>
              </li>
            </ul>
          </details>
        </nav>
      )}
    </div>
  );
}
