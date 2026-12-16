// Plan 16-08, Task 3: the scans that keep central records owned and never removed (STORE-03, SIGN-03),
// and keep Worker code out of the browser bundle. Each scan reads source with comments stripped and has
// a planted-breach test that proves it bites.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKER_DIR = HERE;
const SRC_DIR = path.resolve(HERE, '../src');

// seed.generated.js is data, not SQL: its record bodies hold recipe prose, in which an ordinary word such
// as drop may appear. Both SQL rules leave it out by name; seed-source.test.js's byte-for-byte
// regeneration is what holds that file to data.
const DATA_FILES = ['seed.generated.js'];

// A copy of hosting-repo.test.js's stripComments, with SQL's -- comments added: block comments and //
// comments that start a line or follow whitespace (so the // of an address inside a string survives).
function stripComments(source, { sql = false } = {}) {
  const blank = (match, lead = '') => lead + match.slice(lead.length).replace(/[^\n]/g, ' ');
  let code = source.replace(/\/\*[\s\S]*?\*\/|(^|[ \t])\/\/.*$/gm, blank);
  if (sql) code = code.replace(/(^|[ \t])--.*$/gm, blank);
  return code;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const isTest = (file) => /\.test\.[cm]?[jt]sx?$/.test(file) || path.basename(file) === 'test-setup.js';

// The files the SQL rules read: every non-test .js file under app/worker (the generated data file
// excluded by name) and every .sql migration.
function sqlFiles() {
  return walk(WORKER_DIR).filter((file) => {
    if (isTest(file) || DATA_FILES.includes(path.basename(file))) return false;
    return file.endsWith('.js') || file.endsWith('.sql');
  });
}

const REMOVALS = [
  [/\bDELETE\b/i, 'DELETE'],
  [/\bDROP\b/i, 'DROP'],
  [/\bTRUNCATE\b/i, 'TRUNCATE'],
  [/\bREPLACE\s+INTO\b/i, 'REPLACE INTO'],
  [/\bINSERT\s+OR\s+REPLACE\b/i, 'INSERT OR REPLACE'],
];

// STORE-03: nothing in the Worker's code or migrations removes or replaces a record.
function removalProblems(file, source) {
  const code = stripComments(source, { sql: file.endsWith('.sql') });
  return REMOVALS.filter(([pattern]) => pattern.test(code)).map(([, word]) => `${file}: ${word}`);
}

// SIGN-03: every SQL string literal that names the records, applied_ops or kept_copies table also names
// maker_id. A .sql file is read one statement at a time; a .js file one string or template literal at a time.
const OWNED = 'records|applied_ops|kept_copies';
function ownerProblems(file, source) {
  const code = stripComments(source, { sql: file.endsWith('.sql') });
  const pieces = file.endsWith('.sql') ? code.split(';') : [...code.matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g)].map((match) => match[0]);
  const names = new RegExp(`\\b(FROM|INTO|UPDATE|JOIN|ON|TABLE)\\s+(${OWNED})\\b`, 'i');
  return pieces.filter((piece) => names.test(piece) && !/\bmaker_id\b/.test(piece)).map((piece) => `${file}: ${piece.trim().slice(0, 60)}`);
}

// A source file under app/src that is not a test and reaches into the Worker or imports jose.
function workerImportProblems(file, source) {
  const code = stripComments(source);
  const found = [];
  for (const match of code.matchAll(/\b(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
    const target = match[1];
    if (target === 'jose' || target.startsWith('jose/') || /(^|\/)worker\//.test(target)) found.push(`${file}: ${target}`);
  }
  return found;
}

describe('no Worker file removes or replaces a record (STORE-03)', () => {
  it('reads the Worker files and the migration', () => {
    const names = sqlFiles().map((file) => path.basename(file));
    expect(names).toEqual(expect.arrayContaining(['api.js', 'seed.js', 'auth.js', '0001_central.sql']));
    expect(names).not.toContain('seed.generated.js');
  });

  it('finds no DELETE, DROP, TRUNCATE, REPLACE INTO or INSERT OR REPLACE', () => {
    const problems = sqlFiles().flatMap((file) => removalProblems(path.relative(WORKER_DIR, file), fs.readFileSync(file, 'utf8')));
    expect(problems).toEqual([]);
  });

  it.each([
    ['DELETE', "db.prepare('DELETE FROM records WHERE maker_id = ?1')"],
    ['DROP', 'DROP TABLE records;'],
    ['TRUNCATE', 'TRUNCATE TABLE records'],
    ['REPLACE INTO', "db.prepare('REPLACE INTO records (maker_id) VALUES (?1)')"],
    ['INSERT OR REPLACE', "db.prepare('INSERT OR REPLACE INTO records (maker_id) VALUES (?1)')"],
  ])('reports a planted %s', (word, source) => {
    expect(removalProblems('planted.js', source)).toContain(`planted.js: ${word}`);
  });

  it('reports a planted removal in a migration, and not one in a comment', () => {
    expect(removalProblems('planted.sql', 'DROP TABLE records;')).toHaveLength(1);
    expect(removalProblems('planted.sql', '-- drop table records\nSELECT 1;')).toEqual([]);
    expect(removalProblems('planted.js', "// DELETE FROM records\n/* DROP */ const a = 'ok';")).toEqual([]);
  });

  it('leaves seed.generated.js out by name', () => {
    expect(sqlFiles().some((file) => path.basename(file) === 'seed.generated.js')).toBe(false);
  });
});

describe('every statement on records names maker_id (SIGN-03)', () => {
  it('finds none without it in the Worker files and the migration', () => {
    const problems = sqlFiles().flatMap((file) => ownerProblems(path.relative(WORKER_DIR, file), fs.readFileSync(file, 'utf8')));
    expect(problems).toEqual([]);
  });

  it('reads at least the statements api.js and seed.js are known to hold', () => {
    const records = sqlFiles()
      .filter((file) => ['api.js', 'seed.js'].includes(path.basename(file)))
      .flatMap((file) => [...stripComments(fs.readFileSync(file, 'utf8')).matchAll(/\b(?:FROM|INTO|UPDATE)\s+records\b/gi)]);
    expect(records.length).toBeGreaterThanOrEqual(3);
  });

  it('reports a planted SQL literal in api.js that names records without maker_id', () => {
    const planted = "const rows = await db.prepare('SELECT id FROM records WHERE seq > ?1').bind(1).all();";
    expect(ownerProblems('api.js', planted)).toHaveLength(1);
    expect(ownerProblems('api.js', "db.prepare(`SELECT id FROM records\n WHERE seq > ?1`)")).toHaveLength(1);
  });

  it('passes a literal that names maker_id, and a literal that only says the word records', () => {
    expect(ownerProblems('api.js', "db.prepare('SELECT id FROM records WHERE maker_id = ?1')")).toEqual([]);
    expect(ownerProblems('api.js', "const note = 'a maker owns the records it holds';")).toEqual([]);
  });

  it('reports a planted statement on kept_copies or applied_ops without maker_id, and passes the same with it', () => {
    expect(ownerProblems('changes.js', "db.prepare('SELECT body FROM kept_copies WHERE kept_id = ?1')")).toHaveLength(1);
    expect(ownerProblems('changes.js', "db.prepare('INSERT INTO applied_ops (op_key) VALUES (?1)')")).toHaveLength(1);
    expect(ownerProblems('changes.js', "db.prepare('SELECT body FROM kept_copies WHERE maker_id = ?1 AND kept_id = ?2')")).toEqual([]);
    expect(ownerProblems('changes.js', "db.prepare('INSERT INTO applied_ops (maker_id, op_key) VALUES (?1, ?2)')")).toEqual([]);
  });

  it('reports a planted statement without maker_id in a migration', () => {
    expect(ownerProblems('planted.sql', 'CREATE INDEX by_seq ON records (seq);')).toHaveLength(1);
    expect(ownerProblems('planted.sql', 'CREATE UNIQUE INDEX by_seq ON records (maker_id, seq);')).toEqual([]);
  });
});

describe('the browser bundle holds no Worker code', () => {
  const sources = walk(SRC_DIR).filter((file) => /\.[cm]?[jt]sx?$/.test(file) && !isTest(file));

  it('finds no import of jose or of a path under worker/ in any non-test file under app/src', () => {
    expect(sources.length).toBeGreaterThan(100);
    const problems = sources.flatMap((file) => workerImportProblems(path.relative(SRC_DIR, file), fs.readFileSync(file, 'utf8')));
    expect(problems).toEqual([]);
  });

  it.each([
    ["import { jwtVerify } from 'jose';", 'jose'],
    ["import { x } from '../../worker/api.js';", '../../worker/api.js'],
    ["const m = await import('../worker/seed.js');", '../worker/seed.js'],
    ["import 'jose/jwt/verify';", 'jose/jwt/verify'],
  ])('reports a planted import: %s', (source, target) => {
    expect(workerImportProblems('planted.js', source)).toEqual([`planted.js: ${target}`]);
  });

  it('does not report a comment that names the Worker, or a path that only ends in worker', () => {
    expect(workerImportProblems('planted.js', "// import { x } from '../worker/api.js'\nimport a from './serviceworker.js';")).toEqual([]);
  });
});
