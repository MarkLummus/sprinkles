// Pure. No framework, no DOM, no store import, no import at all. The record
// comparison the store's guarded writes (domain/firstVersion.js) and the sync
// merge rule (domain/merge.js, domain/mergeApply.js) share. It stands alone so
// the central store's Worker can carry a byte-for-byte copy of merge.js beside it.

// A value as a string that is the same for two values equal by every leaf,
// whatever the order their keys were written in. Arrays keep their order (a
// reordering is a change), a leaf carries its type (the string '5' is not the
// number 5), and a key holding undefined is not an absent key.
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  if (typeof value === 'string') return JSON.stringify(value);
  return `${typeof value}:${String(value)}`;
}

/**
 * sameRecord(a, b) -> true when two records are equal by every leaf, whatever
 * their key order; false when one leaf differs. The store's guards use it to
 * tell that a record is still the one a writer read (D-06).
 */
export function sameRecord(a, b) {
  return canonical(a) === canonical(b);
}

const FNV_OFFSET_BASIS = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK_64 = 0xffffffffffffffffn;

/**
 * fingerprint(value) -> a 16-digit lowercase hex string, the 64-bit FNV-1a of
 * the value's canonical text. Two values sameRecord calls equal give the same
 * string; a change to any leaf gives a different one, except with negligible
 * chance. It is not a security hash. The edit route keeps it as the base an
 * edit began from, so a kept edit can tell that the version moved (WR-02).
 */
export function fingerprint(value) {
  const text = canonical(value);
  let hash = FNV_OFFSET_BASIS;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash.toString(16).padStart(16, '0');
}
