import { describe, expect, it } from 'vitest';
import { device, fakeCentral, group, theStore } from './harness.js';

const standard = group('standard-base');
const RECIPE = standard.recipe;

describe('a joined device meets a store that is not the one it joined', () => {
  it('store restored to an earlier state (or another maker): what the device does', async () => {
    const storeA = fakeCentral();
    const ref = { current: storeA };
    const d = await device(ref);
    expect(d.first.end).toBe('ready');
    expect((await d.engine.run('warm')).end).toBe('ok');

    // The maker saves on this device and it syncs to store A.
    await d.repository.saveRecipe({ ...RECIPE, description: 'saved and sent to A' });
    expect((await d.engine.run('save')).end).toBe('ok');
    expect(await d.repository.waitingCount()).toBe(0);
    const a = await theStore(storeA);
    expect(a.records.get(`recipes:${RECIPE.id}`).body.description).toBe('saved and sent to A');
    const cursorBefore = (await d.repository.deviceSyncState()).cursor;

    // Now the device talks to a store that is back at the seed (a D1 restore, or another maker's fresh copy),
    // in which another device has since renamed a different recipe.
    const storeB = fakeCentral();
    const coconut = group('coconut').recipe;
    const post = await storeB('/api/changes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Sprinkles-Data-Version': '1' },
      body: JSON.stringify({ changes: [{ opKey: 'other-device-1', tbl: 'recipes', id: coconut.id, baseRev: 1, base: null, body: JSON.stringify({ ...coconut, description: 'written at B by another device' }) }], clears: [] }),
    });
    expect(post.status).toBe(200);
    ref.current = storeB;

    const run = await d.engine.run('visible');
    const state = d.engine.getState();
    const b = await theStore(storeB);
    const local = await d.repository.getRecipe(RECIPE.id);
    const localCoconut = await d.repository.getRecipe(coconut.id);
    console.log(JSON.stringify({
      runEnd: run.end,
      cursorBefore,
      cursorAfter: (await d.repository.deviceSyncState()).cursor,
      waiting: await d.repository.waitingCount(),
      failed: state.failed, behind: state.behind, signedOut: state.signedOut, lookAt: state.lookAt,
      deviceRecipeDescription: local.description,
      storeBRecipeDescription: b.records.get(`recipes:${RECIPE.id}`).body.description,
      storeBCoconut: b.records.get(`recipes:${coconut.id}`),
      deviceCoconutDescription: localCoconut.description,
    }, null, 1));

    // And a later local edit of the record whose base rev is ahead of store B's rev.
    await d.repository.saveRecipe({ ...local, description: 'edited after the switch' }, { expected: local });
    const run2 = await d.engine.run('save');
    const b2 = await theStore(storeB);
    console.log(JSON.stringify({ run2: run2.end, storeBAfterEdit: b2.records.get(`recipes:${RECIPE.id}`), keptAtB: [...b2.kept.values()].map((k) => ({ why: k.why, id: k.id, description: k.body.description })), lookAt: d.engine.getState().lookAt }, null, 1));
  });
});
