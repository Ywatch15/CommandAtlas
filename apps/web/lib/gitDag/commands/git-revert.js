import { scenario, step, commit, head } from '../helpers.js';

const base = (o3 = {}) => [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0, { msg: 'introduces a bug', ...o3 }),
  commit('C4', ['C3'], 3, 0),
];

export default scenario(
  {
    id: 'git-revert',
    command: 'git revert',
    category: 'Undo & cleanup',
    summary:
      'Undoes a commit by adding a new commit with the inverse change. History is never rewritten.',
  },
  [
    step(
      'A bad commit',
      'git log --oneline',
      'C3 introduced a bug, and C4 is already built on top of it (and maybe pushed). Rewriting history would hurt collaborators.',
      base(),
      [head('C4', 'HEAD → main')]
    ),
    step(
      'Identify it',
      'git show C3',
      'Revert computes the inverse of the diff C2 → C3.',
      base({ state: 'bad' }),
      [head('C4', 'HEAD → main')]
    ),
    step(
      'Revert',
      'git revert C3',
      "A new commit C5 is added on top that undoes C3's changes (dashed arrow). C3 stays in history, so the operation is safe to push.",
      [
        ...base({ state: 'bad' }),
        commit('C5', ['C4'], 4, 0, {
          label: 'C5\nRevert "C3"',
          from: 'C3',
          hl: true,
          links: [{ to: 'C3', label: 'undoes' }],
        }),
      ],
      [head('C5', 'HEAD → main')]
    ),
    step(
      'Revert the revert',
      'git revert HEAD',
      'Changed your mind? Reverting the revert re-applies the original change as C6. Every step stays on record.',
      [
        ...base({ state: 'bad' }),
        commit('C5', ['C4'], 4, 0, {
          label: 'C5\nRevert "C3"',
          links: [{ to: 'C3', label: 'undoes' }],
        }),
        commit('C6', ['C5'], 5, 0, {
          label: 'C6\nReapply "C3"',
          hl: true,
          links: [{ to: 'C5', label: 'undoes' }],
        }),
      ],
      [head('C6', 'HEAD → main')]
    ),
  ]
);
