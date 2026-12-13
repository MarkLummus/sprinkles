-- Phase 16: the central store's first migration. Names are Claude's choice, recorded in 16-RECORD.md.
CREATE TABLE central_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
INSERT INTO central_meta (key, value) VALUES ('data_version', '1');

CREATE TABLE makers (
  maker_id   TEXT PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  seed_rev   INTEGER NOT NULL DEFAULT 0,
  seq        INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE records (
  maker_id   TEXT NOT NULL,
  tbl        TEXT NOT NULL CHECK (tbl IN ('recipes', 'versions', 'batches')),
  id         TEXT NOT NULL,
  rev        INTEGER NOT NULL DEFAULT 1,
  seq        INTEGER NOT NULL,
  body       TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (maker_id, tbl, id)
) WITHOUT ROWID;
CREATE UNIQUE INDEX records_by_seq ON records (maker_id, seq);
