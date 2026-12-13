// Plan 16-06 tracer: the real Worker answers a request inside workerd, through the plugin.
// ASSETS here is the plugin's own asset binding over wrangler.jsonc's ./dist. The Worker passes
// GET / through to it: with no build in ./dist the asset service answers 404, and with a build
// (the post-merge gate and the deploy both build first) it answers the app page. Either is the
// asset binding's answer, so the test holds whether or not a build is present.
import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('the Worker in workerd', () => {
  it('answers GET / from the asset binding, with or without a build in ./dist', async () => {
    const response = await exports.default.fetch('https://x.test/');
    expect([200, 404]).toContain(response.status);
    if (response.status === 200) {
      expect(response.headers.get('content-type') ?? '').toContain('text/html');
    }
  });

  it('does not answer the app page for GET /api/x: the API branch refuses it with 403 JSON', async () => {
    const response = await exports.default.fetch('https://x.test/api/x', { headers: { accept: 'text/html' } });
    expect(response.status).toBe(403);
    expect(response.headers.get('content-type') ?? '').not.toContain('text/html');
  });
});
