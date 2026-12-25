// 261224-gjd (TR_Draft): the words of a kept pen draft that no longer fits its version, as the page lists them. Pure:
// runs under Vitest's node environment.
import { describe, expect, it } from 'vitest';
import { keptWords } from './keptWords.js';
import { penDraftFromVersion, removePenNote, setPenNoteText, setPenStepField, setPenStepTarget, togglePenLine, togglePenStepRemoved, togglePenStepUses } from './penDraft.js';
import { blankRecordDraft, draftFromBatch, setAsMadePortion, setStepChange } from './recordDraft.js';
import { addStep, liveSteps, moveRow, moveStep, normalizeAllocation, placeRow, removeStep, removeTarget, setLineGrams, setStepField, setTarget, toggleStepUses } from './creationSteps.js';
import { addNote, addProblem, addRow, addScale, applyStyle, clearStyle, normalizeCreateDraft, removeNote, removeProblem, removeRow, removeScale, setBandEnd, updateNote, updateProblem, updateScale } from './creation.js';
import { draftFromVersion } from './creationSave.js';
import { keptEditBase } from './firstVersion.js';
import { library as LIBRARY } from '../data/library.js';
import { STYLE_ROWS } from '../data/styles.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';

const versions = seedRecipeGroups.flatMap((g) => g.versions);
const batches = seedRecipeGroups.flatMap((g) => g.batches);
const catalog = SEED_CATALOG;
const version = (id) => versions.find((v) => v.id === id);
const ctx = (now) => ({ version: now, batches, catalog });
const coconut = version('coconut-v2');
const olive = version('olive-oil-ice-cream-v1');
const oliveBatch = batches.find((b) => b.versionId === olive.id);
const without = (of, id) => ({ ...of, rows: of.rows.filter((row) => row.id !== id) });
const pairs = (lines) => lines.map((line) => [line.label, line.text]);
const planOf = (payload, typedOn, now = typedOn) => pairs(keptWords({ kind: 'plan', payload, typedOn }, ctx(now)));

describe('a Next version draft', () => {
  it('lists the board\'s words: only what was typed, a lost ingredient by its name', () => {
    const payload = penDraftFromVersion(coconut);
    payload.versionLabel = 'less sweet';
    payload.reason = 'Too sweet after a week.';
    payload.rows['row-02'].portions[0].grams = '30';
    payload.rows['row-03'].portions[0].grams = '88';
    expect(planOf(payload, coconut, without(coconut, 'row-03'))).toEqual([
      ['Version name', 'less sweet'],
      ['Why', 'Too sweet after a week.'],
      ['Sucrose', '30 g'],
      ['Dextrose', '88 g'],
    ]);
  });

  it('every part in the form\'s order, under the form\'s names', () => {
    const base = version('olive-oil-ice-cream-v1');
    let payload = penDraftFromVersion(base);
    payload = { ...payload, versionLabel: 'v', reason: 'why', citedBatchId: oliveBatch.id, sheetTitle: 'Title', sheetDescription: '' };
    payload = setPenNoteText(payload, base, 'beforeYouStart', 1, 'second note, changed');
    payload = removePenNote(payload, 'beforeYouStart', 0);
    payload.rows['row-01'].portions[1].grams = '260';
    payload = togglePenLine(payload, 'row-02', 0);
    payload = setPenStepField(payload, base.method[1].n, 'leadIn', 'Lead');
    payload = setPenStepField(payload, base.method[1].n, 'instruction', 'Stir.');
    payload = setPenStepField(payload, base.method[1].n, 'purpose', 'So that.');
    payload = setPenStepField(payload, base.method[1].n, 'aside', 'Aside.');
    const stepWithTarget = base.method.findIndex((step) => (step.targets ?? []).length > 0);
    if (stepWithTarget >= 0) payload = setPenStepTarget(payload, base.method[stepWithTarget].n, 0, 'value', '99');
    payload = togglePenStepUses(payload, base.method[1].n, 'row-12');
    payload = togglePenStepRemoved(payload, base.method[2].n);
    const lines = planOf(payload, base);
    const labels = lines.map(([label]) => label);
    expect(labels.slice(0, 7)).toEqual(['Version name', 'Why', 'From batch', 'Sheet title', 'Sheet description', 'Before you start', 'Before you start']);
    expect(lines[2][1]).toBe('2 Aug 2026');
    expect(lines[4]).toEqual(['Sheet description', 'Cleared']);
    expect(lines).toContainEqual(['Before you start', 'second note, changed']);
    expect(lines).toContainEqual(['Before you start', `Removed: ${base.authored.beforeYouStart[0].text}`]);
    expect(lines).toContainEqual(['Whole milk, portion 2', '260 g']);
    expect(lines).toContainEqual(['Heavy cream', 'Removed']);
    expect(lines).toContainEqual(['Step 2, lead-in', 'Lead']);
    expect(lines).toContainEqual(['Step 2, instruction', 'Stir.']);
    expect(lines).toContainEqual(['Step 2, purpose', 'So that.']);
    expect(lines).toContainEqual(['Step 2, aside', 'Aside.']);
    if (stepWithTarget >= 0) expect(lines.some(([label, text]) => /target 1$/.test(label) && text.endsWith('99'))).toBe(true);
    expect(labels).toContain('Step 2, uses');
    expect(lines).toContainEqual(['Step 3', 'Removed']);
    expect(labels.indexOf('Whole milk, portion 2')).toBeLessThan(labels.indexOf('Step 2, lead-in'));
  });

  it('a moved step says where it was', () => {
    let payload = penDraftFromVersion(olive);
    payload = moveStep(payload, olive.method[1].n, 'up');
    const lines = planOf(payload, olive);
    expect(lines).toContainEqual(['Step 1', 'was step 2']);
    expect(lines).toContainEqual(['Step 2', 'was step 1']);
  });

  it('a note typed into the words of another note is listed: a note is compared with its own old text', () => {
    const [first, second] = olive.authored.beforeYouStart;
    const typed = setPenNoteText(penDraftFromVersion(olive), olive, 'beforeYouStart', 1, first.text);
    expect(planOf(typed, olive)).toEqual([['Before you start', first.text]]);
    // After a removal the note that is left is still compared with the one it was opened from.
    const removed = setPenNoteText(removePenNote(penDraftFromVersion(olive), 'beforeYouStart', 0), olive, 'beforeYouStart', 0, first.text);
    expect(second.text).not.toBe(first.text);
    expect(planOf(removed, olive)).toEqual([['Before you start', first.text], ['Before you start', `Removed: ${first.text}`]]);
  });

  it('a note removed leaves only its own line, and an emptied one says Cleared', () => {
    const removed = removePenNote(penDraftFromVersion(olive), 'beforeYouStart', 0);
    expect(planOf(removed, olive)).toEqual([['Before you start', `Removed: ${olive.authored.beforeYouStart[0].text}`]]);
    const emptied = setPenNoteText(penDraftFromVersion(olive), olive, 'beforeYouStart', 0, '');
    expect(planOf(emptied, olive)).toEqual([['Before you start', 'Cleared']]);
  });

  it('a name comes from typedOn, then the version, else says the ingredient is no longer here', () => {
    const payload = penDraftFromVersion(coconut);
    payload.rows['row-03'].portions[0].grams = '88';
    expect(planOf(payload, coconut, without(coconut, 'row-03'))).toEqual([['Dextrose', '88 g']]);
    const lines = pairs(keptWords({ kind: 'plan', payload }, ctx(coconut)));
    expect(lines).toContainEqual(['Dextrose', '88 g']);
    // A draft kept before typedOn holds no base: all it holds is listed, the lost row without a name.
    const older = pairs(keptWords({ kind: 'plan', payload }, ctx(without(coconut, 'row-03'))));
    expect(older).toContainEqual(['Ingredient no longer here', '88 g']);
    expect(older.length).toBeGreaterThan(coconut.rows.length - 1);
    expect(older).toContainEqual(['Sheet title', coconut.sheetTitle]);
  });

  it('an untouched draft of every seeded version and batch lists nothing', () => {
    for (const v of versions) expect(keptWords({ kind: 'plan', payload: penDraftFromVersion(v), typedOn: v }, ctx(v))).toEqual([]);
    for (const b of batches) {
      const draft = draftFromBatch(b);
      expect(keptWords({ kind: 'amend', amendingBatchId: b.id, payload: draft, amendBaseline: structuredClone(draft) }, ctx(version(b.versionId)))).toEqual([]);
    }
    expect(keptWords({ kind: 'record', payload: blankRecordDraft(), typedOn: coconut }, ctx(coconut))).toEqual([]);
  });
});

describe('a new batch and a correction', () => {
  it('lists a new batch in the form\'s order, with units, and a number that does not read alone', () => {
    let payload = blankRecordDraft();
    payload = setAsMadePortion(payload, olive, 'row-03', 0, '44');
    payload = setStepChange(payload, olive.method[0].n, { struck: true, line: 'by hand' });
    payload = {
      ...payload,
      churnDate: '2026-12-21', outOfMachineTempC: '-6', churnDurationMinutes: '32', atTheMachine: 'firm', ingredientNotes: 'other milk',
      atDraw: 'Not evaluated', exitConsistency: 'Smooth ribbon', airiness: 'High, airy', nextTimeNote: 'less', tastingOpen: true,
      tastedDate: '2026-12-22', temperingMinutes: 'ten', tastingTempC: '-12', note: 'good', meltTestG: '4', meltStyle: 'Creamy puddle',
      fromFreezer: 'Nothing to note', marks: { [catalog.scales[0].key]: 2 }, defects: ['Icy'], declaredDefects: ['Oily'],
    };
    const scale = catalog.scales.find((row) => row.key === catalog.scales[0].key);
    const lines = pairs(keptWords({ kind: 'record', payload }, ctx(olive)));
    expect(lines.map(([label]) => label)).toEqual([
      `${olive.rows[2].ingredientName}, as made`, 'Step 1', 'Step 1, done differently', 'Churned', 'Out of machine', 'Duration', 'At the machine',
      'Ingredient notes', 'At draw', 'Exit consistency', 'Airiness (estimated)', 'Next time', 'Tasted', 'Tempering', 'Temperature',
      'How did it turn out?', 'Melt test', 'Melt style', 'From freezer', scale.name, 'Any problems?',
    ]);
    const text = Object.fromEntries(lines);
    expect(text[`${olive.rows[2].ingredientName}, as made`]).toBe('44 g');
    expect(text['Step 1']).toBe('Skipped');
    expect(text.Churned).toBe('21 Dec 2026');
    expect(text['Out of machine']).toBe('-6 °C');
    expect(text.Duration).toBe('32 min');
    expect(text.Tempering).toBe('ten');
    expect(text['Melt test']).toBe('4 g lost at 20 min');
    expect(text['Any problems?']).toBe('Icy, Oily');
  });

  it('in Correct, an emptied as-made amount and an emptied step change say Cleared', () => {
    const baseline = draftFromBatch(oliveBatch);
    let payload = draftFromBatch(oliveBatch);
    // Row 3 had one portion, row 1 had two: all of row 3 and one of row 1 are emptied, so row 3's key goes.
    payload = setAsMadePortion(payload, olive, 'row-03', 0, '');
    payload = setAsMadePortion(payload, olive, 'row-01', 1, '');
    // Step 1 was struck only, step 8 a line only: both are taken back, so both keys go.
    payload = setStepChange(payload, 1, { struck: false, line: null });
    payload = setStepChange(payload, 8, { struck: false, line: null });
    // Step 9 keeps its key with the line emptied and the step struck.
    payload = setStepChange(payload, 9, { struck: true, line: null });
    const lines = pairs(keptWords({ kind: 'amend', amendingBatchId: oliveBatch.id, payload, amendBaseline: baseline }, ctx(olive)));
    expect(lines).toEqual([
      ['Whole milk, as made, portion 2', 'Cleared'],
      ['Graza Drizzle, as made', 'Cleared'],
      ['Step 1', 'Cleared'],
      ['Step 8, done differently', 'Cleared'],
      ['Step 9', 'Skipped'],
      ['Step 9, done differently', 'Cleared'],
    ]);
  });

  it('a step the version lost is named as gone', () => {
    const payload = setStepChange(blankRecordDraft(), 4, { struck: false, line: 'slower' });
    const now = { ...olive, method: [] };
    expect(pairs(keptWords({ kind: 'record', payload }, { version: now, batches, catalog }))).toEqual([['Step no longer here, done differently', 'slower']]);
  });

  it('a mark is named from the batch\'s snapshot, then the version, the catalog, else its key; a cleared one says Cleared', () => {
    const baseline = draftFromBatch(oliveBatch);
    const key = Object.keys(baseline.marks)[0];
    const payload = { ...draftFromBatch(oliveBatch), marks: {} };
    const named = [...oliveBatch.snapshot.coreScales, ...oliveBatch.snapshot.declaredAxes].find((scale) => scale.key === key).name;
    expect(pairs(keptWords({ kind: 'amend', amendingBatchId: oliveBatch.id, payload, amendBaseline: baseline }, ctx(olive)))).toContainEqual([named, 'Cleared']);
    const unknown = { ...blankRecordDraft(), marks: { 'nobody-knows': 3 } };
    expect(pairs(keptWords({ kind: 'record', payload: unknown }, ctx(olive)))).toEqual([['nobody-knows', '3']]);
  });
});

// Every non-blank string a payload holds, wherever it is.
const strings = (value, out = [], seen = new Set()) => {
  if (typeof value === 'string') {
    if (value.trim() !== '') out.push(value);
  } else if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    for (const key of Object.keys(value)) strings(value[key], out, seen);
  }
  return out;
};
const nodes = (value, out = []) => {
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      out.push([value, key]);
      nodes(value[key], out);
    }
  }
  return out;
};

describe('a damaged record', () => {
  it('4,000 of them: no throw, and every typed text still in the payload is in the list', () => {
    let seed = 7;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const pick = (from) => from[Math.floor(rnd() * from.length)];
    let missed = 0;
    let typedInAll = 0;
    for (let i = 0; i < 4000; i += 1) {
      const v = pick(versions);
      const b = pick(batches);
      const kind = pick(['plan', 'record', 'amend']);
      const payload = kind === 'plan' ? penDraftFromVersion(v) : kind === 'record' ? blankRecordDraft() : draftFromBatch(b);
      const record = {
        kind,
        versionId: v.id,
        payload,
        amendingBatchId: kind === 'amend' ? b.id : null,
        amendBaseline: kind === 'amend' ? draftFromBatch(b) : null,
        typedOn: pick([v, v, undefined, null, 'x', {}, { rows: 3 }, pick(versions)]),
      };
      const typed = [];
      const word = () => {
        const next = `typed ${i} ${typed.length}`;
        typed.push(next);
        return next;
      };
      for (let k = 0; k < 3; k += 1) {
        const all = nodes(record.payload);
        if (all.length === 0) break;
        // Ids are picked, never typed: a use, a cited batch, where a note came from.
        const [holder, key] = pick(all.filter(([h, name]) => !['citedBatchId', 'inheritedFrom', 'uses'].includes(name) && !all.some(([o, n]) => n === 'uses' && o[n] === h)));
        holder[key] = pick([word, word, word, () => null, () => 7, () => [], () => ({ extra: word() }), () => [word(), null], () => [{ deep: { er: word() } }]])();
      }
      if (rnd() < 0.3 && record.payload && typeof record.payload === 'object') record.payload.laterField = pick([word, () => ({ a: [word()] })])();
      if (rnd() < 0.03) record.payload = word();
      if (rnd() < 0.05 && record.payload && typeof record.payload === 'object') record.amendBaseline = pick([null, 'x', 5, []]);
      const still = strings(record.payload).filter((s) => typed.includes(s));
      const lines = keptWords(record, ctx(pick([v, null, undefined])));
      const listed = lines.map((line) => line.text).join('\n');
      for (const line of lines) expect([typeof line.label, typeof line.text]).toEqual(['string', 'string']);
      typedInAll += still.length;
      missed += still.filter((s) => !listed.includes(s)).length;
    }
    expect(typedInAll).toBeGreaterThan(4000);
    expect(missed).toBe(0);
  });

  it.each([null, undefined, 3, 'x', {}, { kind: 'plan' }, { kind: 'amend', payload: [] }, { kind: 'record', payload: null }])('%j lists without throwing', (record) => {
    expect(Array.isArray(keptWords(record, { version: null, batches: null, catalog: null }))).toBe(true);
  });
});

// 261224-r76: a kept Edit that no longer fits. `typedOn` is the editor's payload as it was opened.
describe('a kept Edit', () => {
  const styled = { ...catalog, styles: STYLE_ROWS };
  const library = Object.entries(LIBRARY).map(([id, entry]) => ({ id, entry }));
  const recipe = seedRecipeGroups.find((g) => g.versions.some((v) => v.id === olive.id)).recipe;
  const seed = normalizeAllocation(normalizeCreateDraft(draftFromVersion(olive, recipe, STYLE_ROWS)));
  const editRecord = (payload, typedOn) => ({ kind: 'edit', versionId: olive.id, payload, ...(typedOn === undefined ? {} : { typedOn }) });
  const lines = (payload, typedOn = seed) => keptWords(editRecord(payload, typedOn), { version: olive, batches: [], catalog: styled, library });
  const of = (payload, typedOn = seed) => pairs(lines(payload, typedOn));
  const added = (draft, change) => change(addRow(draft, { rowId: 'new', libraryId: 'dextrose' }));
  const name = (id) => LIBRARY[seed.rows.find((row) => row.id === id).libraryId].name;
  const uses = (...ids) => ids.map(name).join(', ');

  it('nothing changed: no line', () => {
    expect(of(structuredClone(seed))).toEqual([]);
  });

  const TEXTS = (text) => {
    let draft = { ...structuredClone(seed), name: text('N'), description: text('D'), versionLabel: text('V') };
    draft = updateNote(draft, 0, text('Note'));
    for (const field of ['leadIn', 'instruction', 'purpose']) draft = setStepField(draft, 1, field, text(field));
    draft = setTarget(setTarget(draft, 1, 0, 'label', text('heat')), 1, 0, 'value', text('low'));
    draft = updateScale(updateScale(updateScale(draft, 'body', 'name', text('Texture')), 'body', 'low', text('slack')), 'body', 'high', text('stiff'));
    draft = updateProblem(draft, 0, text('Waxy'));
    return setBandEnd(draft, 'pac', 0, text('23'));
  };
  const TEXT_LABELS = ['Recipe name', 'Recipe description', 'Version name', 'Before you start', 'Step 1, lead-in', 'Step 1, instruction', 'Step 1, purpose', 'Step 1, target 1', 'Freezing · PAC, target low', 'Scale 1, name', 'Scale 1, low end', 'Scale 1, high end', 'Problem 1'];

  it('every text field typed, in the form\'s order', () => {
    expect(of(TEXTS((word) => word))).toEqual(TEXT_LABELS.map((label, i) => [label, ['N', 'D', 'V', 'Note', 'leadIn', 'instruction', 'purpose', 'heat low', '23', 'Texture', 'slack', 'stiff', 'Waxy'][i]]));
  });

  it('every text field emptied reads Cleared', () => {
    expect(of(TEXTS(() => ''))).toEqual(TEXT_LABELS.map((label) => [label, 'Cleared']));
  });

  it('the serving temperature typed, and emptied', () => {
    expect(of({ ...structuredClone(seed), serveTempC: '-12' })).toEqual([['Serving temperature', '-12 °C']]);
    expect(of(structuredClone(seed), { ...structuredClone(seed), serveTempC: '-12' })).toEqual([['Serving temperature', 'Cleared']]);
  });

  it('a note added, changed and removed; an empty one added is nothing', () => {
    expect(of(updateNote(addNote(seed), 2, 'Cold bowl.'))).toEqual([['Before you start', 'Cold bowl.']]);
    expect(of(updateNote(seed, 1, 'Changed.'))).toEqual([['Before you start', 'Changed.']]);
    expect(of(removeNote(seed, 0))).toEqual([['Before you start', `Removed: ${seed.beforeYouStart[0].text}`]]);
    expect(of(addNote(seed))).toEqual([]);
  });

  it('an ingredient added with no amount, and with one', () => {
    expect(of(added(seed, (draft) => draft))).toEqual([['Dextrose', 'Added']]);
    expect(of(added(seed, (draft) => setLineGrams(draft, 'new', 0, '88')))).toEqual([['Dextrose', '88 g']]);
  });

  it('an ingredient removed, by its name, and the step that used it', () => {
    expect(of(removeRow(seed, 'row-02'))).toEqual([
      [name('row-02'), 'Removed'],
      ['Step 3, uses', uses('row-05', 'row-04', 'row-07', 'row-08', 'row-01')],
    ]);
  });

  it('placed in a step, and moved in a step: the step\'s uses', () => {
    expect(of(added(seed, (draft) => placeRow(draft, 'new', 1)))).toEqual([['Dextrose', 'Added'], ['Step 1, uses', 'Dextrose']]);
    expect(of(moveRow(seed, 'row-10', 2, 'down'))).toEqual([['Step 2, uses', uses('row-11', 'row-10', 'row-12', 'row-05', 'row-01')]]);
  });

  it('split over two steps: the new amount and the step\'s uses', () => {
    expect(of(setLineGrams(toggleStepUses(seed, 7, 'row-06'), 'row-06', 7, '5'))).toEqual([
      [`${name('row-06')}, portion 2`, '5 g'],
      ['Step 7, uses', name('row-06')],
    ]);
  });

  it('a new order with no steps at all: the ingredients\' names', () => {
    let loose = seed;
    for (const step of liveSteps(seed)) loose = removeStep(loose, step.n);
    const moved = moveRow(loose, 'row-01', 0, 'down');
    expect(of(moved, loose)).toEqual([['Ingredients', moved.rows.map((row) => LIBRARY[row.libraryId].name).join(', ')]]);
  });

  it('a step moved, added and removed; a blank step added is nothing', () => {
    expect(of(moveStep(seed, 2, 'up'))).toEqual([['Step 1', 'was step 2'], ['Step 2', 'was step 1']]);
    const blank = addStep(seed, { afterN: 10 });
    expect(of(blank)).toEqual([]);
    expect(of(setStepField(blank, 11, 'instruction', 'Chill it.'))).toEqual([['Step 11, instruction', 'Chill it.']]);
    expect(of(removeStep(seed, 10))).toEqual([['Step 10', 'Removed']]);
  });

  it('a step\'s target removed', () => {
    expect(of(removeTarget(seed, 2, 0))).toEqual([['Step 2, target 1', 'Removed: temp 85 °C']]);
  });

  it('a style picked leaves a target out: it reads Cleared', () => {
    const style = STYLE_ROWS[0];
    expect(style.bands.pac).toBeUndefined();
    const picked = applyStyle(seed, style);
    const out = of(picked);
    expect(out[0]).toEqual(['Style', style.name]);
    expect(out).toContainEqual(['Freezing · PAC, target low', 'Cleared']);
    expect(out).toContainEqual(['Freezing · PAC, target high', 'Cleared']);
    expect(out.map(([label]) => label)).not.toContain('Also kept');
    expect(of(clearStyle(picked), picked)).toEqual([['Style', 'No style'], ...(picked.serveTempC === '' ? [] : [['Serving temperature', 'Cleared']])]);
  });

  it('a target emptied at both ends, as the only change', () => {
    expect(of(setBandEnd(setBandEnd(seed, 'fat', 0, ''), 'fat', 1, ''))).toEqual([['Fat, target low', 'Cleared'], ['Fat, target high', 'Cleared']]);
  });

  it('a scale renamed, added and removed; an empty one added is nothing', () => {
    expect(of(updateScale(seed, 'body', 'name', 'Texture'))).toEqual([['Scale 1, name', 'Texture']]);
    const one = removeScale(seed, 'oil');
    expect(of(updateScale(updateScale(addScale(one, 'k1'), 'k1', 'name', 'Grassy'), 'k1', 'kind', 'magnitude'), one)).toEqual([['Scale 2, name', 'Grassy'], ['Scale 2, kind', 'Low to high']]);
    expect(of(addScale(one, 'k1'), one)).toEqual([]);
    expect(of(removeScale(seed, 'body'))).toEqual([['Scale 1', 'Removed: Body']]);
  });

  it('a problem added and removed; an empty one added is nothing', () => {
    expect(of(updateProblem(addProblem(seed), 1, 'Waxy'))).toEqual([['Problem 2', 'Waxy']]);
    expect(of(removeProblem(seed, 0))).toEqual([['Problem 1', 'Removed: Bitter']]);
    expect(of(addProblem(seed))).toEqual([]);
  });

  // An edit kept by the live build has no typedOn.
  it('with no typedOn: all it holds, every ingredient by its library name', () => {
    const out = keptWords(editRecord(structuredClone(seed)), { version: olive, batches: [], catalog: styled, library });
    const shown = out.map((line) => `${line.label}\u0000${line.text}`).join('\u0000');
    const texts = [
      seed.name, seed.description, seed.versionLabel,
      ...seed.beforeYouStart.map((note) => note.text),
      ...seed.method.flatMap((step) => [step.leadIn, step.instruction, step.purpose, step.aside, ...step.targets.map((target) => `${target.label} ${target.value}`)]),
      ...seed.scales.flatMap((scale) => [scale.name, scale.low, scale.high]),
      ...seed.problems,
      ...seed.rows.map((row) => LIBRARY[row.libraryId].name),
    ].filter(Boolean);
    for (const text of texts) expect(shown).toContain(text);
    for (const row of seed.rows) for (const portion of row.portions) expect(shown).toContain(`${portion.grams} g`);
    expect(shown).not.toContain('no longer here');
  });

  it('3,000 damaged payloads, with a good typedOn and bad ones: no throw, and every typed text is listed', () => {
    let state = 7;
    const rnd = (n) => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return state % n;
    };
    const junk = () => [null, 5, 'typed junk', [], {}, ['typed a', 3], { x: 'typed b' }, true, undefined][rnd(9)];
    // Keys the editor writes and the maker does not type.
    const IDS = new Set(['recipeId', 'versionId', 'id', 'libraryId', 'key', 'group']);
    const texts = (value, path = []) => {
      if (typeof value === 'string') return value.trim() ? [{ path, text: value }] : [];
      return value && typeof value === 'object' ? Object.keys(value).flatMap((key) => texts(value[key], [...path, key])) : [];
    };
    const missed = [];
    for (let i = 0; i < 3000; i += 1) {
      const payload = structuredClone(seed);
      payload.name = 'typed name';
      payload.rows[0].portions[0].grams = '777';
      for (let m = 0; m <= rnd(3); m += 1) {
        let here = payload;
        for (let depth = 0; depth <= rnd(4); depth += 1) {
          const keys = Object.keys(here);
          if (keys.length === 0) break;
          const key = keys[rnd(keys.length)];
          if (here[key] === null || typeof here[key] !== 'object' || rnd(3) === 0) {
            here[key] = junk();
            break;
          }
          here = here[key];
        }
      }
      const typedOn = [seed, null, 5, { rows: 'x', method: [null] }, {}, olive][rnd(6)];
      const shown = lines(payload, typedOn).map((line) => line.text).join('\u0000');
      keptEditBase(editRecord(payload, typedOn), { version: olive, recipe, versions: [olive], batches: [], styles: STYLE_ROWS });
      const base = typedOn && typeof typedOn === 'object' ? texts(typedOn).map((entry) => entry.text) : [];
      for (const { path, text } of texts(payload)) {
        if (IDS.has(path.at(-1)) || path.includes('uses') || path[0] === 'style' || path.at(-1) === 'kind') continue;
        if (!base.includes(text) && !shown.includes(text)) missed.push([path.join('.'), text]);
      }
    }
    expect(missed.slice(0, 5)).toEqual([]);
  }, 30000);
});
