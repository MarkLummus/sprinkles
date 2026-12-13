// Plan 16-06 tracer: the real Worker answers a request inside workerd, through the plugin.
// ASSETS here is the plugin's own asset binding over wrangler.jsonc's ./dist, which holds no build
// in a test run, so a path the asset service lacks answers 404 and the Worker passes that through.
import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('the Worker in workerd', () => {
  it('answers GET / from the asset binding, which holds no build here', async () => {
    const response = await exports.default.fetch('https://x.test/');
    expect(response.status).toBe(404);
  });

  it('does not answer the app page for GET /api/x', async () => {
    const response = await exports.default.fetch('https://x.test/api/x', { headers: { accept: 'text/html' } });
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type') ?? '').not.toContain('text/html');
  });
});
