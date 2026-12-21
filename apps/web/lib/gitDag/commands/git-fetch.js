import { scenario, step, commit, remoteCommit, head, branch, remoteRef } from '../helpers.js';

const remote = [
  remoteCommit('R1', [], 0, 0),
  remoteCommit('R2', ['R1'], 1, 0),
  remoteCommit('R3', ['R2'], 2, 0),
  remoteCommit('R4', ['R3'], 3, 0, { hl: false }),
  remoteCommit('RF1', ['R3'], 3, 1),
  remoteCommit('RF2', ['RF1'], 4, 1),
];
const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const srvRefs = [branch('main', 'R4', 'srv-main'), branch('feature', 'RF2', 'srv-feature')];

const fetched = (from) => [
  commit('C4', ['C3'], 3, 0, from ? { from: 'R4', hl: true } : {}),
  commit('CF1', ['C3'], 3, 1, from ? { from: 'RF1', hl: true, label: 'F1' } : { label: 'F1' }),
  commit('CF2', ['CF1'], 4, 1, from ? { from: 'RF2', hl: true, label: 'F2' } : { label: 'F2' }),
];

export default scenario(
  {
    id: 'git-fetch',
    command: 'git fetch',
    category: 'Remotes',
    summary:
      'Downloads new commits and branches from a remote without touching your own branches or files.',
  },
  [
    step(
      'The server moved on',
      'git remote -v',
      'Teammates pushed C4 to main and created a brand-new feature branch. Your local repository (bottom) is still at C3.',
      [...remote, ...base],
      [...srvRefs, remoteRef('origin/main', 'C3'), head('C3', 'HEAD → main')]
    ),
    step(
      'Fetch',
      'git fetch origin',
      'New objects are downloaded and the remote-tracking refs origin/main and origin/feature are updated. Your branch main, the index and working tree are untouched — fetch is always safe.',
      [...remote, ...base, ...fetched(true)],
      [
        ...srvRefs,
        remoteRef('origin/main', 'C4'),
        remoteRef('origin/feature', 'CF2'),
        head('C3', 'HEAD → main'),
      ]
    ),
    step(
      'Integrate when ready',
      'git merge --ff-only origin/main',
      'You decide when to integrate. Fast-forwarding main to origin/main is the "merge" half of git pull.',
      [...remote, ...base, ...fetched(false)],
      [
        ...srvRefs,
        remoteRef('origin/main', 'C4'),
        remoteRef('origin/feature', 'CF2'),
        head('C4', 'HEAD → main'),
      ]
    ),
  ]
);
