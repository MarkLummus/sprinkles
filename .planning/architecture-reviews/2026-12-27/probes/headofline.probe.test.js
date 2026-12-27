import { describe, expect, it } from 'vitest';
import { device, fakeCentral, group, theStore } from './harness.js';

// A send the Worker answers 500 for, every time (a fault tied to one change): what happens to the other changes?
describe('one send that always fails', () => {
  it('holds back every change in it and after it, run after run', async () => {
    const store = fakeCentral();
    const poison = 'coconut';
    const ref = {
      current: async (path, init = {}) => {
        if ((init.method ?? 'GET') === 'POST' && String(init.body).includes(`\\"id\\":\\"${poison}\\"`)) {
          return new Response(JSON.stringify({ error: 'failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
        return store(path, init);
      },
    };
    const d = await device(ref);
    expect((await d.engine.run('warm')).end).toBe('ok');
    const coconut = group('coconut').recipe;
    const standard = group('standard-base').recipe;
    await d.repository.saveRecipe({ ...coconut, description: 'poison' });
    await d.repository.saveRecipe({ ...standard, description: 'innocent' });
    const ends = [];
    for (let i = 0; i < 3; i += 1) ends.push((await d.engine.run('retry')).end);
    const s = await theStore(store);
    console.log(JSON.stringify({ ends, waiting: await d.repository.waitingCount(), innocentAtStore: s.records.get('recipes:standard-base').body.description, state: { failed: d.engine.getState().failed, lookAt: d.engine.getState().lookAt } }));
    expect(s.records.get('recipes:standard-base').body.description).toBe('');
  });
});
