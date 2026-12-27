import { creationTitle } from '../domain/creation.js';
import { checkedWhen, recordName } from '../domain/syncState.js';

// What the page says about a version's one kept draft (OD_Draft and OD_Other, approved by Mark 2026-12-23; `edit` is
// his answer of that day, decide-words-edit-open-in-another-tab). An `ask` is what the maker pressed: { act, batchId },
// where `act` is one of ACTS' keys and `batchId` the batch that button acts on. It may travel in route state, so it
// holds no words.
export const DRAFT_KEPT_STATUS = 'Draft kept. Cancel discards it.';
export const DRAFT_DISCARDED_STATUS = 'Draft discarded.';
export const DRAFT_NOT_DISCARDED_STATUS = 'Couldn’t discard the draft. Try again.';
export const DRAFT_GONE_STATUS = 'This draft is already gone.';
// Another draft has taken the kept-draft block: said in the block, and in place of the first Discard.
export const DRAFT_SWAPPED = 'A different draft is shown now.';
export const DRAFT_SWAPPED_STATUS = 'This is a different draft. Read it, then press Discard again.';
// Rename is open for this recipe in a window on a build from before 17.1, which can't refuse (D-19).
export const RENAME_ELSEWHERE_STATUS = 'This recipe is open in another tab. Save or cancel it there before renaming it.';

// `draft` is no button: the page opened itself on the kept draft (Go to draft, a link, a reload). `edit` is Edit refused
// with no edit kept. `discard` is the kept draft's own Discard, refused, and is never an ask. Nor is `leave`, a link or
// Back that would leave the recipe.
const ACTS = {
  draft: 'opening the draft here',
  next: 'opening Next version',
  batch: 'recording a batch',
  correct: 'correcting a batch',
  tasting: 'recording a tasting',
  edit: 'opening Edit',
  leave: 'leaving this page',
  discard: 'discarding the draft here',
};

// The version's pen is open in another tab: nothing opened here.
export function openElsewhereStatus({ act }) {
  return `This version is open in another tab. Save or cancel it there before ${ACTS[act]}.`;
}

// Rename holds words the store does not, and what was pressed would leave the form: it goes to the Edit page, which
// draws none, or out of the recipe.
export function renameHeldStatus(name, { act }) {
  return `Save or cancel your changes to ${creationTitle(name)} before ${ACTS[act]}.`;
}

// The kind word a kept draft is named by.
export function draftKindWord(record) {
  const tasting = record.kind === 'amend' && record.amendOpener === 'record-a-tasting';
  return { plan: 'Next version', record: 'Batch', amend: tasting ? 'Tasting' : 'Batch', edit: 'Edit', create: 'New recipe' }[record.kind];
}

// The kinds whose form the phone does not open (TR_Drafts, part 4).
const WIDE_ONLY = ['plan', 'edit', 'create'];

// One row of "Drafts in this browser" on This device (TR_Drafts, approved words): `row` is one keptDrafts answers,
// `held` how many changes from other devices wait for this draft, `narrow` below 724, `now` the present time (ms).
// `importing` is "Before importing" (TR_Import), where each row says what to do. `open` is the link's words, null where
// the phone cannot open the draft.
export function keptRowWords(row, { held, narrow, now, importing = false }) {
  const word = draftKindWord({ kind: row.kind, amendOpener: row.opener });
  const typed = Number.isNaN(Date.parse(row.typedAt)) ? 'date unknown' : checkedWhen(row.typedAt, now);
  const said = [`${word} draft ${row.fits ? 'kept' : 'no longer fits'}. Last typed ${typed}.`];
  if (importing) said.push(row.fits ? 'Save or cancel it.' : 'Discard it.');
  if (held === 1) said.push('A change from another device waits for it.');
  if (held > 1) said.push(`${held} changes from other devices wait for it.`);
  const wider = narrow && row.fits && WIDE_ONLY.includes(row.kind);
  if (wider) said.push('Finish it in a wider window.');
  return { what: row.kind === 'create' ? creationTitle(row.name) : recordName(row), happened: said.join(' '), open: wider ? null : 'Go to draft' };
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
