import { scenario, step, commit, staged, head } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0)];

export default scenario(
  {
    id: 'git-commit',
    command: 'git commit',
    category: 'Staging & snapshots',
    summary: 'Turns the staged snapshot into a permanent commit and advances the current branch.',
  },
  [
    step(
      'Staged changes',
      'git add -A',
      'The index contains the snapshot that the next commit will record. HEAD → main → C2.',
      [...base, staged('C3', ['C2'], 2, 0, { label: 'staged\nsnapshot' })],
      [head('C2', 'HEAD → main')]
    ),
    step(
      'Create the commit',
      'git commit -m "Add login form"',
      'The index becomes a tree object, wrapped in a commit whose parent is C2. main moves forward and HEAD follows.',
      [...base, commit('C3', ['C2'], 2, 0, { hl: true, msg: 'Add login form' })],
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Forgot something',
      'git add README.md',
      'A new change is staged on top of C3.',
      [
        ...base,
        commit('C3', ['C2'], 2, 0, { msg: 'Add login form' }),
        staged('S4', ['C3'], 3, 0, { label: 'staged\nREADME.md' }),
      ],
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Amend',
      'git commit --amend --no-edit',
      "Amend doesn't edit C3 — it creates a replacement C3′ with the same parent (C2) and abandons the old one (faded). Never amend commits you've already pushed.",
      [
        ...base,
        commit('C3', ['C2'], 2, 0, { state: 'dim' }),
        commit('C3b', ['C2'], 2, 1, { label: 'C3′', from: 'S4', hl: true }),
      ],
      [head('C3b', 'HEAD → main')]
    ),
  ]
);
