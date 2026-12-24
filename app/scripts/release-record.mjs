// Where a pass of the release check is recorded, asked by the command and by deploy, so both mean the
// same code. The key is the git tree of app/ and a digest of the list, each script and each shared
// file: a commit outside app/ keeps it, a change to the app or to a check voids it. The scripts are
// read from disk, because the clean rule does not look under .planning.
import path from 'node:path';
import { stageDigest } from './deploy-checks.mjs';
import { RELEASE } from './release-checks.mjs';

// { path } of the record, or { reason } there is none; `unreadable` marks a file of the list that
// could not be read. `git` runs git in `root`; `read` gives a file's text. It never throws.
export function releaseRecord({ root, git, read, list = RELEASE }) {
  const common = git('rev-parse', '--git-common-dir');
  const tree = git('rev-parse', 'HEAD:app');
  if (common.status !== 0 || tree.status !== 0) return { reason: 'git could not name its common directory and the app/ tree' };
  const entries = [{ name: 'list', bytes: JSON.stringify(list) }];
  for (const file of new Set([...list.checks.map((check) => check.script), ...list.shared])) {
    try {
      entries.push({ name: file, bytes: read(path.join(root, file)) });
    } catch {
      return { reason: `${file} cannot be read`, unreadable: true };
    }
  }
  const name = `${tree.stdout.trim()}-${stageDigest(entries)}.json`;
  return { path: path.join(path.resolve(root, common.stdout.trim()), 'release-check', name) };
}
