#!/usr/bin/env node
// PreToolUse hook: refuses a badly formed write to Mark's List and says what is wrong. It checks form only; the rules
// it can't judge are in .claude/skills/marks-list/references/rows.md. Exit 0 lets the write go, 2 refuses it.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const LIST = /BUn1EoVgfbMQ5dApdtBsBC|54dc3401-e075-48ab-aa21-cb0ac73469d7/;
const CANVAS = /JHwDoAYHDf9yQ1CcUZyATq/;
const KINDS = ['decide', 'look', 'check', 'todo', 'bug', 'note'];
const STATUSES = ['open', 'parked', 'done'];
const SEVERITIES = ['blocker', 'major', 'minor', 'cosmetic'];
const BUG_OPTIONS = ['fix', 'defer', 'not-a-bug'];
const TIMES = ['createdAt', 'updatedAt', 'handledAt', 'repliedAt', 'resolvedAt'];
const TEXT_FIELDS = ['title', 'detail', 'cause', 'reply', 'source'];
const WORK = ['queued', 'working', 'built', 'live'];
const GATES = ['before', 'after'];
const RESULTS = ['passed', 'failed', 'cant'];
const ROW_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const MINUTE = 60 * 1000;
const MAX_STEPS = 12;

const text = (value) => typeof value === 'string' && value.trim() !== '';
const cleared = (value) => value === undefined || value === null || value?.__delete__ === true;
const isVersion = (value) => Number.isInteger(value) && value > 0;
// Date.parse turns the 30th of February into the 2nd of March.
const onCalendar = (time) => !Number.isNaN(Date.parse(time)) && new Date(time).toISOString().slice(0, 19) === time.slice(0, 19);
// The kind a write is about: what it says, or what the id starts with. An id the page made says nothing.
const kindOf = (id, row) => row.kind ?? KINDS.find((one) => id.startsWith(`${one}-`));

// What holds for any field that is there, in a write or in a whole row.
function fieldProblems(id, row, now) {
  const out = [];
  if ('kind' in row && !KINDS.includes(row.kind)) out.push(`kind must be one of ${KINDS.join(', ')}`);
  if ('status' in row && !STATUSES.includes(row.status)) out.push(`status must be one of ${STATUSES.join(', ')}`);
  if ('owner' in row && !['mark', 'claude'].includes(row.owner)) out.push('owner must be "mark" or "claude"');
  if ('needs' in row && !cleared(row.needs) && !['answer', 'hands'].includes(row.needs)) out.push('needs must be "answer" or "hands"');
  if ('severity' in row && !cleared(row.severity) && !SEVERITIES.includes(row.severity)) out.push(`severity must be one of ${SEVERITIES.join(', ')}`);
  for (const name of TIMES) {
    if (cleared(row[name])) continue;
    if (!ISO.test(row[name])) out.push(`${name} must come from date -u +%Y-%m-%dT%H:%M:%S.000Z`);
    else if (!onCalendar(row[name])) out.push(`${name}: there is no such date or time as ${row[name]}`);
    else if (Date.parse(row[name]) > now + 2 * MINUTE) out.push(`${name} is in the future: read the clock, don't type a time`);
  }
  if ('title' in row && !text(row.title)) out.push("title can't be empty");
  if ('where' in row && !text(row.where?.label)) out.push('where needs a label');
  for (const [name, values] of [['work', WORK], ['gate', GATES], ['result', RESULTS]]) {
    if (!cleared(row[name]) && !values.includes(row[name])) out.push(`${name} must be one of ${values.join(', ')}`);
  }
  if (!cleared(row.work) && row.owner === 'mark') out.push('work is for a row Claude acts on, with owner "claude"');
  if (!cleared(row.result) && ![undefined, 'check'].includes(kindOf(id, row))) out.push('only a check has a result');
  if (!cleared(row.blockedBy)) {
    const ids = Array.isArray(row.blockedBy) ? row.blockedBy : [];
    if (ids.length === 0 || !ids.every((one) => typeof one === 'string' && ROW_ID.test(one))) out.push('blockedBy must be a list of row ids');
    if (ids.includes(id)) out.push("a row can't be blocked by itself");
    if (new Set(ids).size !== ids.length) out.push('blockedBy names a row twice');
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
    if (['queued', 'working'].includes(row.work)) out.push('work on a row that is closed is built or live');
    if (row.result === 'cant') out.push("a check that can't be done stays open");
  }
  return out;
}

// A change to a row that exists. The hook sees only the fields that are written, never the row before.
function changeProblems(id, row) {
  const out = [];
  if (row.status === 'done') {
    if (cleared(row.resolvedAt)) out.push('a row that is closed needs resolvedAt');
    if (!text(row.reply)) out.push('a row that is closed needs a one-line reply');
  }
  if ('updatedAt' in row) out.push('only the page writes updatedAt after a row is made: leave it out');
  if (row.owner === 'claude' && !('needs' in row && cleared(row.needs))) out.push('a row owned by claude has no needs: take it off with {"__delete__": true} in the same write');
  if (row.owner === 'mark' && cleared(row.needs)) out.push('a row that waits on Mark needs "answer" or "hands" in needs');
  if (kindOf(id, row) === 'bug' && row.answer === 'fix' && row.owner !== 'claude' && row.status !== 'parked') out.push('a bug answered Fix goes to Claude: owner "claude", no needs, work "queued"');
  if (kindOf(id, row) === 'check' && 'detail' in row) out.push(...stepProblems(row.detail));
  return out;
}

function stepProblems(detail) {
  const steps = (text(detail) ? detail : '').split('\n').map((line) => /^\s*(\d+)\. \S/.exec(line)?.[1]).filter(Boolean).map(Number);
  if (steps.length === 0) return ['a check needs its steps in detail, one per line, numbered "1. ", "2. "'];
  const out = [];
  if (steps.some((n, at) => n !== at + 1)) out.push('the steps of a check must be numbered 1, 2, 3 without a gap');
  if (steps.length > MAX_STEPS) out.push(`a check has about ten steps at most, this has ${steps.length}: split it into rows`);
  if (/\(1\)[^\n]*\(2\)/.test(detail)) out.push('steps are never written inline as (1) (2)');
  return out;
}

// What a whole row that Claude wrote must have, new or old.
function shapeProblems(row) {
  const out = [];
  for (const name of ['kind', 'title', 'status', 'owner']) if (!text(row[name])) out.push(`${name} is missing`);
  if (!text(row.where?.label)) out.push('where needs a label');
  if (row.owner === 'mark' && cleared(row.needs)) out.push('a row that waits on Mark needs "answer" or "hands" in needs');
  if (row.owner === 'claude' && !cleared(row.needs)) out.push('a row owned by claude has no needs');
  const options = Array.isArray(row.options) ? row.options : [];
  if (row.kind === 'decide' && options.length < 2) out.push('a decide row needs at least two options, one of them recommended');
  if (row.kind === 'look' && options.length > 0) out.push('a look row has no options: put the question in a decide row');
  if (row.kind === 'check') out.push(...stepProblems(row.detail));
  if (row.kind === 'bug') {
    if (cleared(row.severity)) out.push(`severity is missing (${SEVERITIES.join(', ')})`);
    if (!text(row.detail)) out.push('a bug needs detail: what was seen and how to repeat it');
    if (options.map((one) => one?.id).sort().join() !== [...BUG_OPTIONS].sort().join()) out.push(`the options of a bug are ${BUG_OPTIONS.join(', ')}`);
  }
  return out;
}

// A row that Claude adds.
function newRowProblems(id, row, now) {
  const out = shapeProblems(row);
  const lane = (owner, needs) => {
    if (row.owner !== owner || row.needs !== needs) out.push(`a ${row.kind} row has owner "${owner}" and needs "${needs}"`);
  };
  if (row.addedBy !== 'claude') out.push('addedBy must be "claude"');
  if (text(row.status) && row.status !== 'open') out.push('a new row has status "open"');
  if (['built', 'live'].includes(row.work)) out.push('the work of a new row is queued or working');
  for (const name of ['createdAt', 'updatedAt']) {
    if (cleared(row[name])) out.push(`${name} is missing`);
    else if (Date.parse(row[name]) < now - 15 * MINUTE) out.push(`${name} is not the time now: read the clock just before the write`);
  }
  const prefixes = row.kind === 'todo' ? ['todo-', 'run-'] : [`${row.kind}-`];
  if (!/^[a-z0-9]+([-.][a-z0-9]+)+$/.test(id) || !prefixes.some((one) => id.startsWith(one))) out.push(`the id must be a short slug that starts with ${prefixes.join(' or ')}`);

  if (row.kind === 'decide') {
    lane('mark', 'answer');
    if (Array.isArray(row.options) && row.options.length > 1 && !row.options.some((one) => one?.recommended === true)) out.push('a decide row needs at least two options, one of them recommended');
  }
  if (row.kind === 'look' && row.owner !== 'mark') out.push('a look row has owner "mark"');
  if (row.kind === 'check') {
    lane('mark', 'hands');
    if (/^check:/i.test(row.title ?? '')) out.push('the title of a check says what Mark will see, with no "Check:" in front');
  }
  if (row.kind === 'bug') lane('mark', 'answer');
  const runs = /^run:/i.test(row.title ?? '');
  if (row.kind === 'todo' && (runs || id.startsWith('run-'))) {
    lane('mark', 'hands');
    if (!runs) out.push('a run- row is titled "Run: ..."');
    if (/\/gsd-(fast|quick)/.test(`${row.title} ${row.detail ?? ''}`)) out.push('Claude runs /gsd-fast, /gsd-quick and /gsd-quick-batch itself: no Run row');
  }
  return out;
}

// The form of a whole row read back from the List, for the health script. Mark's own rows need no shape.
export function rowProblems(id, row, now = Date.now()) {
  return [...new Set([...fieldProblems(id, row, now), ...(row.addedBy === 'mark' ? [] : shapeProblems(row))])];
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
    out = fieldProblems(id, data, now);
    if (ifVersion !== undefined) {
      if (!isVersion(ifVersion)) out.push(`ifVersion must be the row's version from a read, not ${ifVersion}`);
      out.push(...changeProblems(id, data));
      if (op === 'set') out.push('change a row with update, so that no field is lost');
    } else if (op === 'update') out.push('a write to an existing row needs ifVersion from a read');
    else out.push(...newRowProblems(id, data, now));
  }
  return [...new Set(out)].map((one) => `${id}: ${one}`);
}

// The problems of one tool call; none for a call that does not write to Mark's List.
export function problems(tool, input, { now = Date.now(), read = (file) => fs.readFileSync(file, 'utf8') } = {}) {
  if (!LIST.test(String(input?.slug ?? ''))) return [];
  if (/__db_str_replace$/.test(tool)) {
    if (!String(input.path ?? '').startsWith('items/')) return [];
    const out = [];
    if (!isVersion(input.ifVersion)) out.push(`${input.path}: a write to an existing row needs ifVersion from a read`);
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
