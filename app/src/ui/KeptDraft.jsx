import { DRAFT_SWAPPED, draftKindWord } from './draftNotice.js';
import { StateBlock } from './library/StateBlock.jsx';
import { keptWords } from '../domain/keptWords.js';
import { Button } from './library/Button.jsx';

export const misfitLead = (record) => `${draftKindWord(record)} draft no longer fits`;
export const misfitSpoken = (record, swapped) => `${misfitLead(record)}${swapped ? `. ${DRAFT_SWAPPED}` : ''}`;

export function KeptDraft({ record, swapped, version, batches, catalog, library, onDiscard }) {
  const what = record.kind === 'amend' ? 'batch' : 'version';
  return (
    <StateBlock
      mark="attention"
      lead={misfitLead(record)}
      detail={`${swapped ? `${DRAFT_SWAPPED} ` : ''}It can’t be opened on this ${what} any more. Your words stay here until you discard them.`}
      entries={keptWords(record, { version, batches, catalog, library })}
      action={<Button variant="outline" onClick={onDiscard}>Discard</Button>}
    />
  );
}
