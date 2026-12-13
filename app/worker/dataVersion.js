// The Worker's copy of the data version (D-03, STORE-04). It rises only when a record's shape
// changes; it is not DB_VERSION and not the export file's version. src/domain/dataVersion.js holds
// the same number for the device; src/domain/dataVersion.test.js fails if the two differ.
export const DATA_VERSION = 1;
