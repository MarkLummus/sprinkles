// Counts the citations that go stale in the source files' comments: line numbers, and plan, quick, bug and decision
// ids. tests/comment-scan.test.js holds each file to the number stored in tests/comment-counts.json. Run as a script
// (`npm run comment-counts`), this lowers those numbers to what the files hold now. It never raises one or adds a
// file; with no stored numbers it writes today's.
//
// The folders are read from the disk and not from git, so a new file counts before it is committed. A text scan is
// enough here: it finds the comments by their opening marks and does not parse the code.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const FOLDERS = ['src', 'worker', 'worker-dev', 'sw', 'scripts'];
const SOURCE = /\.(?:js|jsx|mjs|css)$/;

const COMMENT = /\/\*[\s\S]*?\*\/|(?:^|[ \t])\/\/.*$/gm;
// A quick id or a plan id, a bug or decide slug, a decision, a line number.
const CITATION =
  /(?<![\d-])(?:\d{6}-[a-z0-9]{3}|\d{2}(?:\.\d+)*-\d{2})(?![\w-])|\b(?:bug|decide)-[a-z0-9]+(?:-[a-z0-9]+)+|\bD-\d+|\bdecisions?\s+\d+|\blines?\s+\d+|[\w-]*\.(?:css|jsx?|mjs|html|md|py|sql):\d+/gi;

// The citations in one file's comments. A line break inside a comment, with the mark that opens the next line, reads
// as a space, so an id broken over two lines is still one.
export function citationsIn(source) {
  const comments = (source.match(COMMENT) ?? []).join('\n').replace(/\n\s*(?:\/\/|\*)?/g, ' ');
  return comments.match(CITATION) ?? [];
}

// The counted files under `appDir`, as paths from it: the source folders and the config files at its root, no test.
export function sourceFiles(appDir) {
  const inFolders = FOLDERS.flatMap((folder) =>
    readdirSync(path.join(appDir, folder), { recursive: true }).map((file) => `${folder}/${file.split(path.sep).join('/')}`),
  );
  return [...readdirSync(appDir), ...inFolders]
    .filter((file) => SOURCE.test(file) && !file.includes('.test.') && !file.includes('node_modules/'))
    .sort();
}

// Each file that has any citation, with its citations.
export function scan(appDir) {
  return Object.fromEntries(
    sourceFiles(appDir)
      .map((file) => [file, citationsIn(readFileSync(path.join(appDir, file), 'utf8'))])
      .filter(([, citations]) => citations.length > 0),
  );
}

// The stored numbers brought down to `counts`. An entry that reached 0, or whose file is gone, goes.
export function lowered(stored, counts) {
  return Object.fromEntries(
    Object.keys(stored)
      .sort()
      .filter((file) => counts[file] > 0)
      .map((file) => [file, Math.min(stored[file], counts[file])]),
  );
}

const total = (numbers) => Object.values(numbers).reduce((sum, number) => sum + number, 0);

function main() {
  const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const store = path.join(appDir, 'tests/comment-counts.json');
  const counts = Object.fromEntries(Object.entries(scan(appDir)).map(([file, citations]) => [file, citations.length]));
  const stored = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : null;
  const next = stored ? lowered(stored, counts) : counts;
  writeFileSync(store, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`citations stored before: ${stored ? total(stored) : 'none'}, after: ${total(next)} in ${Object.keys(next).length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
