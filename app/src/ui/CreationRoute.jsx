import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { repository } from '../store/repository.js';
import { draftMatchesCreate, newestDraft } from '../domain/draft.js';
import { NEW_RECIPE_PATH, NOTEBOOK_PLACE_PATH } from './notebookPaths.js';
import { CreationPage } from './CreationPage.jsx';
import { usePlace } from './placeContext.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';

// What the editing place asks of one opening of an editor (17.1), and where the page goes when it loses the place: `at`,
// where its Cancel leads; `again` comes back to this address. CreationPage puts its own three in `page` once it is
// drawn; until then an opening that loses the place ends here. `close` draws nothing, at once, and `unclaim` lets go of
// the version's claim after the last write (Edit only).
export function editorForm({ navigate, at, here, close, unclaim = () => null }) {
  const form = {
    at,
    again: () => navigate(here, { flushSync: true }),
    page: null,
    // Whether this opening has ended: the place lost, no editor to open, or the page left.
    over: false,
    // The claim's end, while it is let go.
    ending: null,
    // Ends this opening. `saving` is a Save that is out, which the claim waits for.
    end(saving) {
      form.over = true;
      form.ending ??= unclaim(saving);
      return form.ending ?? undefined;
    },
    // Another window has the place: the editor goes, its draft as it is, and the page goes where Cancel leads.
    leave(saving) {
      const done = form.end(saving);
      flushSync(close);
      navigate(at, { replace: true, flushSync: true });
      return done;
    },
    saving: () => form.page?.saving(),
    untouched: () => form.page?.untouched() ?? false,
    putAway() {
      if (form.over) return form.ending ? { done: form.ending } : null;
      if (form.page) return form.page.putAway();
      return { kind: 'empty', at, again: form.again, done: form.leave() };
    },
  };
  return form;
}

// The /notebook/new wrapper (Phase 10, D-01, D-02): the creation editor has
// one fixed address that holds no id, so this finds the kept create draft the
// address stands for. It reads the drafts once, in a component effect (not a
// route loader: the router is built before the store seeds, the reason
// NotebookRedirects.jsx gives), keeps the newest record the create check
// accepts, and mounts the editor keyed by that record's versionId. With none,
// or when the read fails, it replaces the address with the Notebook, silently.
//
// Before it reads it takes the editing place (17.1): one window of a browser has a form open, so two never edit one
// creation. Refused, the address goes to the Notebook with the Shell's notice, and Use it here comes back.
//
// Start opens the editor with the route state { started: true } (a flag, never
// text). It is read once, at first render, and passed on as justStarted so the
// editor does not announce 'Draft kept' right after Start; the entry's state is
// then replaced with null, so a reload announces it. This does not read the
// drafts again: that effect's dependency list stays empty.
export function CreationRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const place = usePlace();
  // The editor's record and what the place asks of this opening; null with no editor drawn.
  const [opened, setOpened] = useState(null);
  const startedRef = useRef(null);
  if (startedRef.current === null) startedRef.current = location.state?.started === true;
  const startedClearedRef = useRef(false);

  useEffect(() => {
    if (!startedRef.current || startedClearedRef.current) return;
    startedClearedRef.current = true;
    navigate({ pathname: location.pathname }, { replace: true, state: null });
    // The flag is used once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const form = editorForm({ navigate, at: NOTEBOOK_PLACE_PATH, here: NEW_RECIPE_PATH, close: () => setOpened(null) });
    const placing = place.take(form);
    const give = () => placing.then((release) => release?.());
    const away = () => {
      form.end();
      navigate(NOTEBOOK_PLACE_PATH, { replace: true });
    };
    async function open() {
      const release = await placing;
      if (form.over) return;
      const found = newestDraft((await repository.listDrafts()).filter(draftMatchesCreate));
      if (form.over) return;
      if (!found) {
        away();
        return;
      }
      if (release) {
        setOpened({ record: found, form });
        return;
      }
      place.refused(form.again, { pressed: false, at: NOTEBOOK_PLACE_PATH });
      away();
    }
    open().catch(() => {
      if (!form.over) away();
    });
    return () => {
      form.end();
      // Called in the cleanup itself, while the editor's writer is still listed: the place goes after the last write.
      flushAllKeptDrafts().then(give, give);
    };
    // One opening a mount; another would drop the open form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (opened === null) return null;
  const { record, form } = opened;
  return <CreationPage key={record.versionId} record={record} justStarted={startedRef.current} placeForm={form} />;
}
