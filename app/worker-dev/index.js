// Phase 16: a local stand-in for the Access login, for this phase's walks. It is never staged and never
// deployed (app/scripts/deploy-checks.mjs stages app/worker only), and it answers only local and
// private-network hosts, so a copy that somehow reached a public host refuses everything.
//
// For /api/ requests it mints a test sign-in (RS256, a key pair made here, once per isolate) for the
// identity named by X-Dev-Identity and hands the request to the production handleApi with its own key
// set, issuer and audience. Every other request goes to the production default export. So a walk runs
// the real Worker, the real API and a local D1, with only the identity provider replaced.
//
//   DEV_SIGNED_OUT      set: answer as a lapsed Access session does, a 302 toward the login for every
//                       request, and a small page at the login path. /cdn-cgi is outside the app's
//                       routes (sw/routes.js), so the service worker lets that navigation reach here.
//   DEV_DATA_VERSION    set: the data version this Worker holds, instead of the production one (the
//                       walk's startServer also moves the local central_meta row to the same value).
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { handleApi } from '../worker/api.js';
import { DATA_VERSION } from '../worker/dataVersion.js';
import worker from '../worker/index.js';

const IDENTITIES = ['dev@sprinkles.test', 'other@sprinkles.test'];
const ISSUER = 'https://dev.sprinkles.test';
const AUDIENCE = 'sprinkles-dev';
const KEY_ID = 'dev-key';
const LOGIN_PATH = '/cdn-cgi/access/login';

// A hostname that is localhost, 127.0.0.1 or a private IPv4 address (10/8, 172.16/12, 192.168/16).
function isLocalHost(hostname) {
  if (hostname === 'localhost') return true;
  const octets = hostname.split('.');
  if (octets.length !== 4 || !octets.every((o) => /^(0|[1-9][0-9]{0,2})$/.test(o) && Number(o) <= 255)) return false;
  const [a, b] = octets.map(Number);
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

const hostOf = (value) => value.replace(/:[0-9]+$/, '').toLowerCase();

// Both the request's address and its Host header must be local: a foreign Host is refused whichever of
// the two a runtime reports.
function isLocalRequest(request) {
  const host = request.headers.get('host');
  return isLocalHost(new URL(request.url).hostname) && (host === null || isLocalHost(hostOf(host)));
}

let signing;
function signingKeys() {
  signing ??= generateKeyPair('RS256', { extractable: true }).then(async ({ publicKey, privateKey }) => {
    const jwk = { ...(await exportJWK(publicKey)), kid: KEY_ID, alg: 'RS256', use: 'sig' };
    return { privateKey, keys: createLocalJWKSet({ keys: [jwk] }) };
  });
  return signing;
}

async function mint(privateKey, email) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
    .setIssuedAt()
    .setExpirationTime('1h')
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .sign(privateKey);
}

const isApiPath = (pathname) => pathname === '/api' || pathname.startsWith('/api/');

function dataVersionOf(env) {
  const asked = typeof env.DEV_DATA_VERSION === 'string' ? env.DEV_DATA_VERSION.trim() : '';
  return /^[1-9][0-9]*$/.test(asked) ? Number(asked) : DATA_VERSION;
}

const refusal = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const LOGIN_PAGE =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Dev sign-in</title></head>' +
  '<body><h1>Dev sign-in</h1><p>This stands in for the Access login on a local copy.</p></body></html>';

export default {
  async fetch(request, env) {
    if (!isLocalRequest(request)) return refusal(403, { error: 'host' });
    const { pathname } = new URL(request.url);

    if (env.DEV_SIGNED_OUT) {
      if (pathname === LOGIN_PATH) {
        return new Response(LOGIN_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }
      return new Response(null, { status: 302, headers: { Location: LOGIN_PATH, 'Cache-Control': 'no-store' } });
    }

    if (!isApiPath(pathname)) return worker.fetch(request, env);

    const identity = request.headers.get('x-dev-identity') ?? IDENTITIES[0];
    if (!IDENTITIES.includes(identity)) return refusal(400, { error: 'identity' });

    const { privateKey, keys } = await signingKeys();
    const signedIn = new Request(request);
    signedIn.headers.set('Cf-Access-Jwt-Assertion', await mint(privateKey, identity));
    return handleApi(signedIn, env, { keys, issuer: ISSUER, audience: AUDIENCE, dataVersion: dataVersionOf(env) });
  },
};
