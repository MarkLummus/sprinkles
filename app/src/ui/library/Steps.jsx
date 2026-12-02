// The library Steps (Phase 14, COMP-01, D-07, sketch 018 decision 39): numbered steps a person follows in
// order. An ordered list that keeps role="list", because WebKit drops the list role once the marker is gone;
// the drawn number is aria-hidden, so the list's own structure carries the order. A step is a Body
// paragraph, led by the step's name in 600 when it has one. Words are the caller's and render as text; a
// caller chooses words and a lead, never a class or a style.
import { Children, isValidElement } from 'react';
import './Steps.css';
import { Body } from './Body.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function Steps({ children, className, style }) {
  return (
    <ol className="sc-steps" role="list">
      {Children.toArray(children).map((child, i) => (
        <li className="sc-step" key={isValidElement(child) ? child.key : i}>
          <span className="sc-step__n" aria-hidden="true">
            {i + 1}
          </span>
          {child}
        </li>
      ))}
    </ol>
  );
}

// An empty or missing lead adds no span and no space, so the paragraph's text is exactly its words.
// eslint-disable-next-line no-unused-vars
export function Step({ lead, children, className, style }) {
  return (
    <Body>
      {lead ? (
        <>
          <span className="sc-step__lead">{lead}</span>{' '}
        </>
      ) : null}
      {children}
    </Body>
  );
}
