#!/usr/bin/env node
// PreToolUse hook: refuses a badly formed write to Mark's List and says what is wrong. It checks form only; the rules
// it can't judge are in .claude/skills/marks-list/references/rows.md. Exit 0 lets the write go, 2 refuses it.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const LIST = /BUn1EoVgfbMQ5dApdtBsBC|54dc3401-e075-48ab-aa21-cb0ac73469d7/;
const CANVAS = /JHwDoAYHDf9yQ1CcUZyATq/;
const KINDS = ['decide', 'look', 'check', 'todo', 'bug', 'note'];
const STATUSES = ['open', 'scheduled', 'parked', 'done'];
const SEVERITIES = ['blocker', 'major', 'minor', 'cosmetic'];
const BUG_OPTIONS = ['fix', 'defer', 'not-a-bug'];
const TIMES = ['createdAt', 'updatedAt', 'handledAt', 'repliedAt', 'resolvedAt'];
const TEXT_FIELDS = ['title', 'detail', 'cause', 'reply', 'source'];
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const MINUTE = 60 * 1000;
const MAX_STEPS = 12;

const text = (value) => typeof value === 'string' && value.trim() !== '';
const cleared = (value) => value === undefined || value === null || value?.__delete__ === true;

// What holds for any field that is written, on a new row or an old one.
function fieldProblems(row, now) {
  const out = [];
  if ('kind' in row && !KINDS.includes(row.kind)) out.push(`kind must be one of ${KINDS.join(', ')}`);
  if ('status' in row && !STATUSES.includes(row.status)) out.push(`status must be one of ${STATUSES.join(', ')}`);
  if ('owner' in row && !['mark', 'claude'].includes(row.owner)) out.push('owner must be "mark" or "claude"');
  if ('needs' in row && !cleared(row.needs) && !['answer', 'hands'].includes(row.needs)) out.push('needs must be "answer" or "hands"');
  if ('severity' in row && !cleared(row.severity) && !SEVERITIES.includes(row.severity)) out.push(`severity must be one of ${SEVERITIES.join(', ')}`);
  for (const name of TIMES) {
    if (cleared(row[name])) continue;
    if (!ISO.test(row[name])) out.push(`${name} must come from date -u +%Y-%m-%dT%H:%M:%S.000Z`);
    else if (Date.parse(row[name]) > now + 2 * MINUTE) out.push(`${name} is in the future: read the clock, don't type a time`);
  }
  if ('options' in row && !cleared(row.options)) {
    const options = Array.isArray(row.options) ? row.options : [];
    const ids = options.map((one) => one?.id);
    if (options.length === 0 || !options.every((one) => text(one?.id) && text(one?.label))) out.push('every option needs an id and a label');
    if (new Set(ids).size !== ids.length) out.push('option ids must be unique');
    if (options.filter((one) => one?.recommended === true).length > 1) out.push('only one option may be recommended');
  }
  if ('links' in row && !cleared(row.links)) {
    const links = Array.isArray(row.links) ? row.links : [null];
    if (!links.every((one) => text(one?.label) && text(one?.url))) out.push('links must be a list of {label, url}');
    else if (links.some((one) => CANVAS.test(one.url) && !/#(artboard|page)-./.test(one.url))) out.push('a canvas link needs its #artboard- or #page- address (canvaslink.mjs prints it)');
  }
  if (row.status === 'done') {
    if (cleared(row.resolvedAt)) out.push('a row that is closed needs resolvedAt');
    if (!text(row.reply)) out.push('a row that is closed needs a one-line reply');
  }
  return out;
}

function stepProblems(detail) {
  const steps = String(detail ?? '').split('\n').map((line) => /^\s*(\d+)\. \S/.exec(line)?.[1]).filter(Boolean).map(Number);
  if (steps.length === 0) return ['a check needs its steps in detail, one per line, numbered "1. ", "2. "'];
  const out = [];
  if (steps.some((n, at) => n !== at + 1)) out.push('the steps of a check must be numbered 1, 2, 3 without a gap');
  if (steps.length > MAX_STEPS) out.push(`a check has about ten steps at most, this has ${steps.length}: split it into rows`);
  if (/\(1\)[^\n]*\(2\)/.test(detail)) out.push('steps are never written inline as (1) (2)');
  return out;
}

// A row that Claude adds.
function newRowProblems(id, row, now) {
  const out = [];
  const lane = (owner, needs) => {
    if (row.owner !== owner || row.needs !== needs) out.push(`a ${row.kind} row has owner "${owner}" and needs "${needs}"`);
  };
  for (const name of ['kind', 'title', 'status', 'owner']) if (!text(row[name])) out.push(`${name} is missing`);
  if (!text(row.where?.label)) out.push('where needs a label');
  if (row.addedBy !== 'claude') out.push('addedBy must be "claude"');
  if (text(row.status) && row.status !== 'open') out.push('a new row has status "open"');
  for (const name of ['createdAt', 'updatedAt']) {
    if (cleared(row[name])) out.push(`${name} is missing`);
    else if (Date.parse(row[name]) < now - 15 * MINUTE) out.push(`${name} is not the time now: read the clock just before the write`);
  }
  const prefixes = row.kind === 'todo' ? ['todo-', 'run-'] : [`${row.kind}-`];
  if (!/^[a-z0-9]+([-.][a-z0-9]+)+$/.test(id) || !prefixes.some((one) => id.startsWith(one))) out.push(`the id must be a short slug that starts with ${prefixes.join(' or ')}`);
  if (row.owner === 'mark' && cleared(row.needs)) out.push('a row that waits on Mark needs "answer" or "hands" in needs');
  if (row.owner === 'claude' && !cleared(row.needs)) out.push('a row owned by claude has no needs');

  const options = Array.isArray(row.options) ? row.options : [];
  const recommended = options.filter((one) => one?.recommended === true);
  if (row.kind === 'decide') {
    lane('mark', 'answer');
    if (options.length < 2 || recommended.length !== 1) out.push('a decide row needs at least two options, one of them recommended');
  }
  if (row.kind === 'look') {
    if (row.owner !== 'mark') out.push('a look row has owner "mark"');
    if (options.length > 0) out.push('a look row has no options: put the question in a decide row');
  }
  if (row.kind === 'check') {
    lane('mark', 'hands');
    if (/^check:/i.test(row.title ?? '')) out.push('the title of a check says what Mark will see, with no "Check:" in front');
    out.push(...stepProblems(row.detail));
  }
  if (row.kind === 'bug') {
    lane('mark', 'answer');
    if (cleared(row.severity)) out.push(`severity is missing (${SEVERITIES.join(', ')})`);
    if (!text(row.detail)) out.push('a bug needs detail: what was seen and how to repeat it');
    if (options.map((one) => one?.id).sort().join() !== [...BUG_OPTIONS].sort().join()) out.push(`the options of a bug are ${BUG_OPTIONS.join(', ')}`);
  }
  const runs = /^run:/i.test(row.title ?? '');
  if (row.kind === 'todo' && (runs || id.startsWith('run-'))) {
    lane('mark', 'hands');
    if (!runs) out.push('a run- row is titled "Run: ..."');
    if (/\/gsd-(fast|quick)/.test(`${row.title} ${row.detail ?? ''}`)) out.push('Claude runs /gsd-fast, /gsd-quick and /gsd-quick-batch itself: no Run row');
  }
  return out;
}

function writeProblems({ op, path, ifVersion, data }, now) {
  const [collection, id, ...rest] = String(path ?? '').split('/');
  if (collection !== 'items') return [];
  if (!id || rest.length > 0) return [`${path}: the path must be items/<id>`];
  let out;
  if (op === 'delete') out = ['rows are closed, never deleted'];
  else if (!['set', 'merge', 'update'].includes(op)) out = [`unknown op ${op}`];
  else if (data === null || typeof data !== 'object' || Array.isArray(data)) out = ['data must be an object'];
  else {
    out = fieldProblems(data, now);
    if (ifVersion !== undefined) {
      if (op === 'set') out.push('change a row with update, so that no field is lost');
    } else if (op === 'update') out.push('a write to an existing row needs ifVersion from a read');
    else out.push(...newRowProblems(id, data, now));
  }
  return out.map((one) => `${id}: ${one}`);
}

// The problems of one tool call; none for a call that does not write to Mark's List.
export function problems(tool, input, { now = Date.now(), read = (file) => fs.readFileSync(file, 'utf8') } = {}) {
  if (!LIST.test(String(input?.slug ?? ''))) return [];
  if (/__db_str_replace$/.test(tool)) {
    if (!String(input.path ?? '').startsWith('items/')) return [];
    const out = [];
    if (input.ifVersion === undefined) out.push(`${input.path}: a write to an existing row needs ifVersion from a read`);
    if (!TEXT_FIELDS.includes(input.field)) out.push(`${input.path}: only ${TEXT_FIELDS.join(', ')} may be edited as text`);
    return out;
  }
  if (/__db_write_files$/.test(tool)) {
    if (!Array.isArray(input.files)) return ['files must be a list'];
    return input.files.flatMap((file) => {
      let data;
      try {
        data = JSON.parse(read(file.file_path));
      } catch {
        return [`${file.path}: ${file.file_path} could not be read as JSON`];
      }
      return writeProblems({ ...file, data }, now);
    });
  }
  if (/__db_write$/.test(tool)) {
    if (!Array.isArray(input.ops)) return ['ops must be a list'];
    return input.ops.flatMap((op) => writeProblems(op ?? {}, now));
  }
  return [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const call = JSON.parse(fs.readFileSync(0, 'utf8'));
  const found = problems(call.tool_name ?? '', call.tool_input ?? {});
  if (found.length > 0) {
    process.stderr.write(`Mark's List: the write was refused.\n- ${found.join('\n- ')}\nThe rules: .claude/skills/marks-list/references/rows.md\n`);
    process.exit(2);
  }
}
