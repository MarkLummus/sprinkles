// 16-11 (STORE-04): the open-time check, tested with no network. A client is built over the fake central
// store (tests/fake-central.js), which is itself held to the written contract.
import { describe, expect, it, vi } from 'vitest';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from './client.js';
import { checkOnOpen } from './deviceState.js';

const clientOver = (options = {}) => createClient({ transport: fakeCentral(options), timeoutMs: 50 });

describe('checkOnOpen (STORE-04)', () => {
  it('tooOld is behind', async () => {
    expect(await checkOnOpen({ client: clientOver({ dataVersion: DATA_VERSION + 1 }) })).toBe('behind');
  });

  it('ok is unknown', async () => {
    expect(await checkOnOpen({ client: clientOver() })).toBe('unknown');
  });

  it('offline is unknown', async () => {
    expect(await checkOnOpen({ client: clientOver({ offline: true }) })).toBe('unknown');
  });

  it('signedOut is unknown', async () => {
    expect(await checkOnOpen({ client: clientOver({ redirect: true }) })).toBe('unknown');
  });

  it('updating is unknown', async () => {
    expect(await checkOnOpen({ client: clientOver({ centralDataVersion: DATA_VERSION + 1 }) })).toBe('unknown');
  });

  it('failed is unknown', async () => {
    expect(await checkOnOpen({ client: clientOver({ database: 'throws' }) })).toBe('unknown');
  });

  it('asks the one route, /api/state, once, with a GET', async () => {
    const central = fakeCentral({ dataVersion: DATA_VERSION + 1 });
    const transport = vi.fn(central);
    await checkOnOpen({ client: createClient({ transport }) });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(transport.mock.calls[0][0]).toBe('/api/state');
    expect(transport.mock.calls[0][1].method).toBe('GET');
  });
});
