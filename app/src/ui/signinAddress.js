// The signin parameter (Phase 16, D-13), moved here in Phase 17 (plan 17-11, K58) so the first copy's Sign in and
// the device state's Sign in again build the same address. Moved unchanged from FirstCopyPanel.jsx; this module
// imports nothing, so a module that only builds an address does not pull the central code into a build made
// without it.
//
// D-13: the address a device comes back to after signing in again carries a signin parameter, so the service
// worker (sw/routes.js, isSignInReturn) leaves that one navigation to the network, where Access answers it.
// The app takes the parameter off as soon as it starts: the provider leaves it out of openedAt, and the panel
// takes it off the router's own location (review round 2 A47, A48); on a device that has its copy, where no
// panel stands, SigninOff does (audit claim 5).
export function dropSignin(search) {
  const kept = search
    .replace(/^\?/, '')
    .split('&')
    .filter((part) => part !== '' && part !== 'signin' && !part.startsWith('signin='));
  return kept.length > 0 ? `?${kept.join('&')}` : '';
}

// Splits an address into its path, search and hash, so a parameter is added or taken off the search alone.
function partsOf(address) {
  const hashAt = address.indexOf('#');
  const hash = hashAt === -1 ? '' : address.slice(hashAt);
  const beforeHash = hashAt === -1 ? address : address.slice(0, hashAt);
  const searchAt = beforeHash.indexOf('?');
  return {
    path: searchAt === -1 ? beforeHash : beforeHash.slice(0, searchAt),
    search: searchAt === -1 ? '' : beforeHash.slice(searchAt),
    hash,
  };
}

export function withoutSignin(address) {
  if (typeof address !== 'string') return address;
  const { path, search, hash } = partsOf(address);
  return path + dropSignin(search) + hash;
}

export function withSignin(address) {
  const { path, search, hash } = partsOf(address);
  const kept = dropSignin(search);
  return `${path}${kept === '' ? '?signin' : `${kept}&signin`}${hash}`;
}
