// Component test for the recipe list's one-row-per-recipe grouping
// (route-recipe-version.md § 3, 03-03) and the App marks grammar (D-07,
// D-11, D-19, 03.4-04 Task 2). In the existing style —
// renderToStaticMarkup (react-dom/server) in the node test environment.
// Because the list renders Links it needs a router context: wrapped in a
// MemoryRouter from react-router, already a dependency — no testing
// library added.
import { describe, it, expect, vi } from 'vitest';
// RecipeList.jsx imports repository.js, whose module-level
// `export const repository = createRepository()` opens the real
// IndexedDB at import time (D-06) — a side effect this test never
// exercises, since RecipeRows takes `versions`/`batches` as props and
// never touches the store. Stubbed here, at the one seam this file
// imports through, rather than pulling fake-indexeddb into a component
// test.
vi.mock('../store/repository.js', () => ({ repository: {} }));
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { RecipeList, RecipeRows, HomeLead, HomeBody } from './RecipeList.jsx';
import { oliveOilVersion, oliveOilRecipe } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { versionIdentity } from '../domain/lineage.js';
import { buildDraftRecord } from '../domain/draft.js';
import { NOT_YET_CHURNED, AWAITING_TASTING, TASTED } from '../domain/lastEvent.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { editBase, editSeed } from '../domain/creationSave.js';

function makeVersion(overrides = {}) {
  return {
    ...oliveOilVersion,
    id: 'v1',
    recipeId: 'r1',
    versionLabel: 'line',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeBatch(overrides = {}) {
  return {
    id: 'b1',
    versionId: 'v1',
    recordedAt: '2026-01-01T00:00:00.000Z',
    changed: null,
    churn: { churnDate: '2026-01-01', atTheMachine: null },
    tasting: null,
    ...overrides,
  };
}

function renderRows(versions, batches) {
  const props = batches === undefined ? { versions } : { versions, batches };
  return renderToStaticMarkup(
    <MemoryRouter>
      <RecipeRows {...props} />
    </MemoryRouter>,
  );
}

describe('RecipeRows — one row per recipe, at its most recently created version', () => {
  it('renders two rows for three versions across two recipes', () => {
    const versions = [
      makeVersion({ id: 'a', recipeId: 'r1', versionLabel: 'first', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeVersion({ id: 'b', recipeId: 'r1', versionLabel: 'second', createdAt: '2026-02-01T00:00:00.000Z' }),
      makeVersion({ id: 'c', recipeId: 'r2', versionLabel: 'third', createdAt: '2026-01-15T00:00:00.000Z' }),
    ];
    const markup = renderRows(versions);
    expect(markup.match(/<li /g)).toHaveLength(2);
  });

  it('renders the row for the version with the greatest createdAt', () => {
    const versions = [
      makeVersion({ id: 'a', recipeId: 'r1', versionLabel: 'first', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeVersion({ id: 'b', recipeId: 'r1', versionLabel: 'second', createdAt: '2026-02-01T00:00:00.000Z' }),
    ];
    const markup = renderRows(versions);
    expect(markup).toContain('href="/notebook/r1/b"');
    expect(markup).not.toContain('href="/notebook/r1/a"');
  });

  it('renders one row for a single version', () => {
    const markup = renderRows([makeVersion()]);
    expect(markup.match(/<li /g)).toHaveLength(1);
  });

  it('renders no rows and does not crash for an empty store', () => {
    const markup = renderRows([]);
    expect(markup).not.toContain('<li');
  });
});

describe('RecipeRows — the App marks grammar (D-07, D-11, D-19, 03.4-04 Task 2)', () => {
  it('reads the place name (Notebook) above the recipe name, and no version tally at all (D-11)', () => {
    const markup = renderRows([makeVersion()]);
    expect(markup).toContain('Notebook');
    expect(markup).not.toContain('version');
  });

  it('renders one hollow tally mark per batch across the recipe\'s own versions, and none of another recipe\'s, with the count in words', () => {
    const versions = [
      makeVersion({ id: 'a', recipeId: 'r1', versionLabel: 'first', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeVersion({ id: 'b', recipeId: 'r1', versionLabel: 'second', createdAt: '2026-02-01T00:00:00.000Z' }),
      makeVersion({ id: 'c', recipeId: 'r2', versionLabel: 'third', createdAt: '2026-01-15T00:00:00.000Z' }),
    ];
    const batches = [
      makeBatch({ id: 'ba', versionId: 'a', churn: { churnDate: '2026-01-05' }, tasting: { tastedDate: '2026-01-06' } }),
      makeBatch({ id: 'bb', versionId: 'b', churn: { churnDate: '2026-02-05' }, tasting: { tastedDate: '2026-02-06' } }),
      makeBatch({ id: 'bc', versionId: 'c', churn: { churnDate: '2026-01-20' } }),
      makeBatch({ id: 'bd', versionId: 'c', churn: { churnDate: '2026-01-25' } }),
      makeBatch({ id: 'be', versionId: 'c', churn: { churnDate: '2026-01-30' } }),
    ];
    const markup = renderRows(versions, batches);
    expect(markup).toContain('2 batches');
    expect(markup).toContain('3 batches');
    const marks = markup.match(/home__tally-mark/g) ?? [];
    expect(marks).toHaveLength(5);
  });

  it('reads "not yet made" and draws no tally mark for a recipe with no batch', () => {
    const markup = renderRows([makeVersion()]);
    expect(markup).toContain('not yet made');
    expect(markup).not.toMatch(/home__tally-mark/);
  });

  it('gives a not-yet-churned recipe only Record batch, with no secondary action', () => {
    const markup = renderRows([makeVersion()]);
    expect(markup).toContain('Record batch');
    expect(markup).not.toContain('home__action--secondary');
  });

  it('gives an awaiting-tasting recipe Record tasting (to the newest batch) with Keep developing beside it', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: null })];
    const markup = renderRows([version], batches);
    expect(markup).toContain('Record tasting');
    expect(markup).toContain('href="/notebook/r1/v1/batch/b1"');
    expect(markup).toContain('Keep developing');
  });

  it('gives a tasted recipe Next version with Adapt beside it', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [
      makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: { tastedDate: '2026-01-02' } }),
    ];
    const markup = renderRows([version], batches);
    expect(markup).toContain('Next version');
    expect(markup).toContain('Adapt');
  });

  it('renders no maker-authored free text on any row — the hand appears only on the lead block (D-20)', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [
      makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01', nextTimeNote: '<script>alert(1)</script>' } }),
    ];
    const markup = renderRows([version], batches);
    expect(markup).not.toContain('<script>');
    expect(markup).not.toContain('alert(1)');
  });

  it('renders without a batches prop (the default) and does not throw', () => {
    expect(() => renderRows([makeVersion()])).not.toThrow();
  });
});

// The standing word (gap 6, D-07, D-11): every row states in plain
// words where it stands, beside — never instead of — its filled action.
describe('RecipeRows — the standing word (gap 6, D-07, D-11)', () => {
  it('renders "Not yet churned" for a recipe with no batch', () => {
    const markup = renderRows([makeVersion()]);
    expect(markup).toContain('home__standing');
    expect(markup).toContain('Not yet churned');
  });

  it('renders "Awaiting tasting" for a recipe whose newest batch has no tasting', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: null })];
    const markup = renderRows([version], batches);
    expect(markup).toContain('Awaiting tasting');
  });

  it('renders "Tasted" for a recipe whose newest batch carries a tasting', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [
      makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: { tastedDate: '2026-01-02' } }),
    ];
    const markup = renderRows([version], batches);
    expect(markup).toContain('Tasted');
  });

  it('renders the standing word once per row, alongside the filled action, not instead of it', () => {
    const version = makeVersion({ id: 'v1', recipeId: 'r1' });
    const batches = [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: null })];
    const markup = renderRows([version], batches);
    const standingMatches = markup.match(/home__standing/g) ?? [];
    expect(standingMatches).toHaveLength(1);
    expect(markup).toContain('Awaiting tasting');
    expect(markup).toContain('Record tasting');
  });
});

// HomeLead (03.4-04 Task 1, D-06, D-12, D-18, D-20): the recipe the maker
// touched last, as a larger block above the list — one presentational
// component over one activeWork() entry, so it is testable without
// driving RecipeList's own fetch effect.
function makeEntry(overrides = {}) {
  return {
    id: 'r1',
    name: 'Olive oil',
    latestVersion: makeVersion({ id: 'v1', recipeId: 'r1' }),
    versions: [makeVersion({ id: 'v1', recipeId: 'r1' })],
    batches: [],
    lastEventAt: '2026-01-01T00:00:00.000Z',
    standing: 'not-yet-churned',
    ...overrides,
  };
}

function renderLead(entry) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <HomeLead entry={entry} />
    </MemoryRouter>,
  );
}

describe('HomeLead', () => {
  it('renders nothing for a null entry', () => {
    expect(renderLead(null)).toBe('');
  });

  it("renders the place name, the recipe name as a link to its latest version, and the version identity alone — no computed mass figure (03.4-12, Mark's ruling 6.4 of 2026-09-22)", () => {
    const entry = makeEntry();
    const markup = renderLead(entry);
    expect(markup).toContain('Notebook');
    expect(markup).toContain('Olive oil');
    expect(markup).toContain('href="/notebook/r1/v1"');
    expect(markup).toContain(versionIdentity(entry.versions, entry.latestVersion));
    expect(markup).not.toMatch(/\d\.\d\s*g\b/);
  });

  it('renders no Next time when the newest batch carries none', () => {
    const entry = makeEntry({ batches: [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01', nextTimeNote: null } })] });
    const markup = renderLead(entry);
    expect(markup).not.toContain('home__lead-next-time');
  });

  it("renders the maker's Next time in the hand role class, escaped as text", () => {
    const entry = makeEntry({
      batches: [
        makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01', nextTimeNote: '<script>alert(1)</script>' } }),
      ],
    });
    const markup = renderLead(entry);
    expect(markup).toContain('app-hand');
    expect(markup).toContain('&lt;script&gt;');
    expect(markup).not.toContain('<script>');
  });
});

// The lead block as the board draws it (gap 5): bordered, rodded, a
// captioned Next time column, and its own actions.
describe('HomeLead — the board\'s block (gap 5)', () => {
  it('renders the destination rod, the same class the rows use', () => {
    const markup = renderLead(makeEntry());
    expect(markup).toContain('home__rail');
  });

  it('renders the place, name and meta line inside one identity element', () => {
    const markup = renderLead(makeEntry());
    expect(markup).toMatch(/<div class="home__lead-identity">[\s\S]*Notebook[\s\S]*Olive oil[\s\S]*<\/div>/);
  });

  it('renders a "Next time" caption and the note together, inside one column element, only when a note exists', () => {
    const entry = makeEntry({
      batches: [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01', nextTimeNote: 'Taste again in a week.' } })],
    });
    const markup = renderLead(entry);
    expect(markup).toMatch(/<div class="home__lead-next">[\s\S]*Next time[\s\S]*Taste again in a week\.[\s\S]*<\/div>/);
  });

  it('renders no caption and no Next time column when the newest batch carries no note', () => {
    const markup = renderLead(makeEntry());
    expect(markup).not.toContain('home__lead-next');
    expect(markup).not.toContain('Next time');
  });

  it('gives a not-yet-churned lead the batch action alone', () => {
    const markup = renderLead(makeEntry());
    expect(markup).toContain('Record batch');
    expect(markup).not.toContain('home__action--secondary');
  });

  it('gives an awaiting-tasting lead the filled tasting action with Keep developing beside it', () => {
    const entry = makeEntry({
      standing: 'awaiting-tasting',
      batches: [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: null })],
    });
    const markup = renderLead(entry);
    expect(markup).toContain('Record tasting');
    expect(markup).toContain('Keep developing');
  });
});

// HomeBody (03.4-04 Task 3, D-08, D-06, D-12): the empty shelf when the
// store holds no recipes, or the lead block and the rows otherwise.
function renderBody(versions, batches = [], recipes = []) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <HomeBody versions={versions} batches={batches} recipes={recipes} catalog={SEED_CATALOG} />
    </MemoryRouter>,
  );
}

// The recipe record is the name's source (D-11): HomeBody threads a third
// `recipes` prop into activeWork so the lead's name link reads the record,
// not a field on the version.
describe('HomeBody — the recipe record is the name\'s source (D-11)', () => {
  it("reads the olive oil recipe's name from the recipe record, not the version", () => {
    const markup = renderBody([oliveOilVersion], [augustSecondBatch], [oliveOilRecipe]);
    expect(markup).toMatch(/<h2 class="home__lead-name">[\s\S]*Olive Oil Ice Cream, circulator[\s\S]*<\/h2>/);
  });
});

// A recipe's standing is recipe-wide: the newest batch across ALL its versions
// decides it, so the batch awaiting a tasting can belong to an older version
// than the latest. Record tasting must open that batch under the version it
// was recorded against, not under the latest version.
describe("Home's Record tasting opens the awaiting batch under its own version (bug-home-record-tasting-opens-wrong-batch)", () => {
  const v3 = makeVersion({ id: 'mexican-chocolate-v3', recipeId: 'mexican-chocolate', createdAt: '2026-01-01T00:00:00.000Z' });
  const v4 = makeVersion({ id: 'mexican-chocolate-v4', recipeId: 'mexican-chocolate', createdAt: '2026-02-01T00:00:00.000Z' });

  it('links the lead and the row to the older version\'s batch, and Keep developing to the latest version', () => {
    const batches = [
      makeBatch({
        id: 'mexican-chocolate-v3-batch-01',
        versionId: 'mexican-chocolate-v3',
        churn: { churnDate: '2026-01-10' },
        tasting: null,
      }),
    ];
    const markup = renderBody([v3, v4], batches);
    expect(markup).toContain('Record tasting');
    const corrected = 'href="/notebook/mexican-chocolate/mexican-chocolate-v3/batch/mexican-chocolate-v3-batch-01"';
    expect(markup.split(corrected)).toHaveLength(3);
    expect(markup).not.toContain('href="/notebook/mexican-chocolate/mexican-chocolate-v4/batch/');
    expect(markup).toContain('href="/notebook/mexican-chocolate/mexican-chocolate-v4"');
  });

  it('follows the newest batch to its own version when that batch is on the latest version', () => {
    const batches = [
      makeBatch({
        id: 'mexican-chocolate-v3-batch-01',
        versionId: 'mexican-chocolate-v3',
        churn: { churnDate: '2026-01-10' },
        tasting: { tastedDate: '2026-01-11' },
      }),
      makeBatch({
        id: 'mexican-chocolate-v4-batch-01',
        versionId: 'mexican-chocolate-v4',
        churn: { churnDate: '2026-02-10' },
        tasting: null,
      }),
    ];
    const markup = renderRows([v3, v4], batches);
    expect(markup).toContain('href="/notebook/mexican-chocolate/mexican-chocolate-v4/batch/mexican-chocolate-v4-batch-01"');
    expect(markup).not.toContain('/batch/mexican-chocolate-v3-batch-01');
  });
});

// D-10: the short link to the Search page's Sheet code field sits at the
// right of the Recipes row (sketch 010 screen-home.html).
describe('HomeBody — Enter Sheet code (D-10)', () => {
  it('renders the link to /search with tabindex 0 inside the Recipes section row', () => {
    const markup = renderBody([makeVersion()]);
    const row = markup.match(/<div class="home__section-row">[\s\S]*?<\/div>/)[0];
    expect(row).toMatch(/^<div class="home__section-row"><h2 class="home__section">Recipes<\/h2><a /);
    const link = row.match(/<a\b[^>]*class="home__code-link"[^>]*>([^<]*)<\/a>/);
    expect(link[0]).toContain('href="/search"');
    expect(link[0]).toContain('tabindex="0"');
    expect(link[1]).toBe('Enter Sheet code');
  });

  it('is not on the empty shelf, which has no recipes to row', () => {
    expect(renderBody([])).not.toContain('home__code-link');
  });
});

// D-18 (04-09, sketch 010 screen-home.html): Home names an open draft. The
// recipe holding the newest draft takes the lead, whose version line names the
// draft's version, with "Draft open on this version · Go to draft" beneath it;
// the list below keeps its order.
function renderBodyWithDrafts(versions, batches, drafts, catalog = SEED_CATALOG) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <HomeBody versions={versions} batches={batches} recipes={[]} drafts={drafts} catalog={catalog} />
    </MemoryRouter>,
  );
}

// What handleStartDeveloping builds, over a version's own rows and steps, so the
// draft fits the version it names (Home names only a draft that would reopen).
function planPayloadFor(version) {
  return {
    versionLabel: 'less oil',
    reason: '',
    citedBatchId: null,
    sheetTitle: version.sheetTitle,
    sheetDescription: version.sheetDescription,
    rows: Object.fromEntries(
      version.rows.map((row) => [
        row.id,
        { portions: row.portions.map((portion) => ({ step: portion.step, grams: String(portion.grams), removed: false })) },
      ]),
    ),
    method: structuredClone(version.method),
    authored: structuredClone(version.authored),
  };
}

// The blank record draft's own values, written out as draft.test.js does.
function blankRecordPayload() {
  return {
    churnDate: '',
    asMade: {},
    stepChanges: {},
    outOfMachineTempC: '',
    churnDurationMinutes: '',
    exitConsistency: '',
    airiness: '',
    atDraw: '',
    atTheMachine: '',
    ingredientNotes: '',
    nextTimeNote: '',
    tastingOpen: false,
    tastedDate: '',
    temperingMinutes: '',
    tastingTempC: '',
    marks: {},
    note: '',
    defects: [],
    declaredDefects: [],
    fromFreezer: '',
    meltTestG: '',
    meltStyle: '',
  };
}

// A stored plan draft on the version, built the way the page builds it; the
// version must be one the test's `versions` holds (every makeVersion keeps the
// olive oil rows, method and authored text).
function draftOn(versionId, overrides = {}) {
  return {
    ...buildDraftRecord({
      versionId,
      kind: 'plan',
      payload: planPayloadFor(oliveOilVersion),
      now: '2026-03-01T00:00:00.000Z',
    }),
    ...overrides,
  };
}

// A Correct draft on the version, naming a batch, with a blank record payload
// and an identical baseline.
function correctDraftOn(versionId, batchId, payloadOverrides = {}) {
  const payload = { ...blankRecordPayload(), ...payloadOverrides };
  return buildDraftRecord({
    versionId,
    kind: 'amend',
    payload,
    amendingBatchId: batchId,
    amendBaseline: blankRecordPayload(),
    amendOpener: 'correct',
    now: '2026-03-01T00:00:00.000Z',
  });
}

function leadOf(markup) {
  return markup.match(/<section class="home__lead">[\s\S]*?<\/section>/)[0];
}

// The one draft line, as rendered: its text and its link's href.
function draftLine(markup) {
  const line = markup.match(/<p class="home__lead-draft">[\s\S]*?<\/p>/);
  return line ? line[0] : null;
}

function draftHref(markup) {
  return draftLine(markup)?.match(/href="([^"]+)"/)?.[1] ?? null;
}

function rowHrefs(markup) {
  const list = markup.match(/<ul class="home__list">[\s\S]*<\/ul>/)[0];
  return [...list.matchAll(/<h2 class="home__name"><a [^>]*href="([^"]+)"/g)].map((match) => match[1]);
}

describe('HomeBody — an open draft takes the lead (D-18, 04-09)', () => {
  // r1 was touched last (newer version), r2 earlier; the draft is on r2.
  const versions = [
    makeVersion({ id: 'v1', recipeId: 'r1', versionLabel: 'newest work', createdAt: '2026-02-01T00:00:00.000Z' }),
    makeVersion({ id: 'v2', recipeId: 'r2', versionLabel: 'older work', createdAt: '2026-01-01T00:00:00.000Z' }),
  ];

  it('with no draft there is no draft line and the most recently touched recipe leads', () => {
    const markup = renderBodyWithDrafts(versions, [], []);
    expect(markup).not.toContain('home__lead-draft');
    expect(leadOf(markup)).toContain('href="/notebook/r1/v1"');
  });

  it('a draft on another recipe moves that recipe to the lead, with the line and Go to draft linking to the draft’s address', () => {
    const markup = renderBodyWithDrafts(versions, [], [draftOn('v2')]);
    const lead = leadOf(markup);
    expect(lead).toMatch(/<h2 class="home__lead-name"><a [^>]*href="\/notebook\/r2\/v2"[^>]*>r2<\/a><\/h2>/);
    expect(lead).toContain('<p class="home__lead-meta">Version 1 · older work</p>');
    expect(draftLine(markup)).toMatch(/^<p class="home__lead-draft">Draft open on this version · <a [^>]*>Go to draft<\/a><\/p>$/);
    expect(draftHref(markup)).toBe('/notebook/r2/v2');
    expect(markup.match(/home__lead-draft/g)).toHaveLength(1);
    // Beneath the version line, inside the identity column.
    expect(lead.indexOf('home__lead-meta')).toBeLessThan(lead.indexOf('home__lead-draft'));
    expect(lead.indexOf('home__lead-draft')).toBeLessThan(lead.indexOf('home__actions'));
  });

  it('the list below keeps its order, the lead recipe included', () => {
    const withDraft = renderBodyWithDrafts(versions, [], [draftOn('v2')]);
    const without = renderBodyWithDrafts(versions, [], []);
    expect(rowHrefs(withDraft)).toEqual(['/notebook/r1/v1', '/notebook/r2/v2']);
    expect(rowHrefs(withDraft)).toEqual(rowHrefs(without));
  });

  it('on a recipe’s older version, the version line names that version and the link goes to it', () => {
    const two = [
      makeVersion({ id: 'a', recipeId: 'r1', versionLabel: 'first', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeVersion({ id: 'b', recipeId: 'r1', versionLabel: 'second', createdAt: '2026-02-01T00:00:00.000Z' }),
    ];
    const markup = renderBodyWithDrafts(two, [], [draftOn('a')]);
    const lead = leadOf(markup);
    expect(lead).toContain('<p class="home__lead-meta">Version 1 · first</p>');
    expect(draftHref(markup)).toBe('/notebook/r1/a');
    // The lead's own name link and actions still open the latest version.
    expect(lead).toMatch(/<h2 class="home__lead-name"><a [^>]*href="\/notebook\/r1\/b"/);
  });

  it('the newest draft wins when several are kept', () => {
    const markup = renderBodyWithDrafts(
      versions,
      [],
      [draftOn('v1', { updatedAt: '2026-03-01T00:00:00.000Z' }), draftOn('v2', { updatedAt: '2026-03-02T00:00:00.000Z' })],
    );
    expect(draftHref(markup)).toBe('/notebook/r2/v2');
  });

  // 261224-gjd (TR_Draft): the newest pen draft whose version is stored is named, fitting or not, because a draft that no
  // longer fits is read on that page.
  it('a Correct draft links to its batch’s address while the batch is stored, and to its version when it is not', () => {
    const batch = makeBatch({ id: 'b9', versionId: 'v2' });
    const amend = correctDraftOn('v2', 'b9');
    expect(draftHref(renderBodyWithDrafts(versions, [batch], [amend]))).toBe('/notebook/r2/v2/batch/b9');
    expect(draftHref(renderBodyWithDrafts(versions, [], [amend]))).toBe('/notebook/r2/v2');
  });

  it('a draft that no longer fits is named: a wrong shape version, a plan missing a row, a damaged payload', () => {
    const wrongShape = draftOn('v2', { shapeVersion: 2 });
    const missingRow = draftOn('v2');
    delete missingRow.payload.rows[Object.keys(missingRow.payload.rows)[0]];
    for (const stale of [wrongShape, missingRow, draftOn('v2', { payload: null })]) {
      const markup = renderBodyWithDrafts(versions, [], [stale]);
      expect(draftHref(markup)).toBe('/notebook/r2/v2');
      expect(leadOf(markup)).toContain('<h2 class="home__lead-name">');
    }
  });

  it('the newest pen draft is named whether or not an older one fits', () => {
    const staleNewest = draftOn('v1', { updatedAt: '2026-03-02T00:00:00.000Z', shapeVersion: 2 });
    const fittingOlder = draftOn('v2', { updatedAt: '2026-03-01T00:00:00.000Z' });
    const markup = renderBodyWithDrafts(versions, [], [staleNewest, fittingOlder]);
    expect(draftHref(markup)).toBe('/notebook/r1/v1');
  });

  it('a record draft is named whatever catalog Home holds', () => {
    const record = buildDraftRecord({
      versionId: 'v2',
      kind: 'record',
      payload: { ...blankRecordPayload(), marks: { creaminess: 3 }, declaredDefects: ['NotDeclared'] },
      now: '2026-03-01T00:00:00.000Z',
    });
    expect(draftHref(renderBodyWithDrafts(versions, [], [record], SEED_CATALOG))).toBe('/notebook/r2/v2');
  });

  it('a kind that is no pen draft is not named', () => {
    const markup = renderBodyWithDrafts(versions, [], [draftOn('v2', { kind: 'later' })]);
    expect(markup).not.toContain('home__lead-draft');
  });

  it('below 724: a Next version that fits is finished in a wider window; one that does not is gone to, and the record button stays', () => {
    const render = (drafts) =>
      renderToStaticMarkup(
        <MemoryRouter>
          <HomeBody versions={versions} batches={[]} recipes={[]} drafts={drafts} catalog={SEED_CATALOG} below724 />
        </MemoryRouter>,
      );
    const fitting = render([draftOn('v2')]);
    expect(draftLine(fitting)).toContain('Finish it in a wider window');
    expect(leadOf(fitting)).not.toContain('Record batch');
    const misfit = draftOn('v2');
    delete misfit.payload.rows[Object.keys(misfit.payload.rows)[0]];
    const markup = render([misfit]);
    expect(draftLine(markup)).toMatch(/^<p class="home__lead-draft">Draft open on this version · <a [^>]*>Go to draft<\/a><\/p>$/);
    expect(draftHref(markup)).toBe('/notebook/r2/v2');
    expect(leadOf(markup)).toContain('Record batch');
    expect(markup).not.toContain('Finish it in a wider window');
  });

  it('a draft whose version is not in the store is not named', () => {
    const markup = renderBodyWithDrafts(versions, [], [draftOn('gone')]);
    expect(markup).not.toContain('home__lead-draft');
  });

  it('Go to draft carries an explicit tabindex of 0', () => {
    const markup = renderBodyWithDrafts(versions, [], [draftOn('v2')]);
    const tag = markup.match(/<a\b[^>]*>Go to draft<\/a>/)[0];
    expect(tag).toContain('tabindex="0"');
  });
});

// Phase 9 plan 04 (D-18): a create draft belongs to no stored version, so a
// store holding one changes nothing Home shows.
describe('HomeBody — a create draft in the store changes nothing (D-18)', () => {
  const versions = [
    makeVersion({ id: 'v1', recipeId: 'r1', versionLabel: 'newest work', createdAt: '2026-02-01T00:00:00.000Z' }),
    makeVersion({ id: 'v2', recipeId: 'r2', versionLabel: 'older work', createdAt: '2026-01-01T00:00:00.000Z' }),
  ];

  function createDraftOn(versionId) {
    return buildDraftRecord({
      versionId,
      kind: 'create',
      payload: { recipeId: 'r-new', versionId, name: 'Lemon' },
      now: '2026-03-05T00:00:00.000Z',
    });
  }

  it('renders the same markup as with no drafts when the create draft names no stored version', () => {
    const without = renderBodyWithDrafts(versions, [], []);
    expect(renderBodyWithDrafts(versions, [], [createDraftOn('v-new')])).toBe(without);
  });

  it('renders the same markup even when its versionId equals a stored version’s id', () => {
    const without = renderBodyWithDrafts(versions, [], []);
    const markup = renderBodyWithDrafts(versions, [], [createDraftOn('v2')]);
    expect(markup).toBe(without);
    expect(markup).not.toContain('home__lead-draft');
  });
});

// Phase 11 plan 12 (D-24): a recipe holding a kept edit draft offers no Record
// batch or Next version on Home, in the lead or in its row; other recipes keep
// theirs.
describe('HomeBody — a kept edit hides that recipe’s shortcuts (D-24)', () => {
  const versions = [
    makeVersion({ id: 'v1', recipeId: 'r1', versionLabel: 'newest work', createdAt: '2026-02-01T00:00:00.000Z' }),
    makeVersion({ id: 'v2', recipeId: 'r2', versionLabel: 'older work', createdAt: '2026-01-01T00:00:00.000Z' }),
  ];
  const recipes = [
    { id: 'r1', name: 'Vanilla', description: '' },
    { id: 'r2', name: 'Mint', description: '' },
  ];

  // With the base of its version as stored, so that it fits (261224-r76).
  function editDraftOn(versionId, recipeId) {
    const version = versions.find((candidate) => candidate.id === versionId) ?? makeVersion({ id: versionId, recipeId });
    const recipe = recipes.find((candidate) => candidate.id === recipeId);
    return {
      ...buildDraftRecord({
        versionId,
        kind: 'edit',
        payload: { recipeId, versionId, name: 'Vanilla' },
        now: '2026-03-05T00:00:00.000Z',
      }),
      ...editBase(editSeed(version, recipe, SEED_CATALOG.styles ?? []), version),
    };
  }

  function renderBody(drafts, batches = [], stored = versions) {
    return renderToStaticMarkup(
      <MemoryRouter>
        <HomeBody versions={stored} batches={batches} recipes={recipes} drafts={drafts} catalog={SEED_CATALOG} />
      </MemoryRouter>,
    );
  }

  const count = (markup, words) => markup.split(words).length - 1;

  it('draws Record batch in the lead and both rows with no edit kept', () => {
    expect(count(renderBody([]), 'Record batch')).toBe(3);
  });

  it('draws no Record batch for the recipe holding the edit, in the lead or its row, and keeps the other recipe’s', () => {
    const markup = renderBody([editDraftOn('v1', 'r1')]);
    expect(count(markup, 'Record batch')).toBe(1);
    // Vanilla still leads and is still listed; only its shortcut is gone.
    expect(count(markup, 'Vanilla')).toBe(2);
    expect(count(markup, 'Mint')).toBe(1);
  });

  it('hides Next version for a tasted recipe holding an edit, and keeps the others', () => {
    // The tasted batch is on an earlier version: on the edit's own it would no longer fit.
    const withEarlier = [...versions, makeVersion({ id: 'v0', recipeId: 'r1', createdAt: '2025-12-01T00:00:00.000Z' })];
    const tasted = makeBatch({ id: 'b-tasted', versionId: 'v0', tasting: { tastedDate: '2026-02-05', note: 'good', marks: {} } });
    const without = renderBody([], [tasted], withEarlier);
    expect(count(without, 'Next version')).toBe(2);
    const markup = renderBody([editDraftOn('v1', 'r1')], [tasted], withEarlier);
    expect(count(markup, 'Next version')).toBe(0);
    expect(markup).not.toContain('Adapt');
    expect(count(markup, 'Record batch')).toBe(1);
  });

  it('names an edit that no longer fits, with the recipe’s actions back (261224-r76)', () => {
    const stale = { ...editDraftOn('v1', 'r1'), baseVersion: 'moved', baseFingerprint: 'moved' };
    const markup = renderBody([stale]);
    expect(draftLine(markup)).toContain('Draft open on this version ·');
    expect(draftHref(markup)).toBe('/notebook/r1/v1');
    expect(count(markup, 'Record batch')).toBe(3);
  });

  it('does not name an edit that fits', () => {
    expect(renderBody([editDraftOn('v1', 'r1')])).not.toContain('home__lead-draft');
  });

  it('ignores an edit draft whose version is not stored', () => {
    expect(renderBody([editDraftOn('v-gone', 'r1')])).toBe(renderBody([]));
  });

  it('draws today’s actions when HomeLead and RecipeRows are called without editingIds', () => {
    const entry = makeEntry();
    expect(renderLead(entry)).toContain('Record batch');
    expect(renderRows([makeVersion({ id: 'v1', recipeId: 'r1' })])).toContain('Record batch');
  });

  it('hides the actions of exactly the recipes named in editingIds', () => {
    const entry = makeEntry();
    const lead = renderToStaticMarkup(
      <MemoryRouter>
        <HomeLead entry={entry} editingIds={new Set(['r1'])} />
      </MemoryRouter>,
    );
    expect(lead).not.toContain('Record batch');
    expect(lead).not.toContain('home__actions');
    const rows = renderToStaticMarkup(
      <MemoryRouter>
        <RecipeRows versions={[makeVersion({ id: 'v1', recipeId: 'r1' })]} editingIds={new Set(['r1'])} />
      </MemoryRouter>,
    );
    expect(rows).not.toContain('Record batch');
    const other = renderToStaticMarkup(
      <MemoryRouter>
        <RecipeRows versions={[makeVersion({ id: 'v1', recipeId: 'r1' })]} editingIds={new Set(['r9'])} />
      </MemoryRouter>,
    );
    expect(other).toContain('Record batch');
  });
});

describe('HomeBody — the empty shelf (D-08, 03.4-04 Task 3)', () => {
  it('renders the sentence and the two leading links, and no row, for an empty store', () => {
    const markup = renderBody([]);
    expect(markup).toContain('Nothing is in progress');
    expect(markup).toContain('href="/recipe-book"');
    expect(markup).toContain('href="/idea-log"');
    expect(markup).not.toContain('<li');
    expect(markup).not.toContain('home__lead');
  });

  it('renders a lead block and a list of one for a single recipe, not the empty state (D-06, D-12)', () => {
    const markup = renderBody([makeVersion()]);
    expect(markup).not.toContain('Nothing is in progress');
    expect(markup).toContain('home__lead');
    expect(markup.match(/<li /g)).toHaveLength(1);
  });
});

// Every <a> the app renders carries an explicit tabindex, closing
// G-03.4-r4-1 (.planning/debug/ipad-keyboard-locks-after-tab.md). WebKit
// admits an <a href> to the Tab order only under the embedder's
// TabsToLinks preference — off on Apple platforms, untouched by Full
// Keyboard Access — or when the link carries an explicit tabindex;
// 03.4-14 gave the shell's stops one, and Home's own links are this
// gap's other half. The rule is recorded in .claude/CLAUDE.md's
// Conventions. The pin is on rendered markup, not source text, because
// the attribute's whole effect is in the DOM WebKit reads.
describe('HomeBody — every link carries an explicit tabindex (G-03.4-r4-1, .planning/debug/ipad-keyboard-locks-after-tab.md)', () => {
  it('renders exactly 2 <a> opening tags for an empty store (Recipe book, Idea log), each carrying tabindex="0"', () => {
    const markup = renderBody([]);
    const tags = markup.match(/<a\b[^>]*>/g) ?? [];
    expect(tags).toHaveLength(2);
    for (const tag of tags) {
      expect(tag).toContain('tabindex="0"');
    }
  });

  it('renders exactly 12 <a> opening tags for three recipes, one per standing, the tasted one leading (Enter Sheet code 1; lead 3: name, Next version, Adapt; rows 8: not-yet-churned 2, awaiting-tasting 3, tasted 3), each carrying tabindex="0"', () => {
    const versions = [
      makeVersion({ id: 'v1', recipeId: 'r1', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeVersion({ id: 'v2', recipeId: 'r2', createdAt: '2026-01-02T00:00:00.000Z' }),
      makeVersion({ id: 'v3', recipeId: 'r3', createdAt: '2026-01-04T00:00:00.000Z' }),
    ];
    const batches = [
      makeBatch({ id: 'b2', versionId: 'v2', recordedAt: '2026-01-03T00:00:00.000Z', tasting: null }),
      makeBatch({ id: 'b3', versionId: 'v3', recordedAt: '2026-01-05T00:00:00.000Z', tasting: { tastedDate: '2026-01-06' } }),
    ];
    const markup = renderBody(versions, batches);
    const tags = markup.match(/<a\b[^>]*>/g) ?? [];
    expect(tags).toHaveLength(12);
    for (const tag of tags) {
      expect(tag).toContain('tabindex="0"');
    }
  });
});

// RecipeList — the loading state (03.4-13, G-03.4-1): before the store
// reads resolve, the page shows its wrapper, its title and a loading
// line, never nothing. renderToStaticMarkup runs no effects (react-dom/
// server, node environment — the same idiom this file already uses for
// HomeBody/HomeLead/RecipeRows), so versions/batches stay at their
// initial state and the component renders in exactly its loading state.
describe('RecipeList — the loading state (03.4-13, G-03.4-1)', () => {
  it('renders the page title and a loading line, and no recipe row, before the store reads resolve', () => {
    const markup = renderToStaticMarkup(
      <CatalogFixture>
        <MemoryRouter>
          <RecipeList />
        </MemoryRouter>
      </CatalogFixture>,
    );
    expect(markup).toContain('Pick up where you left off');
    expect(markup).toContain('home__loading');
    expect(markup).not.toContain('<li');
  });
});

// PHONE-01 (sketch 016 CONTRACT section 3 and section 11 number 3): below 724 a
// tasted recipe's Home row has no actions span at all and a tasted lead holds
// Adapt alone; the other two standings are as built. By prop, so no matchMedia
// stub: RecipeList reads the width, the presentational pieces are told it.
describe('Home below 724 (PHONE-01)', () => {
  const tastedBatches = [
    makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: { tastedDate: '2026-01-02' } }),
  ];
  const awaitingBatches = [makeBatch({ id: 'b1', versionId: 'v1', churn: { churnDate: '2026-01-01' }, tasting: null })];
  const version = makeVersion({ id: 'v1', recipeId: 'r1' });
  const widthProp = (below724) => (below724 === undefined ? {} : { below724 });
  const markupOf = (element) => renderToStaticMarkup(<MemoryRouter>{element}</MemoryRouter>);
  const rowsAt = (batches, below724) =>
    markupOf(<RecipeRows versions={[version]} batches={batches} {...widthProp(below724)} />);
  const leadAt = (standing, batches, below724) =>
    markupOf(<HomeLead entry={makeEntry({ standing, batches })} {...widthProp(below724)} />);
  const actionSpans = (markup) => markup.match(/<span class="home__actions">[\s\S]*?<\/span>/g) ?? [];
  const linkWords = (markup) =>
    actionSpans(markup).flatMap((span) => [...span.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((match) => match[1].trim()));

  it('a tasted row has no .home__actions and neither Next version nor Adapt', () => {
    const row = rowsAt(tastedBatches, true);
    expect(row).toContain('Tasted');
    expect(row).not.toContain('home__actions');
    expect(row).not.toContain('Next version');
    expect(row).not.toContain('Adapt');
  });

  it('a tasted lead has .home__actions with exactly one link, Adapt', () => {
    const lead = leadAt(TASTED, tastedBatches, true);
    expect(actionSpans(lead)).toHaveLength(1);
    expect(linkWords(lead)).toEqual(['Adapt']);
    expect(lead).not.toContain('Next version');
  });

  // Mark's answer to decide-p12-home-row-sentence (2026-11-23): Keep developing
  // is left out of Home's lead below 724, with or without a kept draft, so an
  // awaiting lead holds Record tasting alone (U4). The rows are as built.
  it('awaiting-tasting and not-yet-churned rows and leads are as built, except an awaiting lead below 724 leaves Keep developing out', () => {
    expect(linkWords(rowsAt(awaitingBatches, true))).toEqual(['Record tasting', 'Keep developing']);
    expect(linkWords(leadAt(AWAITING_TASTING, awaitingBatches, true))).toEqual(['Record tasting']);
    expect(linkWords(rowsAt([], true))).toEqual(['Record batch']);
    expect(linkWords(leadAt(NOT_YET_CHURNED, [], true))).toEqual(['Record batch']);
  });

  it('at below724 false, and with the prop left out, a tasted row and lead hold Next version and Adapt', () => {
    for (const below724 of [false, undefined]) {
      expect(linkWords(rowsAt(tastedBatches, below724))).toEqual(['Next version', 'Adapt']);
      expect(linkWords(leadAt(TASTED, tastedBatches, below724))).toEqual(['Next version', 'Adapt']);
    }
  });

  it('HomeBody hands the width to its lead and its rows', () => {
    const body = markupOf(<HomeBody versions={[version]} batches={tastedBatches} catalog={SEED_CATALOG} below724 />);
    const lead = body.match(/<section class="home__lead"[\s\S]*?<\/section>/)[0];
    const rows = body.slice(body.indexOf('home__list'));
    expect(linkWords(lead)).toEqual(['Adapt']);
    expect(rows).not.toContain('home__actions');
  });
});

// Sketch 016 CONTRACT sections 12 and 13, and Mark's answer to
// decide-p12-home-row-sentence (2026-11-23): below 724, a lead named by a kept
// Next version draft says "Draft: <name>. Finish it in a wider window." as
// plain text; a record act whose version holds that draft is left out of the
// markup; a row that loses it holds the same sentence in its place; and Keep
// developing is left out of every lead. From 724 up Home is as built.
describe('Home below 724 with a Next version draft kept (sketch 016 CONTRACT sections 12 and 13)', () => {
  const versions = [
    makeVersion({ id: 'mc-3', recipeId: 'mc', versionLabel: 'v3', createdAt: '2026-01-01T00:00:00.000Z' }),
    makeVersion({ id: 'mc-4', recipeId: 'mc', versionLabel: 'v4', createdAt: '2026-02-01T00:00:00.000Z' }),
    makeVersion({ id: 'ub-2', recipeId: 'ub', versionLabel: 'base', createdAt: '2026-01-03T00:00:00.000Z' }),
    makeVersion({ id: 'co-2', recipeId: 'co', versionLabel: 'coco', createdAt: '2026-01-04T00:00:00.000Z' }),
    makeVersion({ id: 'ol-1', recipeId: 'ol', versionLabel: 'oil', createdAt: '2026-01-05T00:00:00.000Z' }),
  ];
  const recipes = [
    { id: 'mc', name: 'Mexican Chocolate', description: '' },
    { id: 'ub', name: 'Underbelly Light Base', description: '' },
    { id: 'co', name: 'Coconut', description: '' },
    { id: 'ol', name: 'Olive Oil', description: '' },
  ];
  const awaiting = (id, versionId) =>
    makeBatch({ id, versionId, churn: { churnDate: '2026-01-02' }, tasting: null });
  const batches = [
    awaiting('b-mc', 'mc-3'),
    awaiting('b-co', 'co-2'),
    makeBatch({ id: 'b-ol', versionId: 'ol-1', churn: { churnDate: '2026-01-02' }, tasting: { tastedDate: '2026-01-03' } }),
  ];
  const planOn = (versionId, label, updatedAt) =>
    draftOn(versionId, { payload: { ...planPayloadFor(oliveOilVersion), versionLabel: label }, updatedAt });
  const mcDraft = planOn('mc-3', 'more cinnamon', '2026-03-02T00:00:00.000Z');
  const ubDraft = planOn('ub-2', 'less cream', '2026-03-01T00:00:00.000Z');

  const bodyAt = (drafts, below724, extra = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <HomeBody
          versions={versions}
          batches={batches}
          recipes={recipes}
          drafts={drafts}
          catalog={SEED_CATALOG}
          {...(below724 === undefined ? {} : { below724 })}
          {...extra}
        />
      </MemoryRouter>,
    );
  const rowOf = (markup, recipeId) =>
    markup.match(/<li class="home__row">[\s\S]*?<\/li>/g).find((row) => row.includes(`href="/notebook/${recipeId}/`));
  const wordsIn = (markup) =>
    [...markup.matchAll(/<a [^>]*class="home__action[^"]*"[^>]*>([^<]*)<\/a>/g)].map((match) => match[1].trim());
  const sentence = (name) => `Draft: ${name}. Finish it in a wider window.`;
  const rowDrafts = (markup) => markup.match(/<p class="home__row-draft">/g) ?? [];

  it('B1: the lead line is the sentence as plain text, with no link and no Go to draft', () => {
    const markup = bodyAt([mcDraft, ubDraft], true);
    expect(draftLine(markup)).toBe(`<p class="home__lead-draft">${sentence('Version 3 · more cinnamon')}</p>`);
  });

  it('B2: the lead holds no actions span, Record tasting being left out with its version held and Keep developing out below 724', () => {
    expect(leadOf(bodyAt([mcDraft, ubDraft], true))).not.toContain('home__actions');
  });

  it('B3: the row that loses its record act has no actions and holds the sentence right after its meta', () => {
    const markup = bodyAt([mcDraft, ubDraft], true);
    const mc = rowOf(markup, 'mc');
    expect(mc).not.toContain('home__actions');
    expect(mc).toMatch(
      new RegExp(`</span></span><p class="home__row-draft">${sentence('Version 3 · more cinnamon').replace(/[.·]/g, '\\$&')}</p></li>$`),
    );
    const ub = rowOf(markup, 'ub');
    expect(ub).not.toContain('home__actions');
    expect(ub).toContain(`<p class="home__row-draft">${sentence('Version 2 · less cream')}</p>`);
    expect(wordsIn(rowOf(markup, 'co'))).toEqual(['Record tasting', 'Keep developing']);
    const ol = rowOf(markup, 'ol');
    expect(ol).not.toContain('home__actions');
    expect(ol).not.toContain('home__row-draft');
    expect(rowDrafts(markup)).toHaveLength(2);
  });

  it('B4: a draft on another version than the record act opens leaves the act in the lead and the row, the lead naming the draft (U5)', () => {
    const other = planOn('mc-4', 'later', '2026-03-02T00:00:00.000Z');
    const markup = bodyAt([other], true);
    expect(draftLine(markup)).toBe(`<p class="home__lead-draft">${sentence('Version 3 · later')}</p>`);
    expect(wordsIn(leadOf(markup))).toEqual(['Record tasting']);
    const mc = rowOf(markup, 'mc');
    expect(wordsIn(mc)).toEqual(['Record tasting', 'Keep developing']);
    expect(mc).not.toContain('home__row-draft');
  });

  it('B6: a kept Correct draft keeps the built line and link, and the lead its Record tasting (U1)', () => {
    const correct = correctDraftOn('mc-3', 'b-mc');
    const markup = bodyAt([correct], true);
    expect(draftLine(markup)).toContain('Draft open on this version ·');
    expect(draftHref(markup)).toBe('/notebook/mc/mc-3/batch/b-mc');
    expect(draftLine(markup)).toContain('Go to draft');
    expect(wordsIn(leadOf(markup))).toEqual(['Record tasting']);
    expect(markup).not.toContain('home__row-draft');
  });

  it('B7: a recipe with an edit kept has no actions and no sentence on its row (U2)', () => {
    const ubVersion = versions.find((version) => version.id === 'ub-2');
    const edit = {
      ...buildDraftRecord({
        versionId: 'ub-2',
        kind: 'edit',
        payload: { recipeId: 'ub', versionId: 'ub-2', name: 'Underbelly Light Base' },
        now: '2026-03-01T00:00:00.000Z',
      }),
      ...editBase(editSeed(ubVersion, recipes[1], SEED_CATALOG.styles ?? []), ubVersion),
    };
    const markup = bodyAt([mcDraft, edit], true);
    const ub = rowOf(markup, 'ub');
    expect(ub).not.toContain('home__actions');
    expect(ub).not.toContain('home__row-draft');
  });

  it('B8: a version name typed as markup renders as text in the lead and on the row', () => {
    const markup = bodyAt([planOn('mc-3', '<b>x</b>', '2026-03-02T00:00:00.000Z')], true);
    expect(draftLine(markup)).toContain('Version 3 · &lt;b&gt;x&lt;/b&gt;');
    expect(rowOf(markup, 'mc')).toContain('Version 3 · &lt;b&gt;x&lt;/b&gt;');
    expect(markup).not.toContain('<b>');
  });

  it('B9: from 724 up Home is as built, whether the prop is false or left out', () => {
    const drafts = [mcDraft, ubDraft];
    const widthFalse = bodyAt(drafts, false);
    expect(bodyAt(drafts, undefined)).toBe(widthFalse);
    expect(draftLine(widthFalse)).toMatch(/^<p class="home__lead-draft">Draft open on this version ·\s*<a [^>]*>Go to draft<\/a><\/p>$/);
    expect(wordsIn(leadOf(widthFalse))).toEqual(['Record tasting', 'Keep developing']);
    expect(wordsIn(rowOf(widthFalse, 'mc'))).toEqual(['Record tasting', 'Keep developing']);
    expect(wordsIn(rowOf(widthFalse, 'ub'))).toEqual(['Record batch']);
    expect(wordsIn(rowOf(widthFalse, 'co'))).toEqual(['Record tasting', 'Keep developing']);
    expect(wordsIn(rowOf(widthFalse, 'ol'))).toEqual(['Next version', 'Adapt']);
    expect(widthFalse).not.toContain('home__row-draft');
  });

  it('B10: a stale plan draft is gone to, not held, and the actions are as built (U7, 261224-gjd)', () => {
    const stale = { ...mcDraft, shapeVersion: 2 };
    const markup = bodyAt([stale], true);
    expect(draftLine(markup)).toContain('>Go to draft</a>');
    expect(wordsIn(rowOf(markup, 'mc'))).toEqual(['Record tasting', 'Keep developing']);
    expect(markup).not.toContain('home__row-draft');
  });

  it('B11: a plan draft on a tasted recipe leads with the sentence and Adapt, its row bare (U3, U6)', () => {
    const markup = bodyAt([planOn('ol-1', 'more oil', '2026-03-02T00:00:00.000Z')], true);
    expect(draftLine(markup)).toBe(`<p class="home__lead-draft">${sentence('Version 2 · more oil')}</p>`);
    expect(wordsIn(leadOf(markup))).toEqual(['Adapt']);
    const ol = rowOf(markup, 'ol');
    expect(ol).not.toContain('home__actions');
    expect(ol).not.toContain('home__row-draft');
  });
});

// D-12 (Phase 14, sketch 019 home-link.html): the policy's one link, the library's Standalone Text link,
// stands in a line of its own after Home's body, so it is there whatever Home shows. RecipeList's own
// markup is the loading state here (renderToStaticMarkup runs no effects); HomeBody's is the body.
describe("Home's foot link (Phase 14, D-12)", () => {
  const loadingMarkup = () =>
    renderToStaticMarkup(
      <CatalogFixture>
        <MemoryRouter>
          <RecipeList />
        </MemoryRouter>
      </CatalogFixture>,
    );

  it('holds exactly one link to /privacy, in a p.home__foot, as the library Text link in the App look', () => {
    const markup = loadingMarkup();
    expect(markup.match(/href="\/privacy"/g) ?? []).toHaveLength(1);
    const foot = markup.match(/<p class="home__foot">(.*?)<\/p>/);
    expect(foot, 'expected a p.home__foot').toBeTruthy();
    const anchor = foot[1].match(/<a\b[^>]*>(.*?)<\/a>/);
    expect(anchor, 'expected the link inside the foot line').toBeTruthy();
    expect(anchor[0]).toContain('href="/privacy"');
    expect(anchor[0]).toMatch(/class="[^"]*\bsc-link\b/);
    expect(anchor[0]).toContain('data-look="app"');
    expect(anchor[0]).toContain('tabindex="0"');
    expect(anchor[1]).toBe('Privacy and network policy');
  });

  it('stands after the loading line, inside div.home, so it follows Home\'s body whatever Home shows', () => {
    const markup = loadingMarkup();
    expect(markup.indexOf('home__foot')).toBeGreaterThan(markup.indexOf('home__loading'));
    expect(markup).toMatch(/<div class="home">.*home__foot.*<\/div><\/div>$/);
  });

  it("does not put the link in HomeBody, with recipes or without", () => {
    const empty = renderBody([]);
    expect(empty).not.toContain('/privacy');
    const withRecipes = renderBody([makeVersion()]);
    expect(withRecipes).not.toContain('/privacy');
  });
});

// Phase 15 (OFFL-03, D-11, sketch 020 home-advice-line.html): in a Safari tab on the iPad or the iPhone, and
// nowhere else, a second Standalone link, "Add Sprinkles to Home Screen", follows the policy link and goes to
// the advice at /privacy#what-stays; elsewhere it is left out of the markup. The device is stood in through
// navigator properties set for the render and put back after; the Mac and the iPad's Home Screen app are the
// spike's own readings (15-SPIKE.md "Runs"), the iPhone and Chrome on iOS are research's examples (phone work
// is deferred).
describe("Home's foot advice line (Phase 15, D-11)", () => {
  const APPLE = 'Apple Computer, Inc.';
  const IPAD_SAFARI_TAB = {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15',
    vendor: APPLE,
    platform: 'MacIntel',
    maxTouchPoints: 5,
  };
  const MAC_SAFARI_TAB = { ...IPAD_SAFARI_TAB, maxTouchPoints: 0 };
  const IPAD_HOME_SCREEN_APP = { ...IPAD_SAFARI_TAB, standalone: true };
  const IPHONE_SAFARI_TAB = {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    vendor: APPLE,
    platform: 'iPhone',
    maxTouchPoints: 5,
  };
  const CHROME_ON_IOS = {
    ...IPHONE_SAFARI_TAB,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.37 Mobile/15E148 Safari/604.1',
  };

  const footOn = (device) => {
    const names = device ? Object.keys(device) : [];
    for (const name of names) Object.defineProperty(navigator, name, { value: device[name], configurable: true });
    try {
      const markup = renderToStaticMarkup(
        <CatalogFixture>
          <MemoryRouter>
            <RecipeList />
          </MemoryRouter>
        </CatalogFixture>,
      );
      const foot = markup.match(/<p class="home__foot">(.*?)<\/p>/);
      expect(foot, 'expected a p.home__foot').toBeTruthy();
      return [...foot[1].matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)].map((m) => ({ attributes: m[1], href: m[1].match(/href="([^"]*)"/)[1], words: m[2] }));
    } finally {
      for (const name of names) delete navigator[name];
    }
  };

  for (const [name, device] of [
    ['a Safari tab on the iPad', IPAD_SAFARI_TAB],
    ['a Safari tab on the iPhone', IPHONE_SAFARI_TAB],
  ]) {
    it(`holds two links on ${name}: the policy link first, then "Add Sprinkles to Home Screen" to /privacy#what-stays`, () => {
      const links = footOn(device);
      expect(links.map((l) => l.href)).toEqual(['/privacy', '/privacy#what-stays']);
      expect(links.map((l) => l.words)).toEqual(['Privacy and network policy', 'Add Sprinkles to Home Screen']);
      // the library's Standalone Text link in the App look, in the Tab order, as the policy link
      expect(links[1].attributes).toMatch(/class="[^"]*\bsc-link\b/);
      expect(links[1].attributes).toContain('data-look="app"');
      expect(links[1].attributes).toContain('tabindex="0"');
    });
  }

  for (const [name, device] of [
    ['the default device', null],
    ['a Safari tab on the Mac', MAC_SAFARI_TAB],
    ['the iPad in a Home Screen app', IPAD_HOME_SCREEN_APP],
    ['Chrome on iOS', CHROME_ON_IOS],
  ]) {
    it(`holds exactly the one policy link on ${name}, as before`, () => {
      const links = footOn(device);
      expect(links.map((l) => l.href)).toEqual(['/privacy']);
      expect(links[0].words).toBe('Privacy and network policy');
    });
  }
});
