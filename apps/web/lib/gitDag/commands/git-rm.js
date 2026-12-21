import { scenario, step, commit, tracked, staged, untracked, head } from '../helpers.js';

const BLUE = '#60a5fa';
const RED = '#f87171';
const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0)];
const wOld = (o = {}) => tracked('w-old', [], 2, -1.4, { label: 'old.txt\nworking tree', ...o });
const wSec = (o = {}) => tracked('w-sec', [], 2, 1.4, { label: 'secret.env\nworking tree', ...o });
const iOld = () => staged('i-old', [], 2, -1.4, { label: 'old.txt\nin index', color: BLUE });
const iSec = () => staged('i-sec', [], 2, 1.4, { label: 'secret.env\nin index', color: BLUE });
const dOld = (o = {}) =>
  staged('del-old', ['C2'], 2, -1.4, { label: 'deleted:\nold.txt', color: RED, ...o });
const dSec = (o = {}) =>
  staged('del-sec', ['C2'], 2, 1.4, { label: 'deleted:\nsecret.env', color: RED, ...o });

export default scenario(
  {
    id: 'git-rm',
    command: 'git rm',
    category: 'Staging & snapshots',
    summary: 'Removes files from the working tree and/or the index, and stages the deletion.',
  },
  [
    step(
      'Two tracked files',
      'git ls-files',
      'Both files exist in HEAD, in the index and on disk. old.txt is obsolete; secret.env should never have been committed.',
      [...base, wOld(), wSec(), iOld(), iSec()],
      [head('C2', 'HEAD → main')]
    ),
    step(
      'Delete a file',
      'git rm old.txt',
      'The file is removed from disk and from the index in one step. The deletion is staged — no separate git add needed.',
      [...base, wSec(), iSec(), dOld({ hl: true })],
      [head('C2', 'HEAD → main')]
    ),
    step(
      'Stop tracking only',
      'git rm --cached secret.env',
      'With --cached the file stays on disk (now untracked) but disappears from the index. Add it to .gitignore afterwards.',
      [
        ...base,
        untracked('w-sec', [], 2, 1.4, { label: 'secret.env\nuntracked (kept on disk)' }),
        dOld(),
        dSec({ hl: true }),
      ],
      [head('C2', 'HEAD → main')]
    ),
    step(
      'Commit the removals',
      'git commit -m "Remove old.txt, untrack secret.env"',
      'C3 records both deletions. From now on, neither file is part of the snapshot — though they remain in older commits.',
      [
        ...base,
        untracked('w-sec', [], 2, 1.4, { label: 'secret.env\nuntracked' }),
        commit('C3', ['C2'], 2, 0, { from: 'del-old', hl: true }),
      ],
      [head('C3', 'HEAD → main')]
    ),
  ]
);
