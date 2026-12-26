#!/usr/bin/env node
// Reads a saved copy of Mark's List and says which rows contradict themselves. It changes nothing.
//   node .claude/skills/marks-list/scripts/health.mjs <file> [<file> ...] [--maybe]
// Each file is what db_query with as_file saved: the whole collection, done rows too, since a blocker may be done.
// Silent when there is no error. --maybe adds what may be right and needs a look.
// Exit 0: no errors. 1: errors. 2: the List was not read whole.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rowProblems } from '../../../hooks/check-list-row.mjs';

const HOUR = 60 * 60 * 1000;
const PAGE = 1000;
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const PENDING = /\.planning\/todos\/pending\/[\w.-]+\.md/g;

const plain = (title) => String(title ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const answered = (row) => (row.answer === 'other' ? String(row.note ?? '').trim() !== '' : Boolean(row.answer));

// Every ring once, from its first id on.
function rings(rows) {
  const found = new Map();
  for (const start of rows.keys()) {
    const walk = (id, trail) => {
      if (id === start && trail.length > 0) {
        found.set([...trail].sort().join(), trail);
        return;
      }
      if (trail.includes(id)) return;
      for (const next of blockers(rows.get(id))) walk(next, [...trail, id]);
    };
    if (![...found.values()].some((ring) => ring.includes(start))) walk(start, []);
  }
  return [...found.values()];
}
const blockers = (row) => (Array.isArray(row?.blockedBy) ? row.blockedBy : []);

export function health(docs, { now = Date.now(), exists = (file) => fs.existsSync(path.join(ROOT, file)) } = {}) {
  const errors = [];
  const maybes = [];
  const rows = new Map(docs.map(({ id, data }) => [id, data]));
  const titles = new Map();

  for (const { id, data: row, updatedAt } of docs) {
    const error = (words) => errors.push(`${id}: ${words}`);
    const maybe = (words) => maybes.push(`${id}: ${words}`);

    if (row.status === 'done') {
      // The rest of the history is from before the rules, and nobody acts on it.
      if (['queued', 'working'].includes(row.work)) error(`closed, but its work is ${row.work}, not built or live`);
      continue;
    }

    rowProblems(id, row, now).forEach(error);

    if (row.status === 'open' && row.owner === 'mark' && row.needs === 'answer' && answered(row) && row.touched !== true && row.inProgress !== true) {
      error(`answered "${row.answer}" and processed, but still waits on Mark`);
    }
    if (row.work === 'live') error('live, but the row is open');
    if (row.work === 'built') maybe('built, and the row is open');
    if (row.result === 'passed') error('passed, but the row is open');
    if (row.status === 'parked' && row.work === 'working') error('parked, but its work is working');

    if (row.inProgress === true && !(Date.parse(row.handledAt) > now - 2 * HOUR)) maybe(`claimed since ${row.handledAt ?? 'an unknown time'} with no reply`);
    if (row.work === 'working' && Date.parse(updatedAt) < now - 24 * HOUR) maybe(`working, unchanged since ${updatedAt}`);

    for (const one of blockers(row)) {
      const blocker = rows.get(one);
      if (!blocker) error(`blocked by ${one}, which is not on the List`);
      else if (blocker.status === 'parked') maybe(`blocked by ${one}, which is parked`);
      if (blocker && blocker.status !== 'done' && row.work === 'working') maybe(`working, but blocked by ${one}`);
    }

    for (const file of String(row.where?.label ?? '').match(PENDING) ?? []) {
      if (exists(file)) continue;
      if (exists(file.replace('/pending/', '/completed/'))) maybe(`${file} is in completed, and the row is open`);
      else error(`${file} is not there`);
    }

    const twin = titles.get(plain(row.title));
    if (twin) maybe(`the same title as ${twin}`);
    else titles.set(plain(row.title), id);
  }

  for (const ring of rings(rows)) errors.push(`${ring[0]}: blocked in a ring: ${ring.join(', ')}`);
  return { errors, maybes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const pages = args.filter((one) => one !== '--maybe').map((file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)));
  const docs = pages.flat();
  const stop = (words) => {
    process.stderr.write(`List health: not checked. ${words}\n`);
    process.exit(2);
  };
  if (!docs.some((doc) => doc.data?.status === 'done')) stop('No done rows in what was read: save the whole collection, with no filter.');
  if (pages.at(-1).length === PAGE) stop('The last file is a full page: read on with its cursor and give every file.');
  const { errors, maybes } = health(docs);
  if (errors.length > 0) console.log(`Errors: ${errors.length}\n- ${errors.join('\n- ')}`);
  if (args.includes('--maybe') && maybes.length > 0) console.log(`Maybe: ${maybes.length}\n- ${maybes.join('\n- ')}`);
  process.exitCode = errors.length > 0 ? 1 : 0;
}
