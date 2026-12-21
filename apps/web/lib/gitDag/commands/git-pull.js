import { scenario, step, commit, remoteCommit, head, branch, remoteRef } from '../helpers.js';

const remote = [
  remoteCommit('R1', [], 0, 0),
  remoteCommit('R2', ['R1'], 1, 0),
  remoteCommit('R3', ['R2'], 2, 0),
  remoteCommit('R4', ['R3'], 3, 0),
];
const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const srv = branch('main (server)', 'R4', 'srv');

export default scenario(
  {
    id: 'git-pull',
    command: 'git pull',
    category: 'Remotes',
    summary:
      'fetch + integrate: downloads new commits, then merges (or rebases) them into your branch.',
  },
  [
    step(
      'Diverged from origin',
      'git status',
      'You committed L4 locally while a teammate pushed R4 to the server. origin/main still points at C3 until you fetch.',
      [...remote, ...base, commit('L4', ['C3'], 3, 0, { label: 'L4\nmine' })],
      [srv, remoteRef('origin/main', 'C3'), head('L4', 'HEAD → main')]
    ),
    step(
      '1 · fetch',
      'git pull   (fetch half)',
      "The server's commit arrives as C4 on a parallel lane and origin/main moves. Your histories have diverged.",
      [
        ...remote,
        ...base,
        commit('L4', ['C3'], 3, 0, { label: 'L4\nmine' }),
        commit('C4', ['C3'], 3, 1, { from: 'R4', hl: true }),
      ],
      [srv, remoteRef('origin/main', 'C4'), head('L4', 'HEAD → main')]
    ),
    step(
      '2 · merge',
      'git pull   (merge half)',
      'The default strategy merges origin/main into main, creating merge commit M with parents L4 and C4. Your commit hash stays intact.',
      [
        ...remote,
        ...base,
        commit('L4', ['C3'], 3, 0, { label: 'L4\nmine' }),
        commit('C4', ['C3'], 3, 1),
        commit('M', ['L4', 'C4'], 4, 0, { label: 'M\nmerge', hl: true }),
      ],
      [srv, remoteRef('origin/main', 'C4'), head('M', 'HEAD → main')]
    ),
    step(
      'Or rebase instead',
      'git pull --rebase',
      'With --rebase your commit is replayed on top of the fetched one. L4′ is a new commit, the old L4 is abandoned, and history stays a straight line.',
      [
        ...remote,
        ...base,
        commit('L4', ['C3'], 3, 0, { label: 'L4', state: 'dim' }),
        commit('C4', ['C3'], 3, 1),
        commit('L4p', ['C4'], 4, 1, { label: 'L4′', from: 'L4', hl: true }),
      ],
      [srv, remoteRef('origin/main', 'C4'), head('L4p', 'HEAD → main')]
    ),
  ]
);
