// Phase 16, SIGN-02: the Worker checks the Access sign-in itself, on every API request.
//
// Reads one header, Cf-Access-Jwt-Assertion, and verifies it with jose: RS256 only, the team's issuer,
// this application's audience, exp and iat required. It reads no other header for identity.
// A refusal is a word, never the token or the email, so the caller can say why in a
// body that reveals nothing (api.js).
import { errors, jwtVerify } from 'jose';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

// keys is jose's key resolver: createRemoteJWKSet in production, createLocalJWKSet in a test.
export async function verifyAccess(request, { keys, issuer, audience }) {
  // jose checks an audience only when one is given, so an empty one must never reach it.
  if (!isText(issuer) || !isText(audience)) return { refused: 'config' };

  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return { refused: 'missing' };

  let payload;
  try {
    ({ payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'],
      issuer,
      audience,
      requiredClaims: ['exp', 'iat'],
    }));
  } catch (error) {
    return { refused: reasonFor(error) };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (email === '') return { refused: 'email' };
  return { email };
}

function reasonFor(error) {
  if (error instanceof errors.JWTExpired) return 'expired';
  if (error instanceof errors.JWTClaimValidationFailed) {
    if (error.claim === 'iss') return 'issuer';
    if (error.claim === 'aud') return 'audience';
    return 'claims';
  }
  // The key set could not be had: a timeout, a failed fetch (not one of jose's errors), or an
  // answer that was not the key set (jose's plain JOSEError). That is a deploy problem, not a bad
  // token, so it must not read as a signature fault.
  if (error instanceof errors.JWKSTimeout) return 'keys';
  if (!(error instanceof errors.JOSEError)) return 'keys';
  if (error.code === 'ERR_JOSE_GENERIC') return 'keys';
  return 'signature';
}
