import { useEffect, useRef } from 'react';
import { versionsForRecipe } from '../domain/lineage.js';

// The route-intent job (Phase 8 cut 7): consume-once askers that wait for the
// page's records. Home and the band ask the page to open a pen through route
// state; this hook reads the requests and calls the opener it was given, which
// brings a kept draft back in the pen's place (useKeptDraft's openDraft). The
// hook never opens a pen itself.
export function useRouteIntents({
  location,
  navigate,
  batchId,
  batches,
  versions,
  drafts,
  version,
  onStartAmending,
  onStartDeveloping,
  onAsked,
}) {
  // The band's Record tasting, pressed on an older batch's address, moves
  // to the awaiting batch's own address and sets this (handleStartTasting);
  // the effect below opens the pen once that page instance has its batches.
  const startTastingOnMount = Boolean(location.state?.startTasting);
  // Home's Next version sets this; the effect below asks for the Next version pen.
  const startNextVersionOnMount = Boolean(location.state?.startNextVersion);
  // A press that was sent here from another address of this version, or back from
  // the edit page: what was pressed (draftNotice.js's ask), so the notice names it.
  const asked = location.state?.asked ?? null;
  const askedConsumedRef = useRef(false);
  useEffect(() => {
    if (!asked || askedConsumedRef.current || !version) return;
    askedConsumedRef.current = true;
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    onAsked(asked);
    // Used once; the opener is that of the render that brought the version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, version]);

  // Opens the pen the band's Record tasting asked for across a remount
  // (route state, the focusBatch pattern: the router keys RecipePage by
  // address, so state is all that crosses). Consumed once: the entry's
  // state is replaced with null, so Back or a reload never reopens a pen.
  // A batch that is gone or tasted by then consumes it too, so no later re-read
  // can open the pen.
  const startTastingConsumedRef = useRef(false);
  useEffect(() => {
    if (!startTastingOnMount || startTastingConsumedRef.current || !version || !batchId) return;
    startTastingConsumedRef.current = true;
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    const target = batches.find((batch) => batch.id === batchId);
    if (!target || target.tasting) return;
    onStartAmending(target, { opener: 'record-a-tasting' });
    // Used once; the opener is that of the render that brought the version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startTastingOnMount, version, batchId, batches]);

  // Opens the Next version pen Home's Next version asked for, the startTasting
  // effect's pattern: used once, the entry's state replaced with null before
  // the pen opens, so Back, Forward or a reload never reopens it. A draft kept
  // on another version of this recipe wins: nothing is asked for (this
  // version's own is met by the opener). The pen itself is the button's own,
  // through handleStartDeveloping.
  const startNextVersionConsumedRef = useRef(false);
  useEffect(() => {
    if (!startNextVersionOnMount || startNextVersionConsumedRef.current) return;
    if (!version) return;
    startNextVersionConsumedRef.current = true;
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    const recipeVersionIds = new Set(versionsForRecipe(versions, version.recipeId).map((candidate) => candidate.id));
    if (drafts.some((record) => record.versionId !== version.id && recipeVersionIds.has(record.versionId))) return;
    onStartDeveloping();
    // Used once; the opener is that of the render that brought the version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startNextVersionOnMount, versions, drafts, version]);
}
