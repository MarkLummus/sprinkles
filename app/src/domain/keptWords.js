// Pure. The words of a kept draft, a pen's or an Edit's, that no longer fits its version (TR_Draft), as
// [{ label, text }] in the form's order. It reads any stored value and never throws: what a field's own line does not say, the last lines do ("Also
// kept"), so Discard is never offered over text that is not on the page.
import { coreScaleDefinitions } from './catalog.js';
import { BATTERY_FIELDS, parseMeasuredDraft } from './battery.js';
import { readMarkText, STOPS } from './axes.js';
import { formatRecordDate } from './batch.js';
import { KIND_WORDS } from './creation.js';
import { FIGURE_SPECS, figureLabelText } from './figures.js';
import { penDraftFromVersion } from './penDraft.js';
import { displayNumbers, movedFromNumbers } from './stepNumbers.js';

export const GONE_INGREDIENT = 'Ingredient no longer here';
export const GONE_STEP = 'Step no longer here';
export const GONE_BATCH = 'Batch no longer here';
const ALSO = 'Also kept';
const CLEARED = 'Cleared';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => (value !== null && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined);
const at = (value, path) => path.reduce(own, value);
const list = (value) => (Array.isArray(value) ? value : []);
const attempt = (read, otherwise) => {
  try {
    return read();
  } catch {
    return otherwise;
  }
};
const dateWords = (text) => (/^\d{4}-(0[1-9]|1[0-2])-\d{2}/.test(text) ? formatRecordDate(text) : text);

// Every string in a value that holds more than blanks, with its path.
function textsIn(value, path = [], seen = new Set()) {
  if (typeof value === 'string') return value.trim() === '' ? [] : [{ path, text: value }];
  if (value === null || typeof value !== 'object' || seen.has(value)) return [];
  seen.add(value);
  return Object.keys(value).flatMap((key) => textsIn(value[key], [...path, key], seen));
}

export function keptWords(record, { version, batches, catalog, library }) {
  const payload = own(record, 'payload');
  const plan = own(record, 'kind') === 'plan';
  const amend = own(record, 'kind') === 'amend';
  const edit = own(record, 'kind') === 'edit';
  const typedOn = own(record, 'typedOn');
  // What the form said before the typing: its version's own words, the editor's (an edit keeps them as they were), the
  // batch's, or blank. Null when it cannot be told.
  const base = edit ? (isObject(typedOn) ? typedOn : null) : plan ? attempt(() => penDraftFromVersion(typedOn), null) : amend ? (own(record, 'amendBaseline') ?? null) : null;
  const sources = [typedOn, version].filter((source) => isObject(source));
  const rowName = (id) => {
    // An edit's ingredient is its library entry, whose name the editor shows.
    const libraryId = edit ? [payload, base].map((source) => own(list(own(source, 'rows')).find((row) => own(row, 'id') === id), 'libraryId')).find((found) => found !== undefined) : undefined;
    const names = [
      at(list(library).find((entry) => libraryId !== undefined && own(entry, 'id') === libraryId), ['entry', 'name']),
      ...sources.map((source) => own(list(own(source, 'rows')).find((row) => own(row, 'id') === id), 'ingredientName')),
    ];
    return names.find((name) => typeof name === 'string') ?? GONE_INGREDIENT;
  };
  const lines = [];
  const said = new Set();
  const say = (label, text) => lines.push({ label, text });
  // The text at a path, noted as said; undefined when it is no text. `was` is the same field before the typing.
  function take(...path) {
    const value = at(payload, path);
    if (typeof value !== 'string') return undefined;
    said.add(JSON.stringify(path));
    return value;
  }
  function field(label, path, words = (text) => text, before = path) {
    const value = take(...path);
    if (value === undefined) return;
    const was = at(base, before) ?? '';
    if (value === was || (value === '' && base === null)) return;
    say(label, value === '' ? CLEARED : words(value));
  }

  // A list with no identity of its own (an edit's notes, targets and problems): by place while nothing was added or taken
  // out; otherwise what is new, then what is no longer there.
  function listed(label, now, was) {
    if (now.length === was.length) {
      now.forEach((text, i) => text !== was[i] && say(label(i), text === '' ? CLEARED : text));
      return;
    }
    const left = [...was];
    const isNew = now.map((text) => (left.includes(text) ? (left.splice(left.indexOf(text), 1), false) : text.trim() !== ''));
    now.forEach((text, i) => isNew[i] && say(label(i), text));
    if (now.length < was.length) was.forEach((text, i) => left.includes(text) && (left.splice(left.indexOf(text), 1), say(label(i), `Removed: ${text}`)));
  }

  // The steps, of a Next version or an Edit. An edit's removed step is blanked where it stood; its targets can be taken
  // out, and the order of its uses is the order of the step's ingredients.
  function methodLines() {
    const method = own(payload, 'method');
    const baseMethod = list(own(base, 'method'));
    const numbers = attempt(() => displayNumbers(method), new Map());
    const moved = base === null ? new Map() : attempt(() => movedFromNumbers(method, baseMethod), new Map());
    const baseNumbers = attempt(() => displayNumbers(baseMethod), new Map());
    list(method).forEach((step, i) => {
      const n = own(step, 'n');
      const j = String(baseMethod.findIndex((candidate) => own(candidate, 'n') === n));
      const name = `Step ${numbers.get(n) ?? baseNumbers.get(n) ?? n ?? i + 1}`;
      const fieldName = own(step, 'removed') === true ? `Removed step ${numbers.get(n) ?? baseNumbers.get(n) ?? n ?? i + 1}` : name;
      if (moved.get(n) != null) say(name, `was step ${moved.get(n)}`);
      if (own(step, 'removed') === true && at(baseMethod, [j, 'removed']) !== true) say(name, 'Removed');
      if (edit && own(step, 'removed') === true) return;
      const path = ['method', String(i)];
      for (const [key, label] of [['leadIn', 'lead-in'], ['instruction', 'instruction'], ['purpose', 'purpose'], ['aside', 'aside']]) {
        field(`${fieldName}, ${label}`, [...path, key], undefined, ['method', j, key]);
      }
      const targetsOf = (source, read) => list(own(source, 'targets')).map((target, k) => ['label', 'value'].map((side) => read(target, k, side)).filter(Boolean).join(' '));
      const targets = targetsOf(step, (_target, k, side) => take(...path, 'targets', String(k), side));
      const targetsWere = targetsOf(baseMethod[j], (target, _k, side) => own(target, side));
      if (edit) listed((k) => `${fieldName}, target ${k + 1}`, targets, targetsWere);
      else targets.forEach((text, k) => text !== '' && text !== targetsWere[k] && say(`${fieldName}, target ${k + 1}`, text));
      const uses = list(own(step, 'uses')).filter((id, k) => take(...path, 'uses', String(k)) !== undefined);
      const usesWere = list(at(baseMethod, [j, 'uses']));
      if (uses.length !== usesWere.length || uses.some((id, k) => (edit ? id !== usesWere[k] : !usesWere.includes(id)))) say(`${fieldName}, uses`, uses.length > 0 ? uses.map(rowName).join(', ') : CLEARED);
    });
  }

  function editLines() {
    // A list the damaged record no longer holds says nothing of what was taken out.
    const wereIn = (key) => (Array.isArray(own(payload, key)) ? base : null);
    const were = list(own(wereIn('rows'), 'rows'));
    const rowWas = (id) => were.find((row) => own(row, 'id') === id);
    field('Recipe name', ['name']);
    field('Recipe description', ['description']);
    field('Version name', ['versionLabel']);
    const texts = (source) => list(own(source, 'beforeYouStart')).map((note) => own(note, 'text')).map((text) => (typeof text === 'string' ? text : ''));
    list(own(payload, 'beforeYouStart')).forEach((_note, i) => take('beforeYouStart', String(i), 'text'));
    listed(() => 'Before you start', texts(payload), texts(wereIn('beforeYouStart')));
    const rows = list(own(payload, 'rows'));
    rows.forEach((row, i) => {
      const id = take('rows', String(i), 'id');
      take('rows', String(i), 'libraryId');
      const was = list(own(rowWas(id), 'portions'));
      const portions = list(own(row, 'portions'));
      const before = lines.length;
      portions.forEach((portion, k) => {
        // An amount belongs to its step; a row that stood in one place and still does may have changed step.
        const j = was.length === 1 && portions.length === 1 ? 0 : was.findIndex((candidate) => own(candidate, 'step') === own(portion, 'step'));
        const place = [String(were.indexOf(rowWas(id))), 'portions', String(j), 'grams'];
        field(portions.length > 1 ? `${rowName(id)}, portion ${k + 1}` : rowName(id), ['rows', String(i), 'portions', String(k), 'grams'], (grams) => `${grams} g`, ['rows', ...place]);
      });
      if (rowWas(id) === undefined && lines.length === before) say(rowName(id), 'Added');
    });
    const ids = rows.map((row) => own(row, 'id'));
    for (const row of were) if (!ids.includes(own(row, 'id'))) say(rowName(own(row, 'id')), 'Removed');
    // Ingredients in no step stand in the order they were put in.
    const unplaced = (source) => list(own(source, 'rows')).map((row) => own(row, 'id')).filter((id) => !list(own(source, 'method')).some((step) => list(own(step, 'uses')).includes(id)));
    const loose = unplaced(payload).filter((id) => unplaced(base).includes(id));
    if (unplaced(base).filter((id) => loose.includes(id)).some((id, i) => id !== loose[i])) say('Ingredients', loose.map(rowName).join(', '));
    methodLines();
    const styles = list(own(catalog, 'styles'));
    const style = take('style');
    if ((style ?? null) !== (own(base, 'style') ?? null)) say('Style', style === undefined ? 'No style' : (own(styles.find((row) => own(row, 'id') === style), 'name') ?? style));
    field('Serving temperature', ['serveTempC'], (raw) => `${raw} °C`);
    for (const { targetKey, label, unit } of FIGURE_SPECS) {
      ['low', 'high'].forEach((end, i) => {
        const name = `${figureLabelText(label)}, target ${end}`;
        const place = ['targets', targetKey, String(i)];
        // A target with both ends emptied, or that a style leaves out, goes with its key.
        if (isObject(own(payload, 'targets')) && at(payload, ['targets', targetKey]) === undefined && at(base, place)) say(name, CLEARED);
        else field(name, place, (raw) => `${raw} ${unit}`.trim());
      });
    }
    const scales = list(own(payload, 'scales'));
    const scalesWere = list(own(wereIn('scales'), 'scales'));
    scales.forEach((scale, i) => {
      const key = take('scales', String(i), 'key');
      take('scales', String(i), 'group');
      const j = String(scalesWere.findIndex((candidate) => own(candidate, 'key') === key));
      for (const [name, words] of [['name', 'name'], ['low', 'low end'], ['high', 'high end'], ['kind', 'kind']]) {
        field(`Scale ${i + 1}, ${words}`, ['scales', String(i), name], (text) => (name === 'kind' ? (own(KIND_WORDS, text) ?? text) : text), ['scales', j, name]);
      }
    });
    scalesWere.forEach((scale, i) => scales.some((candidate) => own(candidate, 'key') === own(scale, 'key')) || say(`Scale ${i + 1}`, `Removed: ${own(scale, 'name')}`));
    const problems = (source) => list(own(source, 'problems')).map((text) => (typeof text === 'string' ? text : ''));
    problems(payload).forEach((_text, i) => take('problems', String(i)));
    listed((i) => `Problem ${i + 1}`, problems(payload), problems(wereIn('problems')));
    take('recipeId');
    take('versionId');
  }

  if (edit) editLines();
  else if (plan) {
    field('Version name', ['versionLabel']);
    field('Why', ['reason']);
    field('From batch', ['citedBatchId'], (id) => {
      const batch = list(batches).find((candidate) => own(candidate, 'id') === id);
      return batch ? dateWords(String(at(batch, ['churn', 'churnDate']) ?? 'date unknown')) : GONE_BATCH;
    });
    field('Sheet title', ['sheetTitle']);
    field('Sheet description', ['sheetDescription']);
    // A note is compared with the note it was opened from: by noteOrigins after a removal, otherwise by its place.
    const notes = ['authored', 'beforeYouStart'];
    const was = list(at(base, notes)).map((note) => own(note, 'text'));
    const typed = list(at(payload, notes));
    const kept = at(payload, ['noteOrigins', 'beforeYouStart']);
    const origins = Array.isArray(kept) ? kept : typed.map((_note, i) => i);
    typed.forEach((_note, i) => {
      const text = take(...notes, String(i), 'text');
      take(...notes, String(i), 'inheritedFrom');
      const before = was[origins[i] ?? i] ?? '';
      if (text === undefined || text === before || (text === '' && base === null)) return;
      say('Before you start', text === '' ? CLEARED : text);
    });
    if (typed.length < was.length) was.forEach((text, i) => origins.includes(i) || say('Before you start', `Removed: ${text}`));
    const rows = own(payload, 'rows');
    for (const id of isObject(rows) ? Object.keys(rows) : []) {
      const portions = list(own(rows[id], 'portions'));
      portions.forEach((portion, i) => {
        const label = portions.length > 1 ? `${rowName(id)}, portion ${i + 1}` : rowName(id);
        const path = ['rows', id, 'portions', String(i)];
        field(label, [...path, 'grams'], (grams) => `${grams} g`);
        if (own(portion, 'removed') === true && at(base, [...path, 'removed']) !== true) say(label, 'Removed');
      });
    }
    methodLines();
  } else {
    const number = (key) => {
      const { label, unit, signed } = BATTERY_FIELDS.find((entry) => entry.key === key);
      field(label, [key], (raw) => (parseMeasuredDraft(raw, { signed }).ok ? `${raw} ${unit}` : raw));
    };
    // A correction's emptied amounts and step changes leave no key in the draft, so the baseline's keys are read too.
    // In the form's order: `place` is where a key stands on the version, and one it has lost goes last.
    const keysOf = (name, place) => [...new Set([own(payload, name), own(base, name)].flatMap((map) => (isObject(map) ? Object.keys(map) : [])))].sort((a, b) => place(a) - place(b));
    const source = sources.find((candidate) => Array.isArray(own(candidate, 'method')));
    const numbers = attempt(() => displayNumbers(source.method), new Map());
    const rowIds = sources.flatMap((candidate) => list(own(candidate, 'rows'))).map((row) => own(row, 'id'));
    const rowPlace = (id) => (rowIds.includes(id) ? rowIds.indexOf(id) : rowIds.length);
    for (const id of keysOf('asMade', rowPlace)) {
      const values = list(at(payload, ['asMade', id]));
      const before = list(at(base, ['asMade', id]));
      const portions = Math.max(values.length, before.length);
      for (let i = 0; i < portions; i += 1) {
        const label = `${rowName(id)}, as made${portions > 1 ? `, portion ${i + 1}` : ''}`;
        if (values[i] === undefined) {
          if (typeof before[i] === 'string' && before[i] !== '') say(label, CLEARED);
        } else field(label, ['asMade', id, String(i)], (grams) => `${grams} g`);
      }
    }
    for (const key of keysOf('stepChanges', (stepKey) => numbers.get(Number(stepKey)) ?? Number.MAX_SAFE_INTEGER)) {
      const name = numbers.has(Number(key)) ? `Step ${numbers.get(Number(key))}` : GONE_STEP;
      const struck = at(payload, ['stepChanges', key, 'struck']) === true;
      const wasStruck = at(base, ['stepChanges', key, 'struck']) === true;
      if (struck !== wasStruck) say(name, struck ? 'Skipped' : CLEARED);
      const line = at(payload, ['stepChanges', key, 'line']);
      const wasLine = at(base, ['stepChanges', key, 'line']);
      // A cleared line is null, or goes with its whole entry.
      if (typeof line !== 'string' && typeof wasLine === 'string' && wasLine !== '') say(`${name}, done differently`, CLEARED);
      else field(`${name}, done differently`, ['stepChanges', key, 'line']);
    }
    field('Churned', ['churnDate'], dateWords);
    number('outOfMachineTempC');
    number('churnDurationMinutes');
    field('At the machine', ['atTheMachine']);
    field('Ingredient notes', ['ingredientNotes']);
    field('At draw', ['atDraw']);
    field('Exit consistency', ['exitConsistency']);
    field('Airiness (estimated)', ['airiness']);
    field('Next time', ['nextTimeNote']);
    field('Tasted', ['tastedDate'], dateWords);
    number('temperingMinutes');
    number('tastingTempC');
    field('How did it turn out?', ['note']);
    number('meltTestG');
    field('Melt style', ['meltStyle']);
    field('From freezer', ['fromFreezer']);
    const snapshot = own(list(batches).find((batch) => own(batch, 'id') === own(record, 'amendingBatchId')), 'snapshot');
    const scales = [
      ...list(own(snapshot, 'coreScales')),
      ...list(own(snapshot, 'declaredAxes')),
      ...sources.flatMap((candidate) => list(own(candidate, 'declaredAxes'))),
      ...attempt(() => coreScaleDefinitions(catalog.scales), []),
    ];
    const marks = own(payload, 'marks');
    const marksWere = own(base, 'marks');
    for (const key of isObject(marksWere) ? Object.keys(marksWere) : []) {
      if (isObject(marks) && own(marks, key) === undefined) say(own(scales.find((candidate) => own(candidate, 'key') === key), 'name') ?? key, CLEARED);
    }
    for (const key of isObject(marks) ? Object.keys(marks) : []) {
      if (marks[key] === at(base, ['marks', key]) || !STOPS.includes(marks[key])) continue;
      const scale = scales.find((candidate) => own(candidate, 'key') === key);
      say(own(scale, 'name') ?? key, scale ? readMarkText(scale, marks[key]) : String(marks[key]));
    }
    const problems = ['defects', 'declaredDefects'];
    const picked = problems.flatMap((key) => list(own(payload, key)).filter((word, i) => take(key, String(i)) !== undefined));
    const were = problems.flatMap((key) => list(own(base, key)));
    if (picked.length !== were.length || picked.some((word) => !were.includes(word))) say('Any problems?', picked.length > 0 ? picked.join(', ') : CLEARED);
  }

  for (const { path, text } of textsIn(payload)) {
    if (!said.has(JSON.stringify(path)) && at(base, path) !== text) say(ALSO, text);
  }
  return lines;
}
