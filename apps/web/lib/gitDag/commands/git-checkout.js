import { scenario, step, commit, staged, head, branch } from '../helpers.js';

const graph = () => [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('F1', ['C2'], 2, 1),
  commit('F2', ['F1'], 3, 1),
];

export default scenario(
  {
    id: 'git-checkout',
    command: 'git checkout',
    category: 'Branches & merging',
    summary: 'Moves HEAD to a branch or commit and updates the working tree to match.',
  },
  [
    step(
      'Start on main',
      'git branch -vv',
      'HEAD → main → C3. The working tree contains the files of C3. A second branch, feature, points to F2.',
      graph(),
      [head('C3', 'HEAD → main'), branch('feature', 'F2')]
    ),
    step(
      'Switch branch',
      'git checkout feature',
      'HEAD is re-attached to feature. Files in the working tree are rewritten to match F2. main stays where it was.',
      graph(),
      [head('F2', 'HEAD → feature'), branch('main', 'C3')]
    ),
    step(
      'Detached HEAD',
      'git checkout C2',
      'Checking out a raw commit detaches HEAD: it points straight at C2 instead of a branch. New commits made here would not belong to any branch.',
      graph().map((n) => (n.id === 'C2' ? { ...n, hl: true } : n)),
      [head('C2', 'HEAD (detached)'), branch('main', 'C3'), branch('feature', 'F2')]
    ),
    step(
      'Create + switch',
      'git checkout -b hotfix',
      'The detached state is fixed by naming it: a new branch hotfix is created at C2 and HEAD attaches to it.',
      graph(),
      [head('C2', 'HEAD → hotfix'), branch('main', 'C3'), branch('feature', 'F2')]
    ),
    step(
      'Restore a path',
      'git checkout main -- app.js',
      'With a path, HEAD does not move. The file is copied from main into the index and working tree (dashed arrow).',
      [
        ...graph(),
        staged('app.js', ['C2'], 1, -1.4, {
          label: 'app.js\nfrom main',
          hl: true,
          links: [{ to: 'C3', label: 'copied from' }],
        }),
      ],
      [head('C2', 'HEAD → hotfix'), branch('main', 'C3'), branch('feature', 'F2')]
    ),
  ]
);
