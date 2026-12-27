#!/usr/bin/env node
// UserPromptSubmit hook: measures what Mark was sent since his last message, and tells Claude when it was too much.
// The limits are in .claude/output-styles/sarge.md. It only warns: it never blocks, cuts or holds a reply.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const MOST_WORDS = 100;
const MOST_REPLIES = 3;

const textOf = ({ content }) => (typeof content === 'string' ? content : (content ?? []).filter((one) => one.type === 'text').map((one) => one.text).join('\n'));
const words = (text) => text.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one)).length;

export function warning(entries) {
  const his = entries.flatMap((one, at) => (one.type === 'user' && one.origin?.kind === 'human' ? [at] : []));
  // The present message may or may not be written down yet. If it is, nothing has answered it.
  const present = !entries.slice(his.at(-1)).some((one) => one.type === 'assistant');
  const from = his.at(present ? -2 : -1);
  if (from === undefined) return '';

  const replies = new Map();
  entries.slice(from, present ? his.at(-1) : undefined).forEach((one, at) => {
    if (one.type !== 'assistant' || one.isSidechain || one.message.stop_reason !== 'end_turn') return;
    const id = one.message.id ?? at;
    replies.set(id, (replies.get(id) ?? 0) + words(textOf(one.message)));
  });
  const counts = [...replies.values()].filter((count) => count > 0);
  const long = counts.filter((count) => count > MOST_WORDS);
  if (long.length === 0 && counts.length <= MOST_REPLIES) return '';

  const total = counts.reduce((sum, count) => sum + count, 0);
  const lengths = long.length > 0 ? ` ${long.length} of ${counts.length} ran over ${MOST_WORDS} words (longest ${Math.max(...long)}).` : '';
  return `Reply length: since his message before this one Mark was sent ${counts.length} ${counts.length === 1 ? 'reply' : 'replies'} (${total} words).${lengths} Keep to "Reports to Mark" in .claude/output-styles/sarge.md, unless he asked for the detail. Don't mention this note to him.\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { transcript_path: file } = JSON.parse(fs.readFileSync(0, 'utf8'));
    const entries = fs.readFileSync(file, 'utf8').split('\n').flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
    process.stdout.write(warning(entries));
  } catch {
    // A measurement never stands in the way of his message.
  }
}
