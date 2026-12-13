// Plan 16-07, SIGN-02: every way an Access sign-in can be wrong is refused, with the one reason word
// the 403 body carries. Node project: jose runs here unchanged, with a locally generated key pair.
import { createLocalJWKSet, errors, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it, vi } from 'vitest';
import { verifyAccess } from './auth.js';

const ISSUER = 'https://team.example.test';
const AUDIENCE = 'a'.repeat(64);
const KID = 'test-key';

const { publicKey, privateKey } = await generateKeyPair('RS256');
const other = await generateKeyPair('RS256');
const KEYS = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: KID, alg: 'RS256', use: 'sig' }] });
const CONFIG = { keys: KEYS, issuer: ISSUER, audience: AUDIENCE };

const now = () => Math.floor(Date.now() / 1000);

// A signed token. `claims` is the payload; each option can drop or change one part.
async function token({ claims = { email: 'maker@sprinkles.test' }, issuer = ISSUER, audience = AUDIENCE, exp = now() + 300, iat = true, key = privateKey } = {}) {
  const jwt = new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: KID });
  if (issuer !== null) jwt.setIssuer(issuer);
  if (audience !== null) jwt.setAudience(audience);
  if (iat) jwt.setIssuedAt();
  if (exp !== null) jwt.setExpirationTime(exp);
  return jwt.sign(key);
}

const asHeader = (value) => new Request('https://x.test/api/state', value === null ? {} : { headers: { 'cf-access-jwt-assertion': value } });
const verify = async (value, config = CONFIG) => verifyAccess(asHeader(await value), config);

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('a valid sign-in', () => {
  it('returns the email, lowercased', async () => {
    expect(await verify(token({ claims: { email: 'Maker@Sprinkles.Test' } }))).toEqual({ email: 'maker@sprinkles.test' });
  });

  it('trims the email', async () => {
    expect(await verify(token({ claims: { email: '  maker@sprinkles.test ' } }))).toEqual({ email: 'maker@sprinkles.test' });
  });

  it('passes a token whose exp is a minute ahead', async () => {
    expect(await verify(token({ exp: now() + 60 }))).toEqual({ email: 'maker@sprinkles.test' });
  });
});

describe('no sign-in at all', () => {
  it('refuses a request with no header as missing', async () => {
    expect(await verifyAccess(asHeader(null), CONFIG)).toEqual({ refused: 'missing' });
  });

  it('refuses an empty header as missing', async () => {
    expect(await verifyAccess(asHeader(''), CONFIG)).toEqual({ refused: 'missing' });
  });

  it('never reads the CF_Authorization cookie: a valid token there and no header is missing', async () => {
    const request = new Request('https://x.test/api/state', { headers: { cookie: `CF_Authorization=${await token()}` } });
    expect(await verifyAccess(request, CONFIG)).toEqual({ refused: 'missing' });
  });
});

describe('a token that does not verify', () => {
  it('refuses a token signed by another key as signature', async () => {
    expect(await verify(token({ key: other.privateKey }))).toEqual({ refused: 'signature' });
  });

  it('refuses a token that is not a token as signature', async () => {
    expect(await verify('not.a.token')).toEqual({ refused: 'signature' });
  });

  it('refuses algorithm HS256 as signature', async () => {
    const hs = await new SignJWT({ email: 'maker@sprinkles.test' })
      .setProtectedHeader({ alg: 'HS256', kid: KID })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(now() + 300)
      .sign(new TextEncoder().encode('s'.repeat(32)));
    expect(await verify(hs)).toEqual({ refused: 'signature' });
  });

  it('refuses algorithm none as signature', async () => {
    const unsigned = `${b64({ alg: 'none', kid: KID })}.${b64({ email: 'maker@sprinkles.test', iss: ISSUER, aud: AUDIENCE, iat: now(), exp: now() + 300 })}.`;
    expect(await verify(unsigned)).toEqual({ refused: 'signature' });
  });
});

describe('a token with the wrong claims', () => {
  it('refuses a wrong issuer as issuer', async () => {
    expect(await verify(token({ issuer: 'https://another.example.test' }))).toEqual({ refused: 'issuer' });
  });

  it('refuses a wrong audience as audience', async () => {
    expect(await verify(token({ audience: 'b'.repeat(64) }))).toEqual({ refused: 'audience' });
  });

  it('refuses an exp one second past as expired', async () => {
    expect(await verify(token({ exp: now() - 1 }))).toEqual({ refused: 'expired' });
  });

  it('refuses a token with no exp as claims', async () => {
    expect(await verify(token({ exp: null }))).toEqual({ refused: 'claims' });
  });

  it('refuses a token with no iat as claims', async () => {
    expect(await verify(token({ iat: false }))).toEqual({ refused: 'claims' });
  });
});

describe('a token that is not a maker', () => {
  it('refuses a token with no email claim (a service token) as email', async () => {
    expect(await verify(token({ claims: { common_name: 'a-service' } }))).toEqual({ refused: 'email' });
  });

  it('refuses an empty email as email', async () => {
    expect(await verify(token({ claims: { email: '' } }))).toEqual({ refused: 'email' });
  });

  it('refuses an email that is only spaces as email', async () => {
    expect(await verify(token({ claims: { email: '   ' } }))).toEqual({ refused: 'email' });
  });

  it('refuses an email that is not text as email', async () => {
    expect(await verify(token({ claims: { email: 7 } }))).toEqual({ refused: 'email' });
  });
});

describe('a configuration that jose would not check', () => {
  it.each([
    ['an empty issuer', { issuer: '' }],
    ['an undefined issuer', { issuer: undefined }],
    ['an empty audience', { audience: '' }],
    ['an undefined audience', { audience: undefined }],
  ])('refuses %s as config and never calls the key set', async (_name, change) => {
    const keys = vi.fn(KEYS);
    const result = await verifyAccess(asHeader(await token()), { ...CONFIG, keys, ...change });
    expect(result).toEqual({ refused: 'config' });
    expect(keys).not.toHaveBeenCalled();
  });
});

describe('a key set that cannot be had', () => {
  it('reads keys, not signature, when the fetch throws a TypeError', async () => {
    const keys = async () => {
      throw new TypeError('fetch failed');
    };
    expect(await verifyAccess(asHeader(await token()), { ...CONFIG, keys })).toEqual({ refused: 'keys' });
  });

  it('reads keys when jose reports a JWKSTimeout', async () => {
    const keys = async () => {
      throw new errors.JWKSTimeout();
    };
    expect(await verifyAccess(asHeader(await token()), { ...CONFIG, keys })).toEqual({ refused: 'keys' });
  });

  it('reads keys when the key set answer is not 200 (jose throws a plain JOSEError)', async () => {
    const keys = async () => {
      throw new errors.JOSEError('Expected 200 OK from the JSON Web Key Set HTTP response');
    };
    expect(await verifyAccess(asHeader(await token()), { ...CONFIG, keys })).toEqual({ refused: 'keys' });
  });

  it('reads signature, not keys, when the key set has no key for the token', async () => {
    const keys = createLocalJWKSet({ keys: [] });
    expect(await verifyAccess(asHeader(await token()), { ...CONFIG, keys })).toEqual({ refused: 'signature' });
  });
});

describe('what a refusal carries', () => {
  it('is only the reason word: never the token or the email', async () => {
    const jwt = await token({ audience: 'b'.repeat(64) });
    const result = await verifyAccess(asHeader(jwt), CONFIG);
    expect(Object.keys(result)).toEqual(['refused']);
    expect(JSON.stringify(result)).not.toContain(jwt);
    expect(JSON.stringify(result)).not.toContain('maker@sprinkles.test');
  });
});
