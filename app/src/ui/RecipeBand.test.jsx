// @vitest-environment jsdom
//
// RecipeBand (D-12, 03.5-04 Task 1): the band's recipe column — the
// recipe record's name and description, and Rename edited inline, Cancel
// first then Save, saving only the recipe record through the seam. No
// version state, no penDraft, no Why. renderToStaticMarkup runs no
// effects and no interaction, so the open/blocked states are driven by
// the component's own initiallyRenaming/initialError test props, the same
// convention this file's own read_first names (VersionRow's
// versionLineBlockedAttempt/versionLineError precedent, applied here to
// state RecipeBand owns itself rather than state a parent threads down).
//
// The last block draws the band in a DOM, under an editing place that refuses (17.1).
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RecipeBand } from './RecipeBand.jsx';
import { GRANTED, PlaceContext } from './placeContext.js';
import { RECIPE_NAME_REQUIRED } from '../domain/recipe.js';

function makeRecipe(overrides = {}) {
  return { id: 'r1', name: 'Olive Oil Ice Cream, circulator', description: 'Scaled 0.8× from the 1 kg formula.', ...overrides };
}

describe('RecipeBand — closed', () => {
  it('renders an h1 with the recipe name, a paragraph with the description, one Rename button, an aria-hidden rail mark, and no "Notebook" text', () => {
    const markup = renderToStaticMarkup(<RecipeBand recipe={makeRecipe()} onSave={() => Promise.resolve()} />);
    expect(markup).toMatch(/<h1[^>]*>Olive Oil Ice Cream, circulator<\/h1>/);
    expect(markup).toContain('Scaled 0.8× from the 1 kg formula.');
    const renameButtons = markup.match(/>Rename</g) ?? [];
    expect(renameButtons).toHaveLength(1);
    expect(markup).toMatch(/aria-hidden="true"[^>]*notebook-recipe__rail/);
    expect(markup).not.toContain('Notebook');
  });

  it('omits the description paragraph when the recipe has none', () => {
    const markup = renderToStaticMarkup(<RecipeBand recipe={makeRecipe({ description: '' })} onSave={() => Promise.resolve()} />);
    expect(markup).not.toContain('notebook-recipe__description');
  });
});

describe('RecipeBand — open (Rename, D-12)', () => {
  it('renders a text field labelled Recipe name holding the name, a textarea labelled Recipe description holding the description, and Cancel then Save in DOM order', () => {
    const markup = renderToStaticMarkup(
      <RecipeBand recipe={makeRecipe()} onSave={() => Promise.resolve()} initiallyRenaming />,
    );
    expect(markup).toMatch(/<textarea[^>]*aria-label="Recipe name"[^>]*>Olive Oil Ice Cream, circulator<\/textarea>/);
    expect(markup).toMatch(/aria-label="Recipe description"[^>]*>Scaled 0\.8× from the 1 kg formula\.</);
    const cancelIndex = markup.indexOf('>Cancel<');
    const saveIndex = markup.indexOf('>Save<');
    expect(cancelIndex).toBeGreaterThan(-1);
    expect(saveIndex).toBeGreaterThan(cancelIndex);
  });
});

describe('RecipeBand — blocked (a blank name is refused, D-12)', () => {
  it('renders the refusal sentence and marks the name field invalid', () => {
    const markup = renderToStaticMarkup(
      <RecipeBand
        recipe={makeRecipe()}
        onSave={() => Promise.resolve()}
        initiallyRenaming
        initialError={RECIPE_NAME_REQUIRED}
      />,
    );
    expect(markup).toContain(RECIPE_NAME_REQUIRED);
    expect(markup).toMatch(/aria-label="Recipe name"[^>]*aria-invalid="true"/);
    expect(markup).toMatch(/aria-describedby="[^"]+"/);
  });
});

// Quick task 261001-doi: WebKit without Safari's tab-to-highlight preference
// Tabs only into text entry and into controls that carry an explicit
// tabindex — the same rule as every link, recorded in .claude/CLAUDE.md
// (the cause is spelled out in Segmented.test.jsx). Pinned on rendered
// markup: the attribute's whole effect is in the DOM WebKit reads.
describe('RecipeBand — every button carries an explicit tabindex (quick task 261001-doi)', () => {
  it('reading renders the one Rename button, tabindex="0"', () => {
    const markup = renderToStaticMarkup(<RecipeBand recipe={makeRecipe()} onSave={() => Promise.resolve()} />);
    const tags = markup.match(/<button\b[^>]*>/g);
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain('tabindex="0"');
  });

  it('renaming renders Cancel and Save, each tabindex="0"', () => {
    const markup = renderToStaticMarkup(
      <RecipeBand recipe={makeRecipe()} onSave={() => Promise.resolve()} initiallyRenaming />,
    );
    const tags = markup.match(/<button\b[^>]*>/g);
    expect(tags).toHaveLength(2);
    for (const tag of tags) {
      expect(tag).toContain('tabindex="0"');
    }
  });
});

// A pen's own move makes a new page, and the form goes along. Refused there, it must stay: nobody pressed Rename.
describe('RecipeBand — a Rename carried from another address and refused the editing place', () => {
  it.each([
    ['with words', { name: 'Typed there', description: 'd' }],
    ['with nothing changed', { name: 'a', description: 'd' }],
  ])('%s: it stays open, and the notice offers the place without taking focus', async (_name, fields) => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const refused = vi.fn();
    const place = { ...GRANTED, take: () => Promise.resolve(null), refused };
    const container = document.createElement('div');
    const root = createRoot(container);
    const recipe = makeRecipe({ name: 'a', description: 'd' });
    await act(async () =>
      root.render(
        <PlaceContext.Provider value={place}>
          <RecipeBand recipe={recipe} onSave={() => Promise.resolve()} carried={{ fields, filledFrom: recipe }} />
        </PlaceContext.Provider>,
      ),
    );
    expect(container.querySelector('textarea[aria-label="Recipe name"]').value).toBe(fields.name);
    expect(refused).toHaveBeenCalledTimes(1);
    expect(refused.mock.calls[0][1]).toEqual({ pressed: false });
    await act(async () => root.unmount());
  });
});
