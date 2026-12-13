// How many of the device's records differ from what it last had from the
// central store (D-08). Pure: no framework, no store, no DOM.

function isObject(value) {
  return value !== null && typeof value === 'object';
}

// Deep equality that ignores key order inside objects and keeps array order.
function sameBody(a, b) {
  if (a === b) return true;
  if (!isObject(a) || !isObject(b)) return Object.is(a, b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((item, index) => sameBody(item, b[index]));
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && sameBody(a[key], b[key]));
}

/**
 * countWaiting(records, bases) -> the number of records that wait to be sent.
 * `records` is an array of { tbl, id, body }; `bases` a Map from 'tbl:id' to
 * the body the device last had from the central store. A record with no base,
 * or whose body differs from its base, counts one.
 */
export function countWaiting(records, bases) {
  let waiting = 0;
  for (const { tbl, id, body } of records) {
    const key = `${tbl}:${id}`;
    if (!bases.has(key) || !sameBody(body, bases.get(key))) waiting += 1;
  }
  return waiting;
}
