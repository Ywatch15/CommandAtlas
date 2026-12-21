import { scenario, step, commit, note, head, branch } from '../helpers.js';

const WT = '#fb923c';
const base = [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('F1', ['C2'], 2, 1),
  commit('F2', ['F1'], 3, 1),
];
const wt0 = (o = {}) =>
  note('wt0', ['C3'], 2, 0, -2, { label: '~/app\nmain worktree', color: WT, ...o });
const wt1 = (at = 'C3', o = {}) =>
  note('wt1', [at], at === 'C3' ? 2 : 3, at === 'C3' ? -1.4 : -1.4, -2, {
    label: '../hotfix\nlinked worktree',
    color: WT,
    ...o,
  });
const wt2 = (o = {}) =>
  note('wt2', ['F2'], 3, 1, -2, { label: '../review\nlinked worktree', color: WT, ...o });
const H0 = head('C3', 'HEAD → main', 'H0');
const featureBranch = branch('feature', 'F2');

export default scenario(
  {
    id: 'git-worktree',
    command: 'git worktree',
    category: 'Branches & merging',
    summary:
      'Checks out several branches at once into separate directories that share one object database.',
    layers: { '-2': 'working trees (directories on disk)' },
  },
  [
    step(
      'One working tree',
      'git worktree list',
      'Normally a repository has a single working directory, so you can only have one branch checked out at a time.',
      [...base, wt0()],
      [H0, featureBranch]
    ),
    step(
      'Hotfix side by side',
      'git worktree add ../hotfix -b hotfix',
      'A second directory is created with its own HEAD and index on a new branch hotfix. Both trees share the same commits — nothing is cloned.',
      [...base, wt0(), wt1('C3', { hl: true, from: 'wt0' })],
      [H0, featureBranch, branch('hotfix', 'C3'), head('C3', 'HEAD(hotfix) → hotfix', 'H1')]
    ),
    step(
      'Review a branch',
      'git worktree add ../review feature',
      'A third directory has feature checked out. You can run builds and tests in all of them in parallel, without stashing.',
      [...base, wt0(), wt1(), wt2({ hl: true, from: 'wt0' })],
      [
        H0,
        branch('hotfix', 'C3'),
        head('C3', 'HEAD(hotfix) → hotfix', 'H1'),
        head('F2', 'HEAD(review) → feature', 'H2'),
      ]
    ),
    step(
      'Commit in one tree',
      'cd ../hotfix && git commit -am "fix"',
      'Only the hotfix HEAD moves. The other trees are unaffected — but note a branch can only be checked out in one worktree at a time.',
      [
        ...base,
        commit('H1c', ['C3'], 3, -1.4, { label: 'fix', hl: true }),
        wt0(),
        wt1('H1c'),
        wt2(),
      ],
      [
        H0,
        branch('hotfix', 'H1c'),
        head('H1c', 'HEAD(hotfix) → hotfix', 'H1'),
        head('F2', 'HEAD(review) → feature', 'H2'),
      ]
    ),
    step(
      'Clean up',
      'git worktree remove ../hotfix',
      'The directory and its metadata are deleted. The branch hotfix and its commit survive in the shared repository.',
      [...base, commit('H1c', ['C3'], 3, -1.4, { label: 'fix' }), wt0(), wt2()],
      [H0, branch('hotfix', 'H1c'), head('F2', 'HEAD(review) → feature', 'H2')]
    ),
  ]
);
