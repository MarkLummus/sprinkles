// Phase 16, plan 16-18: the fake central store (tests/fake-central.js) is held to the Worker's seed and to
// the written contract. The seed it serves must be the one the Worker seeds a maker with
// (worker/seed.generated.js: same records, same order, same body strings, seq by position from 1, rev 1),
// so a test that passes against the fake means the same against the Worker.
//
// Of the contract's cases the fake serves the state, both copy pages, the 426 and the 503 from its
// switches; client.test.js holds the fake to every case, and worker/contract.workers.test.js holds the
// Worker to all of them (plan 16-08).
import { describe, expect, it } from 'vitest';
import { DATA_VERSION } from '../src/domain/dataVersion.js';
import { SEED_RECORDS } from '../worker/seed.generated.js';
import { API_CONTRACT } from './api-contract.js';
import { fakeCentral, seedRecords } from './fake-central.js';

const getJson = async (central, path) => {
  const response = await central(path, { method: 'GET', headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
  return { response, body: await response.json() };
};

describe("the fake's seed is the Worker's seed", () => {
  it('has the same records, in the same order, with the same body strings', () => {
    const fake = seedRecords();
    expect(fake.length).toBe(SEED_RECORDS.length);
    expect(fake.map(({ tbl, id, body }) => ({ tbl, id, body }))).toEqual(SEED_RECORDS.map(({ tbl, id, body }) => ({ tbl, id, body })));
  });

  it('serves them in seq order, seq by position from 1, rev 1', async () => {
    const central = fakeCentral();
    const served = [];
    let cursor = 0;
    for (let pages = 0; pages < 10; pages += 1) {
      const { body } = await getJson(central, `/api/copy?after=${cursor}&limit=10`);
      served.push(...body.records);
      cursor = body.cursor;
      if (!body.next) break;
    }
    expect(served.length).toBe(SEED_RECORDS.length);
    served.forEach((record, index) => {
      expect(record).toEqual({ tbl: SEED_RECORDS[index].tbl, id: SEED_RECORDS[index].id, rev: 1, seq: index + 1, body: SEED_RECORDS[index].body });
    });
  });
});

describe('the fake answers the contract cases it serves', () => {
  const headerFor = { current: String(DATA_VERSION), ahead: String(DATA_VERSION + 1) };

  it.each(['state', 'copyFirstPage', 'copyLaterPage', 'tooOld', 'updating'])('%s', async (name) => {
    const { request, given, status, error, headers, bodyKeys, recordKeys, extra } = API_CONTRACT[name];
    const central = fakeCentral({ centralDataVersion: given.centralDataVersion === 'differs' ? DATA_VERSION + 1 : DATA_VERSION });
    const response = await central(request.path, { method: request.method, headers: { 'X-Sprinkles-Data-Version': headerFor[request.dataVersion] } });
    const body = await response.json();

    expect(response.status).toBe(status);
    for (const [header, value] of Object.entries(headers)) expect(response.headers.get(header), header).toBe(value);
    if (error !== null) expect(body.error).toBe(error);
    expect(Object.keys(body).sort()).toEqual(bodyKeys);
    if (recordKeys) for (const record of body.records) expect(Object.keys(record).sort()).toEqual(recordKeys);
    if (extra?.dataVersion === 'central') expect(body.dataVersion).toBe(DATA_VERSION);
  });
});
