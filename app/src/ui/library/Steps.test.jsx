// @vitest-environment jsdom
//
// The library Steps (Phase 14, COMP-01, D-07, sketch 018 decision 39): an ordered list a person follows,
// each step a drawn number in its own column and a Body paragraph, led by the step's name when it has one.
// Words render as text, a caller never reaches the class or the style. jsdom, mounted through React's real
// render cycle.
import { describe, it, expect } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Steps, Step } from './Steps.jsx';

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return {
    node: container.firstElementChild,
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe('library Steps', () => {
  it('renders one ol.sc-steps with role="list" and one li.sc-step per Step, each a hidden number then a Body paragraph', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step>First words.</Step>
        <Step>Second words.</Step>
        <Step>Third words.</Step>
      </Steps>,
    );
    expect(node.tagName).toBe('OL');
    expect(node.className).toBe('sc-steps');
    expect(node.getAttribute('role')).toBe('list');
    const items = [...node.children];
    expect(items.map((li) => li.tagName)).toEqual(['LI', 'LI', 'LI']);
    expect(items.map((li) => li.className)).toEqual(['sc-step', 'sc-step', 'sc-step']);
    items.forEach((li, i) => {
      expect(li.children).toHaveLength(2);
      const [n, words] = li.children;
      expect(n.tagName).toBe('SPAN');
      expect(n.className).toBe('sc-step__n');
      expect(n.getAttribute('aria-hidden')).toBe('true');
      expect(n.textContent).toBe(String(i + 1));
      expect(words.tagName).toBe('P');
      expect(words.className).toBe('sc-body');
    });
    unmount();
  });

  it('puts a lead in span.sc-step__lead as the paragraph\'s first child, then a space, then the words', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step lead="End the sign-in.">Go to Users.</Step>
      </Steps>,
    );
    const p = node.querySelector('p.sc-body');
    const lead = p.firstElementChild;
    expect(p.firstChild).toBe(lead);
    expect(lead.tagName).toBe('SPAN');
    expect(lead.className).toBe('sc-step__lead');
    expect(lead.textContent).toBe('End the sign-in.');
    expect(p.textContent).toBe('End the sign-in. Go to Users.');
    unmount();
  });

  it('renders no lead span for a Step without a lead', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step>Open Settings.</Step>
      </Steps>,
    );
    expect(node.querySelector('.sc-step__lead')).toBeNull();
    expect(node.querySelector('p.sc-body').textContent).toBe('Open Settings.');
    unmount();
  });

  it('renders no lead span and no leading space for an empty lead', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step lead="">Words.</Step>
      </Steps>,
    );
    expect(node.querySelector('.sc-step__lead')).toBeNull();
    expect(node.querySelector('p.sc-body').textContent).toBe('Words.');
    unmount();
  });

  it('renders words and lead as text, never as markup', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step lead="<i>lead</i>">{'<b>x</b>'}</Step>
      </Steps>,
    );
    expect(node.querySelector('b')).toBeNull();
    expect(node.querySelector('i')).toBeNull();
    expect(node.querySelector('p.sc-body').textContent).toBe('<i>lead</i> <b>x</b>');
    unmount();
  });

  it('drops className and style from Steps and from Step', () => {
    const { node, unmount } = mount(
      <Steps className="mine" style={{ color: 'red' }}>
        <Step className="mine" style={{ color: 'red' }}>
          Words.
        </Step>
      </Steps>,
    );
    expect(node.className).toBe('sc-steps');
    expect(node.hasAttribute('style')).toBe(false);
    const p = node.querySelector('p');
    expect(p.className).toBe('sc-body');
    expect(p.hasAttribute('style')).toBe(false);
    unmount();
  });

  it('numbers only real children: a null child between two Steps gives two items, numbered 1 and 2', () => {
    const { node, unmount } = mount(
      <Steps>
        <Step>One.</Step>
        {null}
        <Step>Two.</Step>
      </Steps>,
    );
    const items = [...node.children];
    expect(items).toHaveLength(2);
    expect(items.map((li) => li.querySelector('.sc-step__n').textContent)).toEqual(['1', '2']);
    unmount();
  });
});
