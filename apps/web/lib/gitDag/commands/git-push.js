import { scenario, step, commit, remoteCommit, head, branch, remoteRef } from '../helpers.js';

const remote3 = [
  remoteCommit('R1', [], 0, 0),
  remoteCommit('R2', ['R1'], 1, 0),
  remoteCommit('R3', ['R2'], 2, 0),
];
const local3 = [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('L4', ['C3'], 3, 0),
];
const srv = (at) => branch('main (server)', at, 'srv');

export default scenario(
  {
    id: 'git-push',
    command: 'git push',
    category: 'Remotes',
    summary:
      'Uploads your commits to a remote and moves the remote branch — but only if it is a fast-forward.',
  },
  [
    step(
      'One commit ahead',
      'git status -sb',
      'L4 exists only on your machine. origin/main (your last-known view of the server) is still C3.',
      [...remote3, ...local3],
      [srv('R3'), remoteRef('origin/main', 'C3'), head('L4', 'HEAD → main')]
    ),
    step(
      'Push',
      'git push origin main',
      'Missing objects are uploaded and the server moves its main from R3 to R4. Because R3 is an ancestor of L4, this is a fast-forward and is accepted. origin/main updates too.',
      [...remote3, remoteCommit('R4', ['R3'], 3, 0, { from: 'L4', hl: true }), ...local3],
      [srv('R4'), remoteRef('origin/main', 'L4'), head('L4', 'HEAD → main')]
    ),
    step(
      'Meanwhile…',
      'git commit -m "L5"',
      'A teammate pushes R5 to the server while you commit L5 locally. Both build on the same parent, so the histories diverge.',
      [
        ...remote3,
        remoteCommit('R4', ['R3'], 3, 0),
        remoteCommit('R5', ['R4'], 4, 1, { label: 'R5\nteammate' }),
        ...local3,
        commit('L5', ['L4'], 4, 0),
      ],
      [srv('R5'), remoteRef('origin/main', 'L4'), head('L5', 'HEAD → main')]
    ),
    step(
      'Rejected',
      'git push origin main',
      '! [rejected] (non-fast-forward). R5 is not an ancestor of L5, so accepting would discard the teammate’s work. Fix it with git pull --rebase, then push again.',
      [
        ...remote3,
        remoteCommit('R4', ['R3'], 3, 0),
        remoteCommit('R5', ['R4'], 4, 1, { label: 'R5\nteammate', state: 'bad' }),
        ...local3,
        commit('L5', ['L4'], 4, 0, { state: 'bad' }),
      ],
      [srv('R5'), remoteRef('origin/main', 'L4'), head('L5', 'HEAD → main')]
    ),
    step(
      'Force (use with care)',
      'git push --force-with-lease',
      "Forcing moves the remote branch anyway — R5 becomes unreachable and the teammate's commit is effectively deleted from the server. --force-with-lease at least refuses if the remote changed since your last fetch.",
      [
        ...remote3,
        remoteCommit('R4', ['R3'], 3, 0),
        remoteCommit('R5', ['R4'], 4, 1, { state: 'dim', label: 'R5\nlost' }),
        remoteCommit('R5b', ['R4'], 4, 0, { from: 'L5', hl: true, label: 'R5′' }),
        ...local3,
        commit('L5', ['L4'], 4, 0),
      ],
      [srv('R5b'), remoteRef('origin/main', 'L5'), head('L5', 'HEAD → main')]
    ),
  ]
);
