#!/bin/bash
# Run from the Sprinkles repository root. Uses installed dependencies and an isolated checkout.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"
work=$(mktemp -d "${TMPDIR:-/tmp}/sprinkles-review.XXXXXX")
echo "Review checkout left at $work"
git archive 29b65202 app | tar -xf - -C "$work"
ln -s "$root/app/node_modules" "$work/app/node_modules"
cd "$work/app"
printf '%s\n' 'export default {test:{pool:"threads",maxWorkers:3}}' > review.config.mjs
cat >>src/store/sync-apply.test.js <<'TESTS'

describe('Architecture review 29b65202', () => {
  it('a stale same-part local save loses the earlier unsent value', async () => {
    const db = await joinedDevice();
    await db.saveBatch(churned(B1, 'offline A'), { expected: B1 });
    await db.saveBatch(churned(B1, 'stale B'), { expected: B1 });
    expect((await db.getBatch(B1.id)).churn.nextTimeNote).toBe('stale B');
    expect((await db.waitingChanges()).map(x => x.body.churn.nextTimeNote)).toEqual(['stale B']);
    for (const store of ['batches','syncMeta','syncNotes','kept']) {
      expect(JSON.stringify(await rawRead(store))).not.toContain('offline A');
    }
  });
  it('old family delete removes a replacement when callers overlap', async () => {
    const db = await joinedDevice();
    const other = createRepository();
    await db.saveDraft({versionId:V1.id,kind:'plan',payload:{text:'old'}});
    await other.saveDraft({versionId:V1.id,kind:'amend',payload:{text:'new'}});
    expect(await db.deleteDraft(V1.id,'plan')).toBe(true);
    expect(await other.getDraft(V1.id)).toBeUndefined();
  });
  it('a late pull page moves the device cursor backwards', async () => {
    const db = await joinedDevice();
    for (const seq of [60,45]) {
      const batch = churned(B1, String(seq));
      await db.applyPulled(page([record('batches',batch,seq===60?3:2,seq)]));
    }
    expect((await db.getBatch(B1.id)).churn.nextTimeNote).toBe('60');
    expect((await db.deviceSyncState()).cursor).toBe(45);
  });
});
it('Architecture review: a duplicate old ack regresses sync metadata after a newer ack', async () => {
  const db = await joinedDevice();
  const a = churned(B1,'A'), b = churned(B1,'B');
  for (const [body,key,rev] of [[a,'first',2],[b,'second',3]]) {
    await db.saveBatch(body);
    await db.markSent([change('batches',body,key)]);
    await db.applySent([change('batches',body,key)], [result(key,'applied',rev,30+rev,body)]);
  }
  expect(await db.waitingChanges()).toEqual([]);
  await db.applySent([change('batches',a,'first')], [result('first','applied',2,32,a)]);
  expect((await metaRow('batches',B1.id)).rev).toBe(2);
  expect((await db.waitingChanges())[0].body).toEqual(b);
});
TESTS
printf '\nexport {cutSends};\n' >>src/central/sync.js
cat >src/central/review.test.js <<'TESTS'
import {it,expect} from 'vitest';
import {cutSends} from './sync.js';
import {readChanges} from '../../worker/changes.js';
it('Architecture review: the Worker rejects an oversized group',async()=>{
 const entries=Array.from({length:3},(_,i)=>{
   const change={tbl:i?'versions':'recipes',id:i?'v'+i:'r',baseRev:0,body:{recipeId:'r',text:'a'.repeat(i?530000:1)}};
   const wire={...change,opKey:String(i),body:JSON.stringify(change.body)};
   return {change,wire,bytes:JSON.stringify(wire).length};
 });
 const sends=cutSends(entries);
 expect(sends).toHaveLength(1);
 const body=JSON.stringify({changes:sends[0].map(x=>x.wire),clears:[]});
 const response=await readChanges(new Request('https://example.invalid',{method:'POST',headers:{'Content-Type':'application/json'},body}));
 expect(response.status).toBe(413);
});
TESTS
node node_modules/vitest/vitest.mjs run --config review.config.mjs src/store/sync-apply.test.js src/central/review.test.js -t 'Architecture review' --reporter=verbose

