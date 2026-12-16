// Phase 17: the one JSON answer every /api route gives, shared by api.js and changes.js so there is one
// definition. Every answer is JSON with Cache-Control no-store and nothing else: no cookie, no CORS header.
export function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}
