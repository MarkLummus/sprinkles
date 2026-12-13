// The data version (D-03, STORE-04). It rises only when a record's shape changes, so a device and the
// central store agree on what a stored record looks like. It is not DB_VERSION and not the export
// file's version (STORE_SCHEMA_VERSION). worker/dataVersion.js holds the same number for the Worker;
// dataVersion.test.js fails if the two differ. This module imports nothing.
export const DATA_VERSION = 1;
