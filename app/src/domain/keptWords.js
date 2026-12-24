// Pure. The words of a kept pen draft that no longer fits its version (TR_Draft), as [{ label, text }] in the form's
// order. It reads any stored value and never throws: what a field's own line does not say, the last lines do ("Also
// kept"), so Discard is never offered over text that is not on the page.
import { coreScaleDefinitions } from './catalog.js';
import { BATTERY_FIELDS, parseMeasuredDraft } from './battery.js';
import { readMarkText, STOPS } from './axes.js';
import { formatRecordDate } from './batch.js';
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

export function keptWords(record, { version, batches, catalog }) {
  const payload = own(record, 'payload');
  const plan = own(record, 'kind') === 'plan';
  const amend = own(record, 'kind') === 'amend';
  const typedOn = own(record, 'typedOn');
  // What the form said before the typing: its version's own words, the batch's, or blank. Null when it cannot be told.
  const base = plan ? attempt(() => penDraftFromVersion(typedOn), null) : amend ? (own(record, 'amendBaseline') ?? null) : null;
  const sources = [typedOn, version].filter((source) => isObject(source));
  const rowName = (id) => sources.map((source) => own(list(own(source, 'rows')).find((row) => own(row, 'id') === id), 'ingredientName')).find((name) => typeof name === 'string') ?? GONE_INGREDIENT;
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

  if (plan) {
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
      const path = ['method', String(i)];
      for (const [key, label] of [['leadIn', 'lead-in'], ['instruction', 'instruction'], ['purpose', 'purpose'], ['aside', 'aside']]) {
        field(`${fieldName}, ${label}`, [...path, key], undefined, ['method', j, key]);
      }
      list(own(step, 'targets')).forEach((_target, k) => {
        const [label, value] = ['label', 'value'].map((side) => take(...path, 'targets', String(k), side));
        const before = ['label', 'value'].map((side) => at(baseMethod, [j, 'targets', String(k), side]));
        if ((label !== before[0] || value !== before[1]) && (label || value)) say(`${fieldName}, target ${k + 1}`, [label, value].filter(Boolean).join(' '));
      });
      const uses = list(own(step, 'uses')).filter((id, k) => take(...path, 'uses', String(k)) !== undefined);
      const usesWere = list(at(baseMethod, [j, 'uses']));
      if (uses.length !== usesWere.length || uses.some((id) => !usesWere.includes(id))) say(`${fieldName}, uses`, uses.length > 0 ? uses.map(rowName).join(', ') : CLEARED);
    });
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
