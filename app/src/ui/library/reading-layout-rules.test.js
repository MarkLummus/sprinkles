// Pins sketch 018 decision 42 (Phase 15, approved with round 3, D-15): inside a Reading layout a titled
// block (the Result line's .sc-advice) stands 20px (--gap-m) below a paragraph, a Steps list or another
// titled block, and a paragraph or Steps list after a titled block stands 12px (--gap-s) below it. No new
// token. Node has no layout engine, so the stylesheet is read as text through readAllRules, as
// button-box-hold.test.js does; the measured result (paragraph to block 20, block to block 20, block to
// Steps 12) is the board's, held on the policy page by plan 15-08's conformance.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readAllRules } from '../../styles/css-source.js';

const LIBRARY_DIR = path.dirname(fileURLToPath(import.meta.url));
const RULES = readAllRules(readFileSync(path.join(LIBRARY_DIR, 'ReadingLayout.css'), 'utf8'));

const parts = (selector) => selector.split(',').map((part) => part.trim().replace(/\s+/g, ' '));
const ruleWithParts = (wanted) =>
  RULES.find((rule) => !rule.media && parts(rule.selector).length === wanted.length && wanted.every((part) => parts(rule.selector).includes(part)));
const declarations = (rule) =>
  Object.fromEntries(
    rule.declarations
      .split(';')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => [entry.slice(0, entry.indexOf(':')).trim(), entry.slice(entry.indexOf(':') + 1).trim()]),
  );

describe('ReadingLayout.css, decision 42: a titled block in a Reading layout', () => {
  it('a titled block stands var(--gap-m) below a paragraph, a Steps list or another titled block', () => {
    const rule = ruleWithParts([
      '.sc-read .sc-body + .sc-advice',
      '.sc-read .sc-steps + .sc-advice',
      '.sc-read .sc-advice + .sc-advice',
    ]);
    expect(rule, 'no rule for a titled block after a paragraph, a Steps list or a titled block').toBeDefined();
    expect(declarations(rule)).toEqual({ 'margin-top': 'var(--gap-m)' });
  });

  it('a paragraph or Steps list after a titled block stands var(--gap-s) below it', () => {
    const rule = ruleWithParts(['.sc-read .sc-advice + .sc-body', '.sc-read .sc-advice + .sc-steps']);
    expect(rule, 'no rule for a paragraph or Steps list after a titled block').toBeDefined();
    expect(declarations(rule)).toEqual({ 'margin-top': 'var(--gap-s)' });
  });
});

describe('ReadingLayout.css, decision 44: a Reading layout with no date', () => {
  it('what follows the Page title stands var(--gap-m) below it', () => {
    const rule = ruleWithParts(['.sc-read--undated .sc-h1 + *']);
    expect(rule, 'no rule for what follows the Page title of an undated layout').toBeDefined();
    expect(declarations(rule)).toEqual({ 'margin-top': 'var(--gap-m)' });
  });
});
