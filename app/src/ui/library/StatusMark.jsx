// The five Status marks (Phase 13, COMP-01): still drawings in App ink that stand beside the words a
// caller writes for a sync state. They are the shell's icon grammar: a 24 viewBox, a 1.5 stroke, no fill,
// hidden from screen readers. A mark takes no words and has no states; the state is said by its caller's
// words (D-16), the mark only repeats it as a shape. Drawn at the icon size, or at the lead line's size
// when `lead` is set (the State block, Phase 17).
//
// The paths are the board's own (sketch 018, actions-and-places.html, "Bar status item, with its five
// Status marks"). An unknown kind is a caller bug and throws.
import './StatusMark.css';

const SHAPES = {
  'up-to-date': <path d="M5 12.5l4.5 4.5L19 7.5" />,
  waiting: <circle cx="12" cy="12" r="7" />,
  sending: (
    <>
      <path d="M12 20V5" />
      <path d="M6 11l6-6 6 6" />
    </>
  ),
  offline: (
    <>
      <circle cx="12" cy="12" r="7" />
      <line x1="7.05" y1="7.05" x2="16.95" y2="16.95" />
    </>
  ),
  attention: (
    <>
      <path d="M12 4.5v10" />
      <circle cx="12" cy="19" r="1.2" />
    </>
  ),
};

export function StatusMark({ kind, lead = false }) {
  if (!(kind in SHAPES)) throw new Error(`StatusMark: unknown kind "${kind}"; use ${Object.keys(SHAPES).join(', ')}`);
  return (
    <svg className={lead ? 'sc-state__mark' : 'sc-mark'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {SHAPES[kind]}
    </svg>
  );
}
