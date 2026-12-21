import { scenario, step, commit, remoteCommit, head, branch, remoteRef } from '../helpers.js';

const remote = [
  remoteCommit('R1', [], 0, 0),
  remoteCommit('R2', ['R1'], 1, 0),
  remoteCommit('R3', ['R2'], 2, 0),
];
const local = (from) => [
  commit('C1', [], 0, 0, from ? { from: 'R1' } : {}),
  commit('C2', ['C1'], 1, 0, from ? { from: 'R2' } : {}),
  commit('C3', ['C2'], 2, 0, from ? { from: 'R3' } : {}),
];
const srv = branch('main (server)', 'R3', 'srv');

export default scenario(
  {
    id: 'git-clone',
    command: 'git clone',
    category: 'Setup & config',
    summary:
      'Copies a whole repository — every commit, branch and tag — and checks out the default branch.',
  },
  [
    step(
      'A repository on a server',
      'https://github.com/acme/app.git',
      'The remote holds the full history. Your machine has nothing yet.',
      remote,
      [srv]
    ),
    step(
      'Clone',
      'git clone https://github.com/acme/app.git',
      'All commits are downloaded into a new local repository (layer below). Git creates the remote origin, the remote-tracking branch origin/main, a local main, and checks it out.',
      [...remote, ...local(true)],
      [srv, remoteRef('origin/main', 'C3'), head('C3', 'HEAD → main')]
    ),
    step(
      'Commit locally',
      'git commit -m "my change"',
      'Your main advances to C4. origin/main is a bookmark of where the server was at last contact, so it stays on C3 — you are 1 commit ahead.',
      [...remote, ...local(), commit('C4', ['C3'], 3, 0, { hl: true })],
      [srv, remoteRef('origin/main', 'C3'), head('C4', 'HEAD → main')]
    ),
  ]
);
