// Whole-store JSON transfer (D-08), behind the repository seam. Neither
// export nor import touches idb — see repository.js for the
// only path to IndexedDB. validateStoreFile is the one gate before a
// write: a malformed file is refused with every error found, never
// half-applied (T-04-01) and never used to reach past an object's own
// properties into its prototype chain (T-04-02). It now knows exactly one
// shape — schemaVersion 9, carrying eight arrays: recipes, versions and
// batches, the ingredient library, and the machines, styles, scales and
// problems tables (03.5-CONTEXT.md D-10, D-11; 06-CONTEXT.md D-06; Phase 9
// decision 20) — and refuses everything older rather than lifting it; there
// is no ladder here.
import { isScaleDefinition, CORE_SCALE_COUNT, MAX_RECIPE_SCALES } from '../domain/catalog.js';
import { SEGMENT_OPTIONS, MARK_ONE_OPTIONS } from '../domain/battery.js';
import { normaliseCode, sheetCodeProblems, SheetCodeError } from '../domain/sheetCode.js';
import { VERSION_SCHEMA_VERSION } from '../data/olive-oil.js';
import { BATCH_SCHEMA_VERSION } from '../domain/batch.js';
import {
  UNSAFE_KEYS,
  SEED_TABLES,
  CatalogConflictError,
  catalogConflicts,
  mergeById,
  isPlainObject,
  isFiniteNumber,
  isNonEmptyString,
} from './seedTables.js';

// domain/versionRow.js RESERVED_ROW_IDS mirrors this set; transfer.test.js pins the two.
// The set and the library validator moved to store/seedTables.js (plan 09-09),
// where boot shares them; UNSAFE_KEYS is re-exported so its importers keep working.
export { UNSAFE_KEYS };
// The tables a file carries beside recipes, versions and batches, in the order
// their errors are reported. Each row is validated by the table's own validator
// (store/seedTables.js), the one boot shares.
const FILE_TABLES = ['library', 'machines', 'styles', 'scales', 'problems'];

// The core scale keys of the FILE's own scales table: a declared scale's key may
// not equal one (D-03a), whatever the receiving profile holds. The keys come from
// unvalidated nested input, and versions are validated before the later arrays,
// so this never throws: a scales value that is missing or not an array gives [],
// and an element that is not a plain object, or whose key is not a non-empty
// string, contributes nothing. The scales array's own errors are reported once,
// at $.scales or $.scales[i], by the SEED_TABLES pass.
function fileCoreKeys(scales) {
  if (!Array.isArray(scales)) return [];
  return scales
    .filter((row) => isPlainObject(row) && row.group === 'core' && isNonEmptyString(row.key))
    .map((row) => row.key);
}
// A version declares up to two problems (sketch 010 D26); its scales are bounded
// by MAX_RECIPE_SCALES.
const MAX_DECLARED = 2;

// The store file's own bookkeeping number (D-10) — distinct from
// DB_VERSION (db.js) and VERSION_SCHEMA_VERSION (olive-oil.js): three
// separate counters, each incrementing only its own prior value. Bumped
// to 6 in phase 03.5 because the file gained a `recipes` array and the
// version shape lost `recipeName`/`headnote` (D-11). Bumped to 7 in phase
// 04 because declared problems became lists of 0 to 2 (`declaredFlaws`,
// `declaredDefects`) and a batch gained At draw / From freezer picks.
// Bumped to 8 in phase 06 because the file gained a `library` array
// (06-CONTEXT.md D-06). Bumped to 9 in phase 09 because the file gained
// `machines`, `styles`, `scales` and `problems` (decision 20), and because every
// version now carries a stored Sheet code and a target serving temperature.
export const STORE_SCHEMA_VERSION = 9;

// D-10: a plain sentence a maker can read, pushed first — before the
// path-named `$.schemaVersion` error — whenever the file is from a
// version of Sprinkles older than this one.
export const OLDER_EXPORT_MESSAGE = 'This file is from an older version of Sprinkles and can’t be imported.';

function isStringOrNull(value) {
  return value === null || typeof value === 'string';
}

function isEnumOrNull(value, options) {
  return value === null || (typeof value === 'string' && options.includes(value));
}

// Reads only — never assigns through a key, so an own "__proto__" property
// from JSON.parse is inspected, never acted on. Skips recursing into a
// flagged branch; the payload is already refused.
function scanForUnsafeKeys(value, path, errors) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanForUnsafeKeys(item, `${path}[${index}]`, errors));
    return;
  }
  if (!isPlainObject(value)) return;
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.has(key)) {
      errors.push(`${path}.${key}: prototype-mutating key is not allowed`);
    } else {
      scanForUnsafeKeys(value[key], `${path}.${key}`, errors);
    }
  }
}

/**
 * validatePortion(portion, path, errors) -> void, in the same
 * collect-all-errors, name-the-path style as validateRow. A portion is an
 * amount at a step, never a stored total (D-01): grams must be a finite
 * number of at least zero, and step must be a finite number. `removed` is
 * optional: absent or a boolean (a line taken out, sketch 011 decision 51).
 */
function validatePortion(portion, path, errors) {
  if (!isPlainObject(portion)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isFiniteNumber(portion.grams) || portion.grams < 0) {
    errors.push(`${path}.grams: expected a finite number of at least zero, got ${JSON.stringify(portion.grams)}`);
  }
  if (!isFiniteNumber(portion.step)) {
    errors.push(`${path}.step: expected a finite number, got ${JSON.stringify(portion.step)}`);
  }
  // Optional: absent or a boolean, never null or any third spelling (T-03.6-05).
  if (portion.removed !== undefined && typeof portion.removed !== 'boolean') {
    errors.push(`${path}.removed: expected a boolean when present, got ${JSON.stringify(portion.removed)}`);
  }
}

function validateRow(row, path, errors) {
  if (!isPlainObject(row)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isNonEmptyString(row.id)) errors.push(`${path}.id: expected a non-empty string`);
  // A row id is used as an object key downstream (the batch's as-made map, the pens' drafts), so a name the key scan
  // refuses as a key is refused here as a row id too (WR-01); this covers version rows and batch snapshot rows.
  if (UNSAFE_KEYS.has(row.id)) errors.push(`${path}.id: prototype-mutating id is not allowed, got ${JSON.stringify(row.id)}`);
  if (typeof row.ingredientName !== 'string') errors.push(`${path}.ingredientName: expected a string`);
  if (!Array.isArray(row.portions) || row.portions.length === 0) {
    errors.push(`${path}.portions: expected a non-empty array, got ${JSON.stringify(row.portions)}`);
  } else {
    row.portions.forEach((portion, index) => validatePortion(portion, `${path}.portions[${index}]`, errors));
  }
  if (!isPlainObject(row.ingredient) || !isPlainObject(row.ingredient.composition)) {
    errors.push(`${path}.ingredient.composition: expected an object`);
  } else {
    for (const [field, value] of Object.entries(row.ingredient.composition)) {
      if (!isFiniteNumber(value)) {
        errors.push(`${path}.ingredient.composition.${field}: expected a finite number, got ${JSON.stringify(value)}`);
      }
    }
  }
  if (typeof row.removed !== 'boolean') {
    errors.push(`${path}.removed: expected a boolean, got ${JSON.stringify(row.removed)}`);
  }
  // The link to the library entry the row's copy came from (LIB-08): required,
  // null or a key that can never reach a prototype. Nothing reads a figure
  // through it.
  const link = row.libraryId;
  if (!Object.hasOwn(row, 'libraryId') || (link !== null && (!isNonEmptyString(link) || UNSAFE_KEYS.has(link)))) {
    errors.push(`${path}.libraryId: expected null or a non-empty string that is not a reserved name, got ${JSON.stringify(link)}`);
  }
}

/**
 * validateStep(step, path, errors) -> void, in the same collect-all-errors,
 * name-the-path style as validateRow. `uses` is checked as an array of
 * non-empty strings — the row ids a step "uses" (D-06, D-08) — never as a
 * scan over the prose, matching the removal cross-flags' own derivation
 * rule.
 */
function validateStep(step, path, errors) {
  if (!isPlainObject(step)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (typeof step.removed !== 'boolean') {
    errors.push(`${path}.removed: expected a boolean, got ${JSON.stringify(step.removed)}`);
  }
  if (!Array.isArray(step.uses) || !step.uses.every(isNonEmptyString)) {
    errors.push(`${path}.uses: expected an array of non-empty strings, got ${JSON.stringify(step.uses)}`);
  }
  // WR-01 (code review): a step is a UI-facing record (its number, lead-in
  // and instruction render directly), same as a row — check them with the
  // same thoroughness validateRow already gives every ingredient field.
  // A step key is a safe integer so that domain/stepKeys.js nextStepKey, which
  // hands out the next key, can read every key the import check lets in (WR-04).
  if (!Number.isSafeInteger(step.n)) {
    errors.push(`${path}.n: expected a safe integer, got ${JSON.stringify(step.n)}`);
  }
  if (!isNonEmptyString(step.leadIn)) {
    errors.push(`${path}.leadIn: expected a non-empty string, got ${JSON.stringify(step.leadIn)}`);
  }
  if (!isNonEmptyString(step.instruction)) {
    errors.push(`${path}.instruction: expected a non-empty string, got ${JSON.stringify(step.instruction)}`);
  }
  if (!Array.isArray(step.targets)) {
    errors.push(`${path}.targets: expected an array, got ${JSON.stringify(step.targets)}`);
  } else {
    step.targets.forEach((target, index) => {
      const targetPath = `${path}.targets[${index}]`;
      if (!isPlainObject(target) || !isNonEmptyString(target.label) || !isNonEmptyString(target.value)) {
        errors.push(`${targetPath}: expected { label: non-empty string, value: non-empty string }, got ${JSON.stringify(target)}`);
      }
    });
  }
}

/**
 * validateAuthoredNote(note, path, errors) -> void. D-06's note shape:
 * { text, inheritedFrom }, inheritedFrom a string (the parent's version
 * line) or null.
 */
function validateAuthoredNote(note, path, errors) {
  if (!isPlainObject(note)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (typeof note.text !== 'string') {
    errors.push(`${path}.text: expected a string, got ${JSON.stringify(note.text)}`);
  }
  if (!isStringOrNull(note.inheritedFrom)) {
    errors.push(`${path}.inheritedFrom: expected a string or null, got ${JSON.stringify(note.inheritedFrom)}`);
  }
}

/**
 * validateRecipe(recipe, path, errors) -> void, in validateAuthoredNote's
 * own collect-all-errors, name-the-path style: object check, id a
 * non-empty string, name and description each a string (D-11's { id,
 * name, description } shape). Never throws.
 */
function validateRecipe(recipe, path, errors) {
  if (!isPlainObject(recipe)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isNonEmptyString(recipe.id)) errors.push(`${path}.id: expected a non-empty string`);
  if (typeof recipe.name !== 'string') {
    errors.push(`${path}.name: expected a string, got ${JSON.stringify(recipe.name)}`);
  }
  if (typeof recipe.description !== 'string') {
    errors.push(`${path}.description: expected a string, got ${JSON.stringify(recipe.description)}`);
  }
}

function isAbsentOrNull(value) {
  return value === undefined || value === null;
}

/**
 * validateMarks(marks, path, errors, allowedKeys) -> void. Every own value is a
 * 1–5 integer — never 0, never a half — an unmarked axis holds no key at all
 * (D-10). A mark sits only on a key of the batch's own snapshot (allowedKeys:
 * its coreScales and declaredAxes keys, D-03a), never on a key only the
 * receiving profile's tables hold (T-09-27).
 */
function validateMarks(marks, path, errors, allowedKeys) {
  if (!isPlainObject(marks)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  for (const [axis, value] of Object.entries(marks)) {
    if (!allowedKeys.includes(axis)) {
      errors.push(
        `${path}.${axis}: expected a key of this batch's snapshot.coreScales or snapshot.declaredAxes ${JSON.stringify(allowedKeys)}`,
      );
    }
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      errors.push(`${path}.${axis}: expected an integer from 1 to 5, got ${JSON.stringify(value)}`);
    }
  }
}

// The scale keys a snapshot's lists name, read without throwing: a list that is
// not an array, or an element that is not a plain object with a non-empty string
// key, contributes nothing. The lists' own errors are reported once, by
// validateBatch, so a malformed snapshot never throws here.
function snapshotKeys(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((scale) => isPlainObject(scale) && isNonEmptyString(scale.key)).map((scale) => scale.key);
}

// The batch's own core problem words, read the same way: only the non-empty
// strings of an array; anything else gives [], reported once by validateBatch.
function snapshotCoreProblems(snapshot) {
  if (!isPlainObject(snapshot) || !Array.isArray(snapshot.coreProblems)) return [];
  return snapshot.coreProblems.filter(isNonEmptyString);
}

/**
 * validateTasting(tasting, snapshot, path, errors) -> void, in the same
 * collect-all-errors, name-the-path style as validateBatch. A batch
 * carries zero or one tasting (D-03); this validates the one object a
 * batch may hold at $.tasting. Its marks, defects and declared defects are
 * judged by the batch's own snapshot — coreScales and declaredAxes keys,
 * coreProblems words, declaredFlaws words — never by the receiving profile's
 * tables (D-03a): a batch is valid by the definitions it carries.
 */
function validateTasting(tasting, snapshot, path, errors) {
  if (!isPlainObject(tasting)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isAbsentOrNull(tasting.tastedDate) && typeof tasting.tastedDate !== 'string') {
    errors.push(`${path}.tastedDate: expected a string or null`);
  }
  for (const field of ['temperingMinutes', 'tastingTempC', 'meltTestG']) {
    const value = tasting[field];
    if (!isAbsentOrNull(value) && !isFiniteNumber(value)) {
      errors.push(`${path}.${field}: expected a finite number or null, got ${JSON.stringify(value)}`);
    }
  }
  if (!isPlainObject(tasting.marks)) {
    errors.push(`${path}.marks: expected an object`);
  } else {
    const markKeys = isPlainObject(snapshot)
      ? [...snapshotKeys(snapshot.coreScales), ...snapshotKeys(snapshot.declaredAxes)]
      : [];
    validateMarks(tasting.marks, `${path}.marks`, errors, markKeys);
  }
  if (!isAbsentOrNull(tasting.note) && typeof tasting.note !== 'string') {
    errors.push(`${path}.note: expected a string or null`);
  }
  if (!isAbsentOrNull(tasting.defects)) {
    const coreProblems = snapshotCoreProblems(snapshot);
    if (!Array.isArray(tasting.defects) || !tasting.defects.every((chip) => coreProblems.includes(chip))) {
      errors.push(
        `${path}.defects: expected null or an array of words from this batch's snapshot.coreProblems ${JSON.stringify(coreProblems)}, got ${JSON.stringify(tasting.defects)}`,
      );
    }
  }
  if (!isAbsentOrNull(tasting.declaredDefects)) {
    const declared = isPlainObject(snapshot) && Array.isArray(snapshot.declaredFlaws) ? snapshot.declaredFlaws : [];
    const ticks = tasting.declaredDefects;
    if (!Array.isArray(ticks) || !ticks.every((word) => isNonEmptyString(word) && declared.includes(word))) {
      errors.push(
        `${path}.declaredDefects: expected null or an array of words from this batch's snapshot.declaredFlaws ${JSON.stringify(declared)}, got ${JSON.stringify(ticks)}`,
      );
    } else if (new Set(ticks).size !== ticks.length) {
      errors.push(`${path}.declaredDefects: expected unique words, got ${JSON.stringify(ticks)}`);
    }
  }
  // From freezer (sketch 010 D6, D6b): absent, null, or one of the pen's two
  // words, and never stored beside a scale mark, a defect or a declared
  // defect (T-04-08).
  if (!isAbsentOrNull(tasting.fromFreezer)) {
    if (!MARK_ONE_OPTIONS.includes(tasting.fromFreezer)) {
      errors.push(
        `${path}.fromFreezer: expected one of ${JSON.stringify(MARK_ONE_OPTIONS)} or null, got ${JSON.stringify(tasting.fromFreezer)}`,
      );
    } else {
      const hasMark =
        (isPlainObject(tasting.marks) && Object.keys(tasting.marks).length > 0) ||
        (Array.isArray(tasting.defects) && tasting.defects.length > 0) ||
        (Array.isArray(tasting.declaredDefects) && tasting.declaredDefects.length > 0);
      if (hasMark) {
        errors.push(
          `${path}.fromFreezer: expected null while a scale mark, a defect or a declared defect is set, got ${JSON.stringify(tasting.fromFreezer)}`,
        );
      }
    }
  }
  if (!isEnumOrNull(tasting.meltStyle, SEGMENT_OPTIONS.meltStyle)) {
    errors.push(
      `${path}.meltStyle: expected one of ${JSON.stringify(SEGMENT_OPTIONS.meltStyle)} or null, got ${JSON.stringify(tasting.meltStyle)}`,
    );
  }
}

/**
 * validateDeclaredAxes(declaredAxes, path, errors, coreKeys) -> void, in the
 * same collect-all-errors, name-the-path style as validateRow. Each entry is
 * a declared scale definition { key, name, low, high, kind, group } (decision
 * 3, TASTE-03): isScaleDefinition with group 'declared' and a key that is
 * none of coreKeys, so a mark written under it can neither reach a prototype
 * nor overwrite a core mark (T-09-16). Refuses the name strings of the earlier
 * shape. A recipe declares at most MAX_RECIPE_SCALES scales, each key once.
 */
function validateDeclaredAxes(declaredAxes, path, errors, coreKeys) {
  if (!Array.isArray(declaredAxes)) {
    errors.push(`${path}: expected an array`);
    return;
  }
  declaredAxes.forEach((scale, index) => {
    if (!isScaleDefinition(scale) || scale.group !== 'declared') {
      errors.push(`${path}[${index}]: expected a declared scale definition { key, name, low, high, kind, group }`);
    } else if (coreKeys.includes(scale.key)) {
      errors.push(`${path}[${index}].key: expected a key that is not a core scale key, got ${JSON.stringify(scale.key)}`);
    }
  });
  if (declaredAxes.length > MAX_RECIPE_SCALES) {
    errors.push(`${path}: expected at most ${MAX_RECIPE_SCALES} declared scales, got ${declaredAxes.length}`);
  }
  const keys = declaredAxes.map((scale) => scale?.key);
  if (new Set(keys).size !== keys.length) {
    errors.push(`${path}: expected each declared scale once, got ${JSON.stringify(keys)}`);
  }
}

/**
 * validateDeclaredFlaws(declaredFlaws, path, errors) -> void. The declared
 * problems a version (or a batch's snapshot) names: an array of at most two
 * unique non-empty words (sketch 010 D26). T-04-07: a bounded list of plain
 * strings, nothing a later tick can widen.
 */
function validateDeclaredFlaws(declaredFlaws, path, errors) {
  if (!Array.isArray(declaredFlaws)) {
    errors.push(`${path}: expected an array`);
    return;
  }
  declaredFlaws.forEach((word, index) => {
    if (!isNonEmptyString(word)) {
      errors.push(`${path}[${index}]: expected a non-empty string, got ${JSON.stringify(word)}`);
    }
  });
  if (declaredFlaws.length > MAX_DECLARED) {
    errors.push(`${path}: expected at most ${MAX_DECLARED} declared problems, got ${declaredFlaws.length}`);
  }
  if (new Set(declaredFlaws).size !== declaredFlaws.length) {
    errors.push(`${path}: expected each declared problem once, got ${JSON.stringify(declaredFlaws)}`);
  }
}

/**
 * validateCoreScales(coreScales, path, errors) -> void. A batch snapshot's
 * core scales (D-03, D-03a): exactly CORE_SCALE_COUNT scale definitions with
 * group 'core', each key once. Four is the one supported core cardinality (the
 * record pen's desktop grid places four, plan 09-04).
 */
function validateCoreScales(coreScales, path, errors) {
  if (!Array.isArray(coreScales)) {
    errors.push(`${path}: expected an array of ${CORE_SCALE_COUNT} core scale definitions`);
    return;
  }
  coreScales.forEach((scale, index) => {
    if (!isScaleDefinition(scale) || scale.group !== 'core') {
      errors.push(`${path}[${index}]: expected a core scale definition { key, name, low, high, kind, group }`);
    }
  });
  if (coreScales.length !== CORE_SCALE_COUNT) {
    errors.push(`${path}: expected exactly ${CORE_SCALE_COUNT} core scales, got ${coreScales.length}`);
  }
  const keys = coreScales.map((scale) => scale?.key);
  if (new Set(keys).size !== keys.length) {
    errors.push(`${path}: expected each core scale once, got ${JSON.stringify(keys)}`);
  }
}

/**
 * validateCoreProblems(coreProblems, path, errors) -> void. The problem words a
 * batch was recorded with (D-03): an array of unique non-empty strings.
 */
function validateCoreProblems(coreProblems, path, errors) {
  if (!Array.isArray(coreProblems)) {
    errors.push(`${path}: expected an array of problem words`);
    return;
  }
  coreProblems.forEach((word, index) => {
    if (!isNonEmptyString(word)) {
      errors.push(`${path}[${index}]: expected a non-empty string, got ${JSON.stringify(word)}`);
    }
  });
  if (new Set(coreProblems).size !== coreProblems.length) {
    errors.push(`${path}: expected each problem word once, got ${JSON.stringify(coreProblems)}`);
  }
}

/**
 * validateBatch(batch, path, errors) -> void, in the same collect-all-errors,
 * name-the-path style as validateVersion. A batch is judged by its own snapshot,
 * never by the receiving profile's catalog (D-03a): the snapshot must carry
 * coreScales and coreProblems, a declared scale may not take a key of the
 * batch's own coreScales, and the tasting's marks and defects are read against
 * the snapshot's lists (validateTasting). Every absent-or-null check is
 * written as an explicit null test followed by isFiniteNumber, never as a
 * finite check falling back to truthiness (T-02-10) — a batch whose
 * skipped-row as-made is 0 and whose overrun is 0% must both pass, and both
 * are falsy.
 */
function validateBatch(batch, path, errors) {
  if (!isPlainObject(batch)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isNonEmptyString(batch.id)) errors.push(`${path}.id: expected a non-empty string`);
  if (!isNonEmptyString(batch.versionId)) errors.push(`${path}.versionId: expected a non-empty string`);
  if (!isFiniteNumber(batch.schemaVersion)) errors.push(`${path}.schemaVersion: expected a finite number`);
  if (!isNonEmptyString(batch.recordedAt)) errors.push(`${path}.recordedAt: expected a non-empty string`);
  if (!isAbsentOrNull(batch.changed) && typeof batch.changed !== 'string') {
    errors.push(`${path}.changed: expected a string or null, got ${JSON.stringify(batch.changed)}`);
  }

  if (!isPlainObject(batch.snapshot)) {
    errors.push(`${path}.snapshot: expected an object`);
  } else {
    if (!Array.isArray(batch.snapshot.rows) || batch.snapshot.rows.length === 0) {
      errors.push(`${path}.snapshot.rows: expected a non-empty array`);
    } else {
      batch.snapshot.rows.forEach((row, index) => validateRow(row, `${path}.snapshot.rows[${index}]`, errors));
    }
    if (typeof batch.snapshot.coefficientSetId !== 'string') {
      errors.push(`${path}.snapshot.coefficientSetId: expected a string`);
    }
    validateCoreScales(batch.snapshot.coreScales, `${path}.snapshot.coreScales`, errors);
    validateCoreProblems(batch.snapshot.coreProblems, `${path}.snapshot.coreProblems`, errors);
    // A version keeps the file's own scales table for its core keys (plan 09-10);
    // a batch keeps its own snapshot's.
    validateDeclaredAxes(batch.snapshot.declaredAxes, `${path}.snapshot.declaredAxes`, errors, snapshotKeys(batch.snapshot.coreScales));
    validateDeclaredFlaws(batch.snapshot.declaredFlaws, `${path}.snapshot.declaredFlaws`, errors);
  }

  if (!isPlainObject(batch.churn)) {
    errors.push(`${path}.churn: expected an object`);
  } else {
    const churn = batch.churn;
    // D-10: a row's as-made value is an array aligned index-for-index with
    // that row's portions, each element a finite number or null (never a
    // stored total). A scalar value here is refused at the row's own path,
    // never coerced — the shape a pre-reset record could carry.
    if (!isPlainObject(churn.asMade)) {
      errors.push(`${path}.churn.asMade: expected an object`);
    } else {
      for (const [rowId, values] of Object.entries(churn.asMade)) {
        if (!Array.isArray(values)) {
          errors.push(`${path}.churn.asMade.${rowId}: expected an array, got ${JSON.stringify(values)}`);
        } else {
          values.forEach((value, index) => {
            if (value !== null && !isFiniteNumber(value)) {
              errors.push(
                `${path}.churn.asMade.${rowId}[${index}]: expected a finite number or null, got ${JSON.stringify(value)}`,
              );
            }
          });
        }
      }
    }
    if (!isPlainObject(churn.stepChanges)) {
      errors.push(`${path}.churn.stepChanges: expected an object`);
    }
    for (const field of ['outOfMachineTempC', 'churnDurationMinutes']) {
      const value = churn[field];
      if (!isAbsentOrNull(value) && !isFiniteNumber(value)) {
        errors.push(`${path}.churn.${field}: expected a finite number or null, got ${JSON.stringify(value)}`);
      }
    }
    if (!isEnumOrNull(churn.exitConsistency, SEGMENT_OPTIONS.exitConsistency)) {
      errors.push(
        `${path}.churn.exitConsistency: expected one of ${JSON.stringify(SEGMENT_OPTIONS.exitConsistency)} or null, got ${JSON.stringify(churn.exitConsistency)}`,
      );
    }
    if (!isEnumOrNull(churn.airiness, SEGMENT_OPTIONS.airiness)) {
      errors.push(
        `${path}.churn.airiness: expected one of ${JSON.stringify(SEGMENT_OPTIONS.airiness)} or null, got ${JSON.stringify(churn.airiness)}`,
      );
    }
    // At draw (sketch 010 D6, D6b): absent, null, or one of the pen's two
    // words, and never stored beside a mark in its own group (T-04-08).
    if (!isAbsentOrNull(churn.atDraw)) {
      if (!MARK_ONE_OPTIONS.includes(churn.atDraw)) {
        errors.push(
          `${path}.churn.atDraw: expected one of ${JSON.stringify(MARK_ONE_OPTIONS)} or null, got ${JSON.stringify(churn.atDraw)}`,
        );
      } else if (!isAbsentOrNull(churn.exitConsistency) || !isAbsentOrNull(churn.airiness)) {
        errors.push(`${path}.churn.atDraw: expected null while Exit consistency or Airiness is set, got ${JSON.stringify(churn.atDraw)}`);
      }
    }
    for (const field of ['churnDate', 'atTheMachine', 'ingredientNotes', 'nextTimeNote']) {
      const value = churn[field];
      if (!isAbsentOrNull(value) && typeof value !== 'string') {
        errors.push(`${path}.churn.${field}: expected a string or null, got ${JSON.stringify(value)}`);
      }
    }
  }

  if (!isAbsentOrNull(batch.tasting)) {
    validateTasting(batch.tasting, batch.snapshot, `${path}.tasting`, errors);
  }
}

function validateVersion(version, path, errors, coreKeys) {
  if (!isPlainObject(version)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  if (!isNonEmptyString(version.id)) errors.push(`${path}.id: expected a non-empty string`);
  if (!isNonEmptyString(version.recipeId)) errors.push(`${path}.recipeId: expected a non-empty string`);
  // The Sheet code is stored on the version and kept exactly as written, never
  // recomputed (CODE-01, D-04a): it must already be the canonical XXXX-XXXX
  // Crockford form. Uniqueness and immutability need the store and are checked
  // by importStore and again inside repository.importAll.
  if (typeof version.sheetCode !== 'string' || version.sheetCode !== normaliseCode(version.sheetCode)) {
    errors.push(`${path}.sheetCode: expected a Sheet code in the form XXXX-XXXX, got ${JSON.stringify(version.sheetCode)}`);
  }
  if (typeof version.coefficientSetId !== 'string') errors.push(`${path}.coefficientSetId: expected a string`);
  if (!Array.isArray(version.rows) || version.rows.length === 0) {
    errors.push(`${path}.rows: expected a non-empty array`);
  } else {
    version.rows.forEach((row, index) => validateRow(row, `${path}.rows[${index}]`, errors));
  }
  if (!Array.isArray(version.method)) {
    errors.push(`${path}.method: expected an array`);
  } else {
    version.method.forEach((step, index) => validateStep(step, `${path}.method[${index}]`, errors));
  }
  if (!isPlainObject(version.authored) || !Array.isArray(version.authored.beforeYouStart)) {
    errors.push(`${path}.authored: expected { beforeYouStart: [] }`);
  } else {
    version.authored.beforeYouStart.forEach((note, index) =>
      validateAuthoredNote(note, `${path}.authored.beforeYouStart[${index}]`, errors),
    );
  }

  // D-06's lineage fields — every one a string or null, never required to
  // be present as a truthy value (a blank reason and an unforked version's
  // parentVersionId are both legitimately null).
  for (const field of ['parentVersionId', 'parentVersionLabel', 'reason', 'citedBatchId']) {
    if (!isStringOrNull(version[field])) {
      errors.push(`${path}.${field}: expected a string or null, got ${JSON.stringify(version[field])}`);
    }
  }
  if (!isNonEmptyString(version.createdAt)) {
    errors.push(`${path}.createdAt: expected a non-empty string, got ${JSON.stringify(version.createdAt)}`);
  }
  validateDeclaredAxes(version.declaredAxes, `${path}.declaredAxes`, errors, coreKeys);
  validateDeclaredFlaws(version.declaredFlaws, `${path}.declaredFlaws`, errors);
  // WR-01 (code review): all three fields are read directly by the UI
  // (the version-line uniqueness check, the Sheet title/description's own
  // rendering) but were never checked here. versionLabel must be
  // non-empty — the app's own save gate (lineage.js blockedSaveMessage)
  // never lets a blank one through — while sheetTitle and sheetDescription
  // are legitimately blank prose (an authored version can have none), so
  // only their type is checked.
  if (!isNonEmptyString(version.versionLabel)) {
    errors.push(`${path}.versionLabel: expected a non-empty string, got ${JSON.stringify(version.versionLabel)}`);
  }
  if (typeof version.sheetTitle !== 'string') {
    errors.push(`${path}.sheetTitle: expected a string, got ${JSON.stringify(version.sheetTitle)}`);
  }
  if (typeof version.sheetDescription !== 'string') {
    errors.push(`${path}.sheetDescription: expected a string, got ${JSON.stringify(version.sheetDescription)}`);
  }
  // D-13: a version that carries equipment stores the machine's name and both
  // fill limits; a limit not yet known is null, never absent.
  if (version.equipment !== undefined) {
    const equipment = version.equipment;
    if (!isPlainObject(equipment)) {
      errors.push(`${path}.equipment: expected an object, got ${JSON.stringify(equipment)}`);
    } else {
      if (!isStringOrNull(equipment.machine)) {
        errors.push(`${path}.equipment.machine: expected a string or null, got ${JSON.stringify(equipment.machine)}`);
      }
      for (const field of ['minFillG', 'maxFillG']) {
        const grams = equipment[field];
        if (!Object.hasOwn(equipment, field) || (grams !== null && (!isFiniteNumber(grams) || grams < 0))) {
          errors.push(`${path}.equipment.${field}: expected null or a finite number of at least zero, got ${JSON.stringify(grams)}`);
        }
      }
    }
  }
  // D-19: the target serving temperature in degrees C, a required own key
  // holding null or a finite number, kept as written. No range check: the
  // creation editor owns any message about an unlikely value. No allowance is
  // made for a missing key: a schema-8 file is refused before any version is
  // read, and every schema-9 file comes from a build in which every version
  // carries the field (plans 09-05 and 09-08), so this is the sheetCode rule,
  // not the optional-field handling a later lift would need. The lift-later
  // posture: this holds only until a schema-9 file has left a build of this
  // phase (the device build, plan 09-17); from then on a version field added
  // after this phase is optional on import, or arrives with a file-schema bump
  // and a lift, and is never required the way serveTempC is here.
  if (!Object.hasOwn(version, 'serveTempC') || (version.serveTempC !== null && !isFiniteNumber(version.serveTempC))) {
    errors.push(`${path}.serveTempC: expected null or a finite number, got ${JSON.stringify(version.serveTempC)}`);
  }
}

/**
 * recordProblems(tbl, record, scales) -> string[]. The problems one record has when a pull brings it,
 * judged by the validators an import runs (validateRecipe, validateVersion, validateBatch, with the
 * unsafe-key scan) and by the shape-number bound app/src/central/firstCopy.js holds (a schemaVersion
 * newer than this build reads). `scales` is this device's scales table, for a version's declared-scale
 * keys. Empty when the record passes. Pure; never throws. The reference gates and the Sheet code rules
 * need other records and run in repository.js over what the transaction reads.
 */
export function recordProblems(tbl, record, scales) {
  const errors = [];
  scanForUnsafeKeys(record, '$', errors);
  if (tbl === 'recipes') {
    validateRecipe(record, '$', errors);
  } else if (tbl === 'versions') {
    validateVersion(record, '$', errors, fileCoreKeys(scales));
    if (isPlainObject(record) && record.schemaVersion > VERSION_SCHEMA_VERSION) {
      errors.push(`$.schemaVersion: shape ${record.schemaVersion} is newer than this app reads (${VERSION_SCHEMA_VERSION})`);
    }
  } else if (tbl === 'batches') {
    validateBatch(record, '$', errors);
    if (isPlainObject(record) && record.schemaVersion > BATCH_SCHEMA_VERSION) {
      errors.push(`$.schemaVersion: shape ${record.schemaVersion} is newer than this app reads (${BATCH_SCHEMA_VERSION})`);
    }
  } else {
    errors.push(`$: ${JSON.stringify(tbl)} is not a table that sync carries`);
  }
  return errors;
}

/**
 * validateStoreFile(parsed) -> { ok, errors }. The only gate before a write.
 * Collects every error found — never stops at the first — and names the
 * offending path in each message so the maker can see what was wrong.
 * Pure: it has no repository parameter and makes no store call — the D-09
 * parent-resolves check and the D-11 recipe-resolves check, which need to
 * know what the store already holds, live in importStore below, after
 * this gate and before any write.
 *
 * D-10, D-11 (03.5-CONTEXT.md), D-06 (06-CONTEXT.md), decision 20: the
 * accepted schema is the single value STORE_SCHEMA_VERSION (9), carrying a
 * `recipes` array, a `library` array and the `machines`, `styles`, `scales` and
 * `problems` tables beside versions and batches. A store exported after this
 * change imports after it; a store exported before it is refused as old —
 * with OLDER_EXPORT_MESSAGE first, a plain sentence a maker can read — rather
 * than silently read as current or lifted. The store resets rather than
 * migrates (D-10): there is no lift branch here.
 */
export function validateStoreFile(parsed) {
  const errors = [];
  scanForUnsafeKeys(parsed, '$', errors);

  if (!isPlainObject(parsed)) {
    errors.push('$: expected the store file to be an object');
    return { ok: false, errors };
  }

  if (parsed.app !== 'sprinkles') {
    errors.push(`$.app: expected "sprinkles", got ${JSON.stringify(parsed.app)}`);
  }
  if (typeof parsed.schemaVersion === 'number' && parsed.schemaVersion < STORE_SCHEMA_VERSION) {
    errors.push(OLDER_EXPORT_MESSAGE);
  }
  if (parsed.schemaVersion !== STORE_SCHEMA_VERSION) {
    errors.push(`$.schemaVersion: expected ${STORE_SCHEMA_VERSION}, got ${JSON.stringify(parsed.schemaVersion)}`);
  }
  // A version's declared scale may not take a core key of the file's own scales
  // table (D-03a), computed once for the versions below; a batch is judged by its
  // own snapshot (validateBatch).
  const coreKeys = fileCoreKeys(parsed.scales);
  if (!Array.isArray(parsed.versions)) {
    errors.push('$.versions: expected an array');
  } else {
    parsed.versions.forEach((version, index) => validateVersion(version, `$.versions[${index}]`, errors, coreKeys));
  }

  if (!Array.isArray(parsed.batches)) {
    errors.push('$.batches: expected an array');
  } else {
    parsed.batches.forEach((batch, index) => validateBatch(batch, `$.batches[${index}]`, errors));
  }

  if (!Array.isArray(parsed.recipes)) {
    errors.push('$.recipes: expected an array');
  } else {
    parsed.recipes.forEach((recipe, index) => validateRecipe(recipe, `$.recipes[${index}]`, errors));
  }

  for (const table of FILE_TABLES) {
    if (!Array.isArray(parsed[table])) {
      errors.push(`$.${table}: expected an array`);
    } else {
      parsed[table].forEach((row, index) => SEED_TABLES[table].validate(row, `$.${table}[${index}]`, errors));
    }
  }

  return { ok: errors.length === 0, errors };
}

// The one sentence a storage failure during an import shows in the import
// panel (the app's own save-failure voice, as RecipePage's BATCH_SAVE_ERROR
// and VERSION_SAVE_ERROR). Shell renders it as it renders every refusal.
export const IMPORT_STORAGE_ERROR = 'Couldn’t save this file. Nothing was changed.';

// The path-named line a maker reads for each way an import would leave a
// catalog the next batch could not be recorded against (plan 09-09's
// catalogConflicts). importStore's pre-check and the in-transaction check
// (CatalogConflictError) both word their refusal through here, so the two
// places cannot drift.
function catalogConflictMessages(conflicts) {
  return conflicts.map((conflict) => {
    if (conflict.kind === 'core-count') {
      return `$.scales: the scales table would hold ${conflict.count} core scales after this import; Sprinkles reads exactly ${CORE_SCALE_COUNT}`;
    }
    if (conflict.kind === 'declared-core-key') {
      return `$.scales: ${JSON.stringify(conflict.key)} would be a core scale after this import, but version ${JSON.stringify(conflict.versionId)} declares its own scale under that key`;
    }
    return `$.problems: ${JSON.stringify(conflict.name)} would name more than one problem after this import (ids ${conflict.ids.join(', ')})`;
  });
}

// The path-named line a maker reads for each way an import would break the
// Sheet code rule (D-04a, D-04b), from sheetCodeProblems' list. Both the
// pre-check and the SheetCodeError importAll throws inside its transaction word
// their refusal through here. `fileVersions` is the file's own list, so a
// problem names the file path of each side that is in the file.
function sheetCodeMessages(problems, fileVersions) {
  const fileIndex = new Map(fileVersions.map((version, index) => [version.id, index]));
  return problems.map((problem) => {
    if (problem.kind === 'changed') {
      return `$.versions[${fileIndex.get(problem.versionId)}].sheetCode: ${JSON.stringify(problem.incomingCode)} would replace the Sheet code ${JSON.stringify(problem.storedCode)} of the stored version ${JSON.stringify(problem.versionId)}, and a Sheet code never changes`;
    }
    const code = JSON.stringify(problem.code);
    const first = fileIndex.get(problem.versionId);
    const second = fileIndex.get(problem.otherVersionId);
    if (first !== undefined && second !== undefined) {
      const [later, earlier] = first > second ? [first, second] : [second, first];
      const earlierId = first > second ? problem.otherVersionId : problem.versionId;
      return `$.versions[${later}].sheetCode: ${code} is already the Sheet code of version ${JSON.stringify(earlierId)} ($.versions[${earlier}].sheetCode)`;
    }
    if (first !== undefined) {
      return `$.versions[${first}].sheetCode: ${code} is already the Sheet code of version ${JSON.stringify(problem.otherVersionId)}`;
    }
    if (second !== undefined) {
      return `$.versions[${second}].sheetCode: ${code} is already the Sheet code of version ${JSON.stringify(problem.versionId)}`;
    }
    return `$.versions: ${code} is the Sheet code of both ${JSON.stringify(problem.versionId)} and ${JSON.stringify(problem.otherVersionId)}`;
  });
}

/**
 * exportStore(repository) -> the whole store as one JSON-serialisable object.
 * It reads the stores it carries in one transaction, so a backup is never
 * built from two moments (06-CONTEXT.md D-07a).
 */
export async function exportStore(repository) {
  const { recipes, versions, batches, library, machines, styles, scales, problems, keptCopies } = await repository.exportAll();
  return {
    app: 'sprinkles',
    schemaVersion: STORE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    versions,
    batches,
    recipes,
    library,
    machines,
    styles,
    scales,
    problems,
    // The store's kept copies, one row per kept copy (Phase 17, D-06). A file
    // carries them so a backup is whole; importStore never reads the key, so an
    // import never brings a kept copy back.
    keptCopies,
  };
}

/**
 * importStore(repository, parsed) -> { ok, errors }. Validates parsed
 * directly — STORE_SCHEMA_VERSION is the only shape this function ever
 * sees, so there is no lift to run first. Writes nothing on failure — a
 * partially applied import is worse than a refused one (T-04-01, T-02-08):
 * the write is one repository.importAll transaction over all eight stores,
 * and a storage failure on any store call returns IMPORT_STORAGE_ERROR
 * instead of throwing. The file wins: a row with the same id replaces the
 * local row in every table, local rows the file lacks stay, and import never
 * deletes (D-14).
 * The D-09 parent-resolves gate and the D-11 recipe-resolves gate run
 * after validation and before any write, in the same two-step "validate
 * then write" shape: a version whose parentVersionId does not resolve to
 * another version in this file or an id already in the store, or whose
 * recipeId does not resolve to a recipe in this file or the store,
 * refuses the whole import.
 */
export async function importStore(repository, parsed) {
  const { ok, errors } = validateStoreFile(parsed);
  if (!ok) return { ok: false, errors };

  // A storage failure on any store call returns the one sentence rather
  // than throwing, so the import panel always has something to show.
  const storageFailure = { ok: false, errors: [IMPORT_STORAGE_ERROR] };

  const fileIds = new Set(parsed.versions.map((version) => version.id));
  let storeVersions;
  try {
    storeVersions = await repository.getAll();
  } catch {
    return storageFailure;
  }
  const storeIds = new Set(storeVersions.map((version) => version.id));
  const parentErrors = [];
  parsed.versions.forEach((version, index) => {
    if (version.parentVersionId !== null && !fileIds.has(version.parentVersionId) && !storeIds.has(version.parentVersionId)) {
      parentErrors.push(
        `$.versions[${index}].parentVersionId: refers to a version not present in this file or the store, ${JSON.stringify(version.parentVersionId)}`,
      );
    }
  });
  if (parentErrors.length > 0) return { ok: false, errors: parentErrors };

  // D-11: a version whose recipeId names no recipe, in this file or
  // already in the store, refuses the whole import — the same shape as
  // the parent-resolves gate above.
  const fileRecipeIds = new Set(parsed.recipes.map((recipe) => recipe.id));
  let storeRecipes;
  try {
    storeRecipes = await repository.listRecipes();
  } catch {
    return storageFailure;
  }
  const storeRecipeIds = new Set(storeRecipes.map((recipe) => recipe.id));
  const recipeErrors = [];
  parsed.versions.forEach((version, index) => {
    if (!fileRecipeIds.has(version.recipeId) && !storeRecipeIds.has(version.recipeId)) {
      recipeErrors.push(
        `$.versions[${index}].recipeId: refers to a recipe not present in this file or the store, ${JSON.stringify(version.recipeId)}`,
      );
    }
  });
  if (recipeErrors.length > 0) return { ok: false, errors: recipeErrors };

  // CODE-01, D-04a: no two versions may share a Sheet code once the file's
  // versions have replaced the stored ones of the same ids, and a file version
  // may not give a stored version a different code. The codes are kept as
  // written; nothing is re-drawn. repository.importAll repeats this over the
  // versions it reads inside its own transaction, so a version another tab
  // writes after this read still aborts the import.
  const codeProblems = sheetCodeProblems(storeVersions, parsed.versions);
  if (codeProblems.length > 0) return { ok: false, errors: sheetCodeMessages(codeProblems, parsed.versions) };

  // The store this import would leave must be one a valid batch can be
  // recorded against: the file wins (a file row replaces the local row of the
  // same id), local rows the file lacks stay, and import never deletes (D-14).
  // So catalogConflicts runs over the merged scales and problems and the
  // merged versions, retained local versions included. The four-core-scale
  // rule is a deliberate design choice, not a CONTEXT decision (LIB-09 and
  // D-14 bind no count): it follows from the record pen's desktop grid of four
  // places, and decide-p9-boot-check-scope's lift-core-count option can remove
  // it after the phase. The other two rules are what a batch's snapshot needs
  // (plan 09-14). repository.importAll repeats this check inside its own
  // transaction, because two imports, or an import and another tab's
  // createVersion, can both pass it.
  let storeScales;
  let storeProblems;
  try {
    storeScales = await repository.listScales();
    storeProblems = await repository.listProblems();
  } catch {
    return storageFailure;
  }
  const conflicts = catalogConflicts({
    scales: mergeById(storeScales, parsed.scales),
    problems: mergeById(storeProblems, parsed.problems),
    versions: mergeById(storeVersions, parsed.versions),
  });
  if (conflicts.length > 0) return { ok: false, errors: catalogConflictMessages(conflicts) };

  // One transaction over all eight stores: every one lands or none does
  // (Mark, 2026-10-11; 06-CONTEXT.md D-07). The file's library and tables are
  // checked above with the rest (D-08).
  try {
    await repository.importAll({
      recipes: parsed.recipes,
      versions: parsed.versions,
      batches: parsed.batches,
      library: parsed.library,
      machines: parsed.machines,
      styles: parsed.styles,
      scales: parsed.scales,
      problems: parsed.problems,
    });
  } catch (error) {
    // A clash another tab wrote between the pre-checks and the write is a
    // refusal in the pre-check's words, not a storage failure, and the
    // transaction left every store as the other tab left it.
    if (error instanceof SheetCodeError) return { ok: false, errors: sheetCodeMessages(error.problems, parsed.versions) };
    if (error instanceof CatalogConflictError) return { ok: false, errors: catalogConflictMessages(error.conflicts) };
    return storageFailure;
  }
  return { ok: true, errors: [] };
}
