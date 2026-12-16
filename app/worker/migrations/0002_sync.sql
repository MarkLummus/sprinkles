-- Phase 17: the central store gains what changes travelling between devices needs. Forward only: this
-- migration adds two tables and two indexes and changes nothing that exists. The records table is not
-- altered. An ALTER on records could not name maker_id, which central-scan.test.js requires of every
-- statement on a maker's rows, and a generated column was left out because it is unverified on
-- production D1.
--
-- applied_ops remembers each change a device has sent, by the key the device gave it, so a send that
-- arrives twice gets the first answer back and writes nothing. body holds the body the store held after
-- the change when that differs from the body sent (merged, a clash with the store's other part kept,
-- a late change, a refusal of a stored record) and is null otherwise, so the repeat can answer without
-- reading the record. kept_ids is a JSON array of every kept id the change made.
--
-- kept_copies holds the copies kept beside a stored record when two devices disagreed: why is clash,
-- late-batch or late-child. cleared_at is set when the maker has dealt with the copy. seq comes from the
-- same per-maker counter as records, so records and kept copies share one cursor space.
CREATE TABLE applied_ops (
  maker_id   TEXT NOT NULL,
  op_key     TEXT NOT NULL,
  tbl        TEXT NOT NULL CHECK (tbl IN ('recipes', 'versions', 'batches')),
  id         TEXT NOT NULL,
  outcome    TEXT NOT NULL,
  rev        INTEGER NOT NULL,
  seq        INTEGER NOT NULL,
  body       TEXT,
  kept_ids   TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (maker_id, op_key)
) WITHOUT ROWID;

CREATE TABLE kept_copies (
  maker_id   TEXT NOT NULL,
  kept_id    TEXT NOT NULL,
  tbl        TEXT NOT NULL CHECK (tbl IN ('recipes', 'versions', 'batches')),
  id         TEXT NOT NULL,
  why        TEXT NOT NULL CHECK (why IN ('clash', 'late-batch', 'late-child')),
  body       TEXT NOT NULL,
  seq        INTEGER NOT NULL,
  kept_at    TEXT NOT NULL,
  cleared_at TEXT,
  PRIMARY KEY (maker_id, kept_id)
) WITHOUT ROWID;
CREATE UNIQUE INDEX kept_by_seq ON kept_copies (maker_id, seq);
CREATE INDEX kept_by_record ON kept_copies (maker_id, tbl, id);
