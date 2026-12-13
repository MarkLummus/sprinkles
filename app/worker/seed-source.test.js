// Plan 16-08, Task 2 (D-01, D-02): what the Worker's seed is built from, in Node. The seed is data built
// into the Worker; this file holds it to the source it is generated from, and holds every id ever shipped
// to the ledger.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { buildWorkerSeed } from '../scripts/build-worker-seed.mjs';
import { SEED_RECORDS, SEED_REV } from './seed.generated.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../..');
const LEDGER_PATH = 'app/worker/seed-ledger.json';
const ledger = JSON.parse(fs.readFileSync(path.join(HERE, 'seed-ledger.json'), 'utf8'));

function git(...args) {
  const run = spawnSync('git', ['-C', REPO_ROOT, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')} failed (exit ${run.status}): ${run.stderr}`);
  return run.stdout;
}

describe('the ledger of every seed id ever shipped (D-02)', () => {
  it('lists every id in SEED_RECORDS with its tbl and the SEED_REV it shipped in', () => {
    expect(ledger).toHaveLength(SEED_RECORDS.length);
    const byId = new Map(ledger.map((entry) => [entry.id, entry]));
    for (const record of SEED_RECORDS) {
      expect(byId.get(record.id), `ledger entry for ${record.id}`).toEqual({ id: record.id, tbl: record.tbl, addedIn: record.addedIn });
    }
    expect(Math.max(...ledger.map((entry) => entry.addedIn))).toBeLessThanOrEqual(SEED_REV);
  });

  it('holds no id that the current seed carries under another tbl', () => {
    for (const entry of ledger) {
      const now = SEED_RECORDS.find((record) => record.id === entry.id);
      expect(now, `${entry.id} is missing from the seed`).toBeDefined();
      expect(now.tbl).toBe(entry.tbl);
    }
  });

  it('holds no id twice', () => {
    const ids = ledger.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('holds every entry of every committed version of seed-ledger.json, with the same tbl and addedIn', () => {
    const commits = git('log', '--format=%H', '--', LEDGER_PATH).split('\n').filter(Boolean);
    if (commits.length === 0) {
      console.info('seed-ledger.json has no committed version yet: nothing older to compare, the test passes');
      return;
    }
    const current = new Map(ledger.map((entry) => [entry.id, entry]));
    for (const commit of commits) {
      for (const old of JSON.parse(git('show', `${commit}:${LEDGER_PATH}`))) {
        expect(current.get(old.id), `${old.id} shipped in ${commit.slice(0, 8)} and is gone from the ledger`).toEqual({
          id: old.id,
          tbl: old.tbl,
          addedIn: old.addedIn,
        });
      }
    }
  });
});

describe('the generated seed', () => {
  it('equals buildWorkerSeed() byte for byte', () => {
    const committed = fs.readFileSync(path.join(HERE, 'seed.generated.js'), 'utf8');
    expect(buildWorkerSeed()).toBe(committed);
  });

  it('carries every record body as a string that parses to a record with the same id', () => {
    for (const record of SEED_RECORDS) {
      expect(typeof record.body).toBe('string');
      expect(JSON.parse(record.body).id).toBe(record.id);
    }
  });

  it('is 8 recipes, 19 versions, 12 batches, in that order', () => {
    const order = SEED_RECORDS.map((record) => record.tbl);
    expect(order).toEqual([...order].sort((a, b) => ['recipes', 'versions', 'batches'].indexOf(a) - ['recipes', 'versions', 'batches'].indexOf(b)));
    const count = (tbl) => order.filter((name) => name === tbl).length;
    expect([count('recipes'), count('versions'), count('batches')]).toEqual([8, 19, 12]);
  });

  it('takes every id as a literal from src/data: two generations give the same ids', async () => {
    const first = buildWorkerSeed();
    vi.resetModules();
    const again = await import('../scripts/build-worker-seed.mjs');
    const second = again.buildWorkerSeed();
    expect(second).toBe(first);
    const idsOf = (text) => [...text.matchAll(/^ {4}"id": "([^"]+)"/gm)].map((match) => match[1]);
    expect(idsOf(second)).toEqual(SEED_RECORDS.map((record) => record.id));
  });
});
