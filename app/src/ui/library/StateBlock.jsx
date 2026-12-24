// The library State block (Phase 13, COMP-01, A7): the one place a page says what is true now and offers
// the one action. A Status mark at the lead line's size, the Lead, one line of detail, a Result line once
// the caller has an answer, and at most one Button at the right. The state is said in the Lead's words
// first and the mark's shape second; nothing is carried by colour. Every word is the caller's (D-16); a
// caller chooses a mark and words, never a class or a style (D-07).
//
// `action` takes one library Button element. An array or a Fragment is a second action and a caller
// bug, so it throws, as an unknown mark does through StatusMark. The caller moves focus to the Lead after
// an action through `leadRef`; `leadState` is the stills' hook (the board's focused Lead), which a page
// never sets: React leaves an undefined attribute out of the markup.
import { Fragment, isValidElement } from 'react';
import './StateBlock.css';
import { Body } from './Body.jsx';
import { Heading } from './Heading.jsx';
import { ResultLine } from './ResultLine.jsx';
import { StatusMark } from './StatusMark.jsx';

// `entries` is a list of { label, text } drawn after the detail, both as text (TR_Draft's kept words).
// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function StateBlock({ mark, lead, leadRef, leadState, detail, entries, result, action, className, style }) {
  if (Array.isArray(action) || (isValidElement(action) && action.type === Fragment)) {
    throw new Error('StateBlock: action takes one element; a State block offers at most one action');
  }
  return (
    <section className={entries?.length > 0 ? 'sc-state sc-state--entries' : 'sc-state'}>
      <StatusMark kind={mark} lead />
      <div className="sc-state__words">
        <Heading kind="lead" ref={leadRef} data-state={leadState}>
          {lead}
        </Heading>
        <Body>{detail}</Body>
        {entries?.length > 0 && (
          <dl className="sc-state__entries">
            {entries.map(({ label, text }, i) => (
              <Fragment key={i}>
                <dt>{label}</dt>
                <dd>{text}</dd>
              </Fragment>
            ))}
          </dl>
        )}
        <ResultLine>{result}</ResultLine>
      </div>
      {action}
    </section>
  );
}
