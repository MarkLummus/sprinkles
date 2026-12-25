import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { repository } from '../store/repository.js';
import { versionIdentity } from '../domain/lineage.js';
import { newestDraft, isPenDraft } from '../domain/draft.js';
import { keptDraftFits } from '../domain/firstVersion.js';
import { activeWork, NOT_YET_CHURNED, AWAITING_TASTING, TASTED, STANDING_WORDS } from '../domain/lastEvent.js';
import { notebookPath } from './notebookPaths.js';
import { batchCountWords } from './countWords.js';
import { useCatalog } from './CatalogContext.jsx';
import { useBelow724 } from './useBelowDesktop.js';
import { heldDraftLine } from './VersionRow.jsx';
import { TextLink } from './library/TextLink.jsx';
import { readDevice, isIosSafariTab } from '../offline/safariTab.js';

// Home — "Active work first" (.impeccable/surfaces/route.md, Home
// direction amendment 2026-09-20; DESIGN.md "App marks"). The outer
// element keeps its one existing class, once: two live assertions
// (cross-cutting.test.js) depend on that class name's attribute string
// appearing exactly once in this file's own source, and on app.css's
// matching rule staying the page's one inline gutter, so this world
// renders in a child under its own root class, "home", rather than by
// extending that outer element's class. The header, brand, nav and
// import/export controls moved into Shell.jsx (D-09, D-15) — they now
// render once, in the tools row, on every route.
export function RecipeList() {
  // Shell.jsx increments this after a successful import (via the Outlet
  // context), so this route reloads its own data with no page reload and
  // without Shell reaching into this route's state.
  const storeRevision = useOutletContext();
  const { catalog } = useCatalog();
  const [versions, setVersions] = useState(null);
  const [batches, setBatches] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const below724 = useBelow724();

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      repository.listVersions(),
      repository.getAllBatches(),
      repository.listRecipes(),
      repository.listDrafts(),
    ]).then(([loadedVersions, loadedBatches, loadedRecipes, loadedDrafts]) => {
      if (!cancelled) {
        setVersions(loadedVersions);
        setBatches(loadedBatches);
        setRecipes(loadedRecipes);
        setDrafts(loadedDrafts);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storeRevision]);

  return (
    <div className="list-page">
      <div className="home">
        <h1 className="home__title">Pick up where you left off</h1>
        {versions === null ? (
          <p className="home__loading">Loading your recipes…</p>
        ) : (
          <HomeBody versions={versions} batches={batches} recipes={recipes} drafts={drafts} catalog={catalog} below724={below724} />
        )}
        {/* D-12 (sketch 019 home-link.html): the policy's one link, the library's Standalone Text link, at the foot of Home's body.
            Phase 15 (D-11, sketch 020 home-advice-line.html): in a Safari tab on the iPad or iPhone, and nowhere else, a second
            Standalone link beside it, 20px to its right, leads to the Home Screen advice at /privacy#what-stays; elsewhere it is left out of the markup. */}
        <p className="home__foot">
          <TextLink to="/privacy">Privacy and network policy</TextLink>
          {isIosSafariTab(readDevice()) ? <TextLink to="/privacy#what-stays">Add Sprinkles to Home Screen</TextLink> : null}
        </p>
      </div>
    </div>
  );
}

// The body below the title: the empty shelf (D-08) when the store holds
// no recipes, or the lead block and the rows (D-06, D-12) otherwise. A
// separate presentational component, over plain versions/batches props,
// so it is testable without driving RecipeList's own fetch effect — the
// same convention HomeLead and RecipeRows already establish.
export function HomeBody({ versions, batches, recipes = [], drafts = [], catalog, below724 = false }) {
  if (versions.length === 0) {
    return (
      <div className="home__empty">
        <p>Nothing is in progress right now.</p>
        <p>
          <Link to="/recipe-book" className="home__empty-lead" tabIndex={0}>
            Recipe book
          </Link>{' '}
          and{' '}
          <Link to="/idea-log" className="home__empty-lead" tabIndex={0}>
            Idea log
          </Link>{' '}
          are ready when you are.
        </p>
      </div>
    );
  }
  const work = activeWork(versions, batches, recipes);
  // D-18: an open draft keeps every other opener disabled on its recipe, so
  // the recipe holding the newest draft takes the lead (whatever its place in
  // the list below, which keeps its order) and names it. Every pen draft of a
  // stored version is named, one that no longer fits included, and an edit
  // that no longer fits: its page shows the words and deletes nothing
  // (261224-gjd, 261224-r76). Below 724 (sketch 016 CONTRACT sections 12 and
  // 13, Mark's answer to decide-p12-home-row-sentence, 2026-11-23) a Next
  // version draft that fits (keptDraftFits, the check the recipe page's restore
  // runs) is held shut on the version page, so Home
  // says where it is finished instead of linking to it, and leaves out the
  // record act on its version.
  const fitsItsVersion = (record) => {
    const version = versions.find((candidate) => candidate.id === record.versionId);
    const recipe = recipes.find((candidate) => candidate.id === version.recipeId);
    return keptDraftFits(record, { version, recipe, versions, batches: batches.filter((batch) => batch.versionId === version.id), catalog });
  };
  const kept = drafts.filter((record) => (isPenDraft(record) || record.kind === 'edit') && versions.some((candidate) => candidate.id === record.versionId));
  const fitting = kept.filter(fitsItsVersion);
  // An edit that fits is resumed from the Notebook and its version's page, and is not named here, as before.
  const draft = newestDraft(kept.filter((record) => record.kind !== 'edit' || !fitting.includes(record)));
  const draftVersion = draft ? versions.find((version) => version.id === draft.versionId) : null;
  // A Map keyed by version id, never an object written by a stored id.
  const heldPlans = new Map();
  if (below724) {
    for (const record of fitting) {
      if (record.kind === 'plan') heldPlans.set(record.versionId, record);
    }
  }
  // D-24: a recipe holding a kept edit draft offers no Next version or Record
  // batch here either (either would close the edit window). The draft's version
  // names the recipe. One that no longer fits has no edit window left to keep.
  const editingIds = new Set(
    fitting.filter((record) => record.kind === 'edit').map((record) => versions.find((candidate) => candidate.id === record.versionId).recipeId),
  );
  const lead = (draftVersion && work.find((entry) => entry.id === draftVersion.recipeId)) || work[0] || null;
  // A Correct draft opens beside the batch it corrects, so that is where the
  // link goes while the batch is stored; otherwise, and for the other two
  // kinds, to the version.
  const draftBatchId =
    draft?.kind === 'amend' && batches.some((batch) => batch.id === draft.amendingBatchId && batch.versionId === draft.versionId) ? draft.amendingBatchId : null;
  const leadDraftLine = lead && below724 && draft?.kind === 'plan' && fitting.includes(draft) ? heldDraftLine(draft, lead.versions.length) : null;
  return (
    <>
      <HomeLead
        entry={lead}
        draftVersion={lead && draftVersion ? draftVersion : null}
        draftPath={draftVersion ? notebookPath(draftVersion.recipeId, draftVersion.id, draftBatchId) : null}
        draftLine={leadDraftLine}
        heldPlans={heldPlans}
        editingIds={editingIds}
        below724={below724}
      />
      <div className="home__section-row">
        <h2 className="home__section">Recipes</h2>
        <Link className="home__code-link" to="/search" tabIndex={0}>Enter Sheet code</Link>
      </div>
      <RecipeRows
        versions={versions}
        batches={batches}
        recipes={recipes}
        editingIds={editingIds}
        heldPlans={heldPlans}
        below724={below724}
      />
    </>
  );
}

// The lead block (D-06, D-12, D-18, gap 5): the recipe the maker touched
// last, as a larger, bordered block above the list — the board's own
// order (board 170 lines 49-79): the destination rod, the identity
// column (the place it lives in, its name as a link to its latest
// version, the version identity), a Next time column captioned in the
// app's own words when its newest batch carries one, and the standing's
// own actions — RowActions over this same entry, so the lead's action is
// always the one its own row shows. The meta line carries the version
// identity alone (Mark, UAT test 6 ruling 6.4 of 2026-09-22, against
// board 170's own meta) — whether the board's standing word and
// last-batch date should join it is open, not decided. A separate
// presentational component, over one activeWork() entry, so it is
// testable without driving RecipeList's own fetch effect — the same
// convention RecipeRows already establishes. Every recipe lives in the
// Notebook this phase (03.4-CONTEXT.md), so the place name reads the
// Notebook's own text companion.
export function HomeLead({
  entry,
  draftVersion = null,
  draftPath = null,
  draftLine = null,
  heldPlans = new Map(),
  editingIds = new Set(),
  below724 = false,
}) {
  if (!entry) return null;
  const nextTime = entry.batches[0]?.churn?.nextTimeNote ?? null;
  return (
    <section className="home__lead">
      <span className="home__rail" aria-hidden="true" />
      <div className="home__lead-identity">
        <p className="home__lead-place">Notebook</p>
        <h2 className="home__lead-name">
          <Link to={notebookPath(entry.id, entry.latestVersion.id)} tabIndex={0}>{entry.name}</Link>
        </h2>
        <p className="home__lead-meta">{versionIdentity(entry.versions, draftVersion ?? entry.latestVersion)}</p>
        {draftVersion && draftLine !== null && <p className="home__lead-draft">{draftLine}</p>}
        {draftVersion && draftLine === null && (
          <p className="home__lead-draft">
            Draft open on this version ·{' '}
            <Link to={draftPath} tabIndex={0}>Go to draft</Link>
          </p>
        )}
      </div>
      {/* Notes render as text, never as markup — no dangerouslySetInnerHTML
          (T-03.4-12). The caption is the app's own label, not the
          maker's words (DESIGN.md's Hand Rule) — only the note beneath
          it reads the hand role class plan 02 shipped in app.css, which
          carries the face, colour and leading; home__lead-next-time
          carries spacing and measure only. */}
      {nextTime && (
        <div className="home__lead-next">
          <p className="home__lead-caption">Next time</p>
          <p className="home__lead-next-time app-hand">{nextTime}</p>
        </div>
      )}
      {!editingIds.has(entry.id) && (
        <RowActions entry={entry} below724={below724} held={heldPlans.has(recordActVersionId(entry))} lead />
      )}
    </section>
  );
}

// Every recipe lives in the Notebook this phase (03.4-CONTEXT.md D-07) —
// read from this one function so a second destination becomes a change
// here and in the matching home.css rule, not a rewrite of the row's own
// markup.
function placeNameFor() {
  return 'Notebook';
}

// The version the row's record act opens (sketch 016 CONTRACT sections 12 and
// 13): the latest version for Record batch, the awaiting batch's version for
// Record tasting, and none for a tasted recipe, which Home gives no record act.
function recordActVersionId(entry) {
  if (entry.standing === NOT_YET_CHURNED) return entry.latestVersion.id;
  if (entry.standing === AWAITING_TASTING) return entry.batches[0].versionId;
  return null;
}

// The row's next action(s) (D-07, D-11): one filled action, and at most
// one outline secondary, chosen by the recipe's own standing. Record
// tasting is the one action that opens the newest batch at its own address,
// under the version that batch was recorded against, which can be older than
// the latest version (the batch awaiting a tasting, per the Home brief's
// "return to a tasting"); every other action opens the recipe at its latest
// version. Record tasting asks the batch page to open its tasting pen, and
// Next version asks the recipe page to open its Next version pen, each through
// route state the page uses once. Below 724 a tasted recipe loses Next version
// (PHONE-01, CONTRACT section 3 and section 11 number 3): its row has no actions
// span at all, and its lead holds Adapt alone. Also below 724, a record act on
// a version holding a kept Next version draft is held and returns nothing, the
// whole span (CONTRACT sections 12 and 13), and Keep developing is left out of
// the lead, with or without a draft (Mark's answer to
// decide-p12-home-row-sentence, 2026-11-23). A row's Keep developing is as
// built.
function RowActions({ entry, below724 = false, lead = false, held = false }) {
  const latestPath = notebookPath(entry.id, entry.latestVersion.id);
  if (entry.standing === NOT_YET_CHURNED) {
    if (held) return null;
    return (
      <span className="home__actions">
        <Link to={latestPath} className="home__action" tabIndex={0}>
          Record batch
        </Link>
      </span>
    );
  }
  if (entry.standing === AWAITING_TASTING) {
    if (held) return null;
    const awaiting = entry.batches[0];
    const tastingPath = notebookPath(entry.id, awaiting.versionId, awaiting.id);
    return (
      <span className="home__actions">
        <Link to={tastingPath} state={{ startTasting: true }} className="home__action" tabIndex={0}>
          Record tasting
        </Link>
        {!(below724 && lead) && (
          <Link to={latestPath} className="home__action home__action--secondary" tabIndex={0}>
            Keep developing
          </Link>
        )}
      </span>
    );
  }
  if (entry.standing === TASTED) {
    if (below724 && !lead) return null;
    if (below724) {
      return (
        <span className="home__actions">
          <Link to={latestPath} className="home__action home__action--secondary" tabIndex={0}>
            Adapt
          </Link>
        </span>
      );
    }
    return (
      <span className="home__actions">
        <Link to={latestPath} state={{ startNextVersion: true }} className="home__action" tabIndex={0}>
          Next version
        </Link>
        <Link to={latestPath} className="home__action home__action--secondary" tabIndex={0}>
          Adapt
        </Link>
      </span>
    );
  }
  // No fourth branch: D-07's other two standings need the Recipe Book
  // and the Idea Log, which lastEvent.js's standingFor never returns
  // this phase (03.4-CONTEXT.md decision #2).
  return null;
}

// The list itself, split out as a presentational component over an array
// (the same convention RecipeHistory.jsx establishes and HomeLead now
// shares) so it is testable without driving RecipeList's own fetch
// effect. One row per recipe, at its most recently created version, in
// recency order (D-05, D-06) — hides nothing permanently: every
// superseded version stays reachable through the history outline on the
// recipe page (RecipeHistory.jsx). The lead recipe stays in this list
// too (D-12): activeWork's own first entry is not excluded here.
//
// batches and recipes default to [] so the existing tests, which pass
// versions alone, keep passing.
export function RecipeRows({
  versions,
  batches = [],
  recipes = [],
  editingIds = new Set(),
  heldPlans = new Map(),
  below724 = false,
}) {
  const work = activeWork(versions, batches, recipes);
  return (
    <ul className="home__list">
      {work.map((entry) => {
        const batchCount = entry.batches.length;
        const heldPlan = heldPlans.get(recordActVersionId(entry));
        return (
          <li key={entry.id} className="home__row">
            <span className="home__rail" aria-hidden="true" />
            <p className="home__place">{placeNameFor()}</p>
            <h2 className="home__name">
              <Link to={notebookPath(entry.id, entry.latestVersion.id)} tabIndex={0}>{entry.name}</Link>
            </h2>
            <span className="home__standing">{STANDING_WORDS[entry.standing]}</span>
            <span className="home__meta">
              <span className="home__tally" aria-hidden="true">
                {Array.from({ length: batchCount }, (_, i) => (
                  <span key={i} className="home__tally-mark" />
                ))}
              </span>
              <span className="home__count">{batchCountWords(batchCount)}</span>
            </span>
            {!editingIds.has(entry.id) &&
              (heldPlan ? (
                <p className="home__row-draft">{heldDraftLine(heldPlan, entry.versions.length)}</p>
              ) : (
                <RowActions entry={entry} below724={below724} />
              ))}
          </li>
        );
      })}
    </ul>
  );
}
