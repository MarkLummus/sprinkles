// What the page says about a version's one kept draft (OD_Draft and OD_Other, approved by Mark 2026-12-23; `edit` is
// his answer of that day, decide-words-edit-open-in-another-tab). An `ask` is what the maker pressed: { act, batchId },
// where `act` is one of ACTS' keys and `batchId` the batch that button acts on. It may travel in route state, so it
// holds no words.
export const DRAFT_KEPT_STATUS = 'Draft kept. Cancel discards it.';
export const DRAFT_DISCARDED_STATUS = 'Draft discarded.';
export const DRAFT_NOT_DISCARDED_STATUS = 'Couldn’t discard the draft. Try again.';
export const DRAFT_GONE_STATUS = 'This draft is already gone.';

// `draft` is no button: the page opened itself on the kept draft (Go to draft, a link, a reload). `edit` is Edit refused
// with no edit kept. `discard` is the kept draft's own Discard, refused, and is never an ask.
const ACTS = {
  draft: 'opening the draft here',
  next: 'opening Next version',
  batch: 'recording a batch',
  correct: 'correcting a batch',
  tasting: 'recording a tasting',
  edit: 'opening Edit',
  discard: 'discarding the draft here',
};

// The version's pen is open in another tab: nothing opened here.
export function openElsewhereStatus({ act }) {
  return `This version is open in another tab. Save or cancel it there before ${ACTS[act]}.`;
}

// The kind word a kept draft is named by.
export function draftKindWord(record) {
  const tasting = record.kind === 'amend' && record.amendOpener === 'record-a-tasting';
  return { plan: 'Next version', record: 'Batch', amend: tasting ? 'Tasting' : 'Batch', edit: 'Edit' }[record.kind];
}

// The kept draft no longer fits, so the form pressed is refused (TR_Draft, part 3).
export function misfitStatus(record, { act }) {
  return `${draftKindWord(record)} draft kept. Discard it before ${ACTS[act]}.`;
}

// The kept draft that opened. Its own button, and the page itself, get the plain sentence; another button's names both.
// So does `edit`: the other tab let go before the page could say it was refused, and Edit opens no kept words.
export function keptDraftStatus(record, { act, batchId }) {
  const amend = record.kind === 'amend';
  const tasting = amend && record.amendOpener === 'record-a-tasting';
  const own =
    act === 'draft' ||
    act === 'edit' ||
    (act === 'next' && record.kind === 'plan') ||
    (act === 'batch' && record.kind === 'record') ||
    ((act === 'correct' || act === 'tasting') && amend && record.amendingBatchId === batchId);
  if (own) return DRAFT_KEPT_STATUS;
  let words = ACTS[act];
  if (act === 'correct' && amend) words = 'correcting another batch';
  if (act === 'tasting' && tasting) words = 'recording another tasting';
  return `${draftKindWord(record)} draft kept. Save or cancel it before ${words}.`;
}
