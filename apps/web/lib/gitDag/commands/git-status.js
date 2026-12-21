import { scenario, step, commit, work, staged, untracked, head, remoteRef } from '../helpers.js';

const refs = [remoteRef('origin/main', 'C2'), head('C3', 'HEAD → main')];

// hl: which ids are highlighted; everything else is dimmed when hl is given.
const nodes = (hl) => {
  const all = [
    commit('C1', [], 0, 0),
    commit('C2', ['C1'], 1, 0),
    commit('C3', ['C2'], 2, 0),
    staged('b.txt', ['C3'], 3, -1.5, { label: 'b.txt\nstaged' }),
    work('a.txt', ['C3'], 3, 0, { label: 'a.txt\nmodified' }),
    untracked('new.txt', [], 3, 1.5, { label: 'new.txt\nuntracked' }),
  ];
  if (!hl) return all;
  return all.map((n) => (hl.includes(n.id) ? { ...n, hl: true } : { ...n, state: 'dim' }));
};

export default scenario(
  {
    id: 'git-status',
    command: 'git status',
    category: 'Staging & snapshots',
    summary:
      'Compares HEAD ↔ index, index ↔ working tree, and branch ↔ upstream, and reports the differences.',
  },
  [
    step(
      'The full picture',
      'git status',
      'status is three comparisons in one. Each file below falls in a different bucket depending on which areas differ.',
      nodes(),
      refs
    ),
    step(
      'Changes to be committed',
      'git status   (HEAD ↔ index)',
      'b.txt differs between the index and HEAD: it is staged and will be included in the next commit.',
      nodes(['b.txt']),
      refs
    ),
    step(
      'Changes not staged',
      'git status   (index ↔ working tree)',
      'a.txt differs between the working tree and the index. It would be left out of a commit until you git add it.',
      nodes(['a.txt']),
      refs
    ),
    step(
      'Untracked files',
      'git status   (working tree only)',
      'new.txt exists on disk but not in the index or HEAD. Git does not know whether you want it.',
      nodes(['new.txt']),
      refs
    ),
    step(
      'Branch vs upstream',
      'git status -sb',
      '"## main...origin/main [ahead 1]": your branch has C3 and the remote-tracking branch is still at C2.',
      nodes(['C3', 'C2']),
      refs
    ),
  ]
);
