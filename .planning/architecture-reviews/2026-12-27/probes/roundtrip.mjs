// Probe: do records the domain builds survive a JSON round trip, as the wire carries them?
const A = '/Users/mark/Documents/projects/sprinkles/app/src/';
const { sameRecord } = await import(A + 'domain/canonical.js');
const { seedRecipeGroups } = await import(A + 'data/seed-recipes.js');
const { penDraftFromVersion, penFieldsFromDraft, setPenGrams, setPenField } = await import(A + 'domain/penDraft.js');
const { createChildVersion, saveOverVersion } = await import(A + 'domain/lineage.js');
const { blankRecordDraft, parseAllMeasuredFields, buildChurnFieldsFromDraft, buildTastingFieldsFromDraft, setRecordField, draftFromBatch, openTastingSection } = await import(A + 'domain/recordDraft.js');
const { createBatch, completeRecord } = await import(A + 'domain/batch.js');
const { seedTables } = await import(A + 'store/seedTables.js').catch(() => ({}));

function bad(value, path = '$', out = []) {
  if (value === undefined) out.push(path + ' undefined');
  else if (typeof value === 'number' && !Number.isFinite(value)) out.push(path + ' ' + value);
  else if (Object.is(value, -0)) out.push(path + ' -0');
  else if (value !== null && typeof value === 'object') for (const k of Object.keys(value)) bad(value[k], path + '.' + k, out);
  return out;
}
const check = (label, rec) => {
  const rt = JSON.parse(JSON.stringify(rec));
  const ok = sameRecord(rec, rt);
  if (!ok) console.log('NOT STABLE', label, bad(rec).slice(0, 8));
  return ok;
};
let n = 0, fails = 0;
for (const g of seedRecipeGroups) {
  for (const [label, rec] of [['recipe ' + g.recipe.id, g.recipe], ...g.versions.map((v) => ['version ' + v.id, v]), ...g.batches.map((b) => ['batch ' + b.id, b])]) { n++; if (!check('seed ' + label, rec)) fails++; }
  for (const v of g.versions) {
    try {
      let d = penDraftFromVersion(v);
      const child = createChildVersion(v, penFieldsFromDraft(d, v), { id: 'child-' + v.id, now: '2026-12-27T00:00:00.000Z' });
      n++; if (!check('child of ' + v.id, child)) fails++;
      const over = saveOverVersion(v, penFieldsFromDraft(d, v));
      n++; if (!check('saveOver ' + v.id, over)) fails++;
    } catch (e) { console.log('pen build threw for', v.id, e.message); }
    try {
      const catalog = { scales: [], problems: [] };
      let rd = blankRecordDraft();
      const parsed = parseAllMeasuredFields(rd).parsed;
      const b = createBatch(v, buildChurnFieldsFromDraft(rd, parsed), null, { id: 'b-' + v.id, now: '2026-12-27T00:00:00.000Z', catalog });
      n++; if (!check('new batch of ' + v.id, b)) fails++;
      let rd2 = openTastingSection(draftFromBatch(b));
      const p2 = parseAllMeasuredFields(rd2).parsed;
      const b2 = completeRecord(b, buildChurnFieldsFromDraft(rd2, p2), buildTastingFieldsFromDraft(rd2, p2), { now: '2026-12-28T00:00:00.000Z' });
      n++; if (!check('completed batch of ' + v.id, b2)) fails++;
    } catch (e) { console.log('batch build threw for', v.id, e.message); }
  }
}
console.log('checked', n, 'not stable', fails);
