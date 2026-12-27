// Underbelly Light Base — v1, v2 (Mark 2026-09-25, answer 4). v1 is the
// comparisons workbook's column G (`~/Desktop/Ice Cream/Ice Cream
// Comparisons.xlsx`) and no batch — Mark 2026-09-25: no page, no process
// value (the workbook's Sous Vide Temp row is blank for column G) and no
// tasting (its four verdicts are recorded, not used); v2 is `~/Desktop/Ice
// Cream/Underbelly Light Base.ier`, parent v1, no batch. A base in
// PRODUCT.md's vocabulary, but the recipe record has no field for that
// (D-11, D-08), so it is seeded as an ordinary recipe here. No gellan row
// (decision 3d). Every judgement call is flagged in 03.5-SEED-REVIEW.md.
// store/seed.js seeds it, through seed-recipes.js (D-07).
import { embedFromLibrary } from './library-embed.js';
import { KITCHEN_EQUIPMENT } from './mexican-chocolate.js';

export const underbellyLightBaseRecipe = {
  id: 'underbelly-light-base',
  name: 'Underbelly Light Base',
  description: '',
};

// v1 — the workbook's column G. Row names are the Ice Ed names for Ice Ed
// ingredients (the workbook's labels "Whole Milk 3.7%", "Cream, Heavy" and
// "SMP" name the same ingredients as Standard Base's 'whole milk, 3.7%',
// 'Cream, heavy' and 'Dried Skimmed Milk Powder' — flagged). Row 8 is
// Vanilla Extract where column G writes Almond Extract: no source defines
// almond extract's composition, and Mark chose the swap (2026-09-28, seed
// open question 13). No Gellan Gum row (column G's own Gellan Gum cell is
// blank; decision 3d).
export const UNDERBELLY_LIGHT_BASE_V1_ID = 'underbelly-light-base-v1';

export const underbellyLightBaseV1 = {
  schemaVersion: 5,
  id: UNDERBELLY_LIGHT_BASE_V1_ID,
  recipeId: 'underbelly-light-base',
  parentVersionId: null,
  parentVersionLabel: null,
  reason: null,
  citedBatchId: null,
  // createdAt: 1/11/2025, confirmed by Mark 2026-09-28 (seed open
  // question 9). The workbook column carries no date, so v1 keeps v2's
  // createdAt minus one second to hold the order; its 3.7% milk and 4.5 g
  // lecithin match the workbook's "Mango 2" column (Mango 2 on Light Base,
  // printed 8/14/24), so the formula itself probably dates from 2024.
  createdAt: '2025-01-11T14:22:07.000Z',
  versionLabel: 'v1',
  coefficientSetId: '2026.1-slice-transcription',
  coefficientSetName: 'coefficient set 2026.1 (slice transcription)',
  sheetTitle: 'Underbelly Light Base',
  sheetDescription: '',
  rows: [
    { id: 'row-01', ...embedFromLibrary('whole milk, 3.7%', 'wholeMilk37', { portions: [{ step: 1, grams: 500 }], removed: false }) },
    { id: 'row-02', ...embedFromLibrary('Cream, heavy', 'heavyCream', { portions: [{ step: 1, grams: 220 }], removed: false }) },
    { id: 'row-03', ...embedFromLibrary('Sucrose', 'sucrose', { portions: [{ step: 1, grams: 55 }], removed: false }) },
    { id: 'row-04', ...embedFromLibrary('Dextrose', 'dextrose', { portions: [{ step: 1, grams: 56 }], removed: false }) },
    { id: 'row-05', ...embedFromLibrary('Fructose', 'fructose', { portions: [{ step: 1, grams: 8 }], removed: false }) },
    { id: 'row-06', ...embedFromLibrary('Dried Skimmed Milk Powder', 'skimMilkPowder', { portions: [{ step: 1, grams: 51 }], removed: false }) },
    { id: 'row-07', ...embedFromLibrary('Lecithin', 'lecithin', { portions: [{ step: 1, grams: 4.5 }], removed: false }) },
    { id: 'row-08', ...embedFromLibrary('Vanilla Extract', 'vanillaExtract', { portions: [{ step: 1, grams: 5 }], removed: false }) },
  ],
  equipment: KITCHEN_EQUIPMENT,
  // The workbook's Sous Vide Temp row is blank for this column.
  process: {},
  // olive oil's precedent for a version with no Ice Ed spec — the
  // workbook's Hardness 0.75 and Serving Temperature −18 rows are
  // calculator inputs, sent to the sidecar, not this field.
  iceEd: { style: null, servingTemperatureC: null, hardness: null, overrunPercent: null },
  serveTempC: null, // target serving temperature in degrees C (D-19), copied from the iceEd block's servingTemperatureC above, which balanced this formulation; a new recipe's comes from its chosen style
  declaredAxes: [],
  declaredFlaws: [],
  method: [],
  authored: { beforeYouStart: [] },
};

// v2 — Underbelly Light Base.ier, parent v1, no batch. Peppermint on UBLB
// v1.ier (2024-12-26) already uses this gum-and-salt shape, so the formula
// may predate this save (evidence for Mark, not a placeholder).
export const UNDERBELLY_LIGHT_BASE_V2_ID = 'underbelly-light-base-v2';

export const underbellyLightBaseV2 = {
  schemaVersion: 5,
  id: UNDERBELLY_LIGHT_BASE_V2_ID,
  recipeId: 'underbelly-light-base',
  parentVersionId: UNDERBELLY_LIGHT_BASE_V1_ID,
  parentVersionLabel: 'v1',
  reason: null,
  citedBatchId: null,
  // .ier save time (2025-01-11 09:22:08 −05:00, outside the archive
  // cluster) — a real value.
  createdAt: '2025-01-11T14:22:08.000Z',
  versionLabel: 'v2',
  coefficientSetId: '2026.1-slice-transcription',
  coefficientSetName: 'coefficient set 2026.1 (slice transcription)',
  sheetTitle: 'Underbelly Light Base',
  sheetDescription: '',
  rows: [
    { id: 'row-01', ...embedFromLibrary('Whole Milk 3.3%', 'wholeMilk33', { portions: [{ step: 1, grams: 480 }], removed: false }) },
    { id: 'row-02', ...embedFromLibrary('Cream, heavy', 'heavyCream', { portions: [{ step: 1, grams: 240 }], removed: false }) },
    { id: 'row-03', ...embedFromLibrary('Dried Skimmed Milk Powder', 'skimMilkPowder', { portions: [{ step: 1, grams: 85 }], removed: false }) },
    { id: 'row-04', ...embedFromLibrary('Sucrose', 'sucrose', { portions: [{ step: 1, grams: 70 }], removed: false }) },
    { id: 'row-05', ...embedFromLibrary('Dextrose', 'dextrose', { portions: [{ step: 1, grams: 36 }], removed: false }) },
    { id: 'row-06', ...embedFromLibrary('Fructose', 'fructose', { portions: [{ step: 1, grams: 6 }], removed: false }) },
    { id: 'row-07', ...embedFromLibrary('Lecithin', 'lecithin', { portions: [{ step: 1, grams: 2 }], removed: false }) },
    { id: 'row-08', ...embedFromLibrary('Locust Bean Gum', 'locustBeanGum', { portions: [{ step: 1, grams: 0.8 }], removed: false }) },
    { id: 'row-09', ...embedFromLibrary('Guar', 'guarGum', { portions: [{ step: 1, grams: 0.6 }], removed: false }) },
    { id: 'row-10', ...embedFromLibrary('Lambda Carrageenan', 'carrageenan', { portions: [{ step: 1, grams: 0.4 }], removed: false }) },
    { id: 'row-11', ...embedFromLibrary('Salt', 'salt', { portions: [{ step: 1, grams: 0.7 }], removed: false }) },
  ],
  equipment: KITCHEN_EQUIPMENT,
  process: {},
  iceEd: { style: 'Gelato', servingTemperatureC: -14, hardness: 0.75, overrunPercent: 0.1014 },
  serveTempC: -14,
  declaredAxes: [],
  declaredFlaws: [],
  method: [],
  authored: { beforeYouStart: [] },
};
