// Counts in words, shared by Home and the two places (sketch 012: counts in
// words only, no tally marks on a list whose job is finding). The marks beside
// a count are decorative, so the count is never carried by marks alone
// (UX1-03).

// batchCountWords(n) -> the batch tally's count in words (D-11, D-19, UX1-03).
export function batchCountWords(count) {
  if (count === 0) return 'not yet made';
  return `${count} batch${count === 1 ? '' : 'es'}`;
}

export function versionCountWords(count) {
  return `${count} version${count === 1 ? '' : 's'}`;
}

export function recipeCountWords(count) {
  return `${count} recipe${count === 1 ? '' : 's'}`;
}

// 'N ingredients' unfiltered ('1 ingredient' for exactly one), 'N of M
// ingredients' while a filter is on.
export function ingredientCountWords(shown, total, filtered) {
  if (filtered) return `${shown} of ${total} ingredients`;
  return `${shown} ingredient${shown === 1 ? '' : 's'}`;
}

// The kinds an Import counts, in the order its panel names them.
const IMPORT_KINDS = [
  ['recipes', 'recipe', 'recipes'],
  ['versions', 'version', 'versions'],
  ['batches', 'batch', 'batches'],
  ['library', 'ingredient', 'ingredients'],
  ['scales', 'scale', 'scales'],
  ['problems', 'problem', 'problems'],
  ['styles', 'style', 'styles'],
  ['machines', 'machine', 'machines'],
];

// importPanelWords(answer) -> what the Import panel says of a good Import (261225-041, board TR_Import): { title,
// lines, added }, from importStore's counts by table. A kind counted zero is left out; `added` is false when the file
// held nothing this device lacked.
export function importPanelWords({ added = {}, here = {} }) {
  const counted = (counts) =>
    IMPORT_KINDS.filter(([kind]) => counts[kind] > 0)
      .map(([kind, one, many]) => `${counts[kind]} ${counts[kind] === 1 ? one : many}`)
      .join(', ');
  const more = counted(added);
  if (more === '') return { title: 'Nothing to add', lines: ['Everything in this file is already here.'], added: false };
  const already = counted(here);
  return { title: 'File imported', lines: [`Added: ${more}`, ...(already ? [`Already here, not changed: ${already}`] : [])], added: true };
}
