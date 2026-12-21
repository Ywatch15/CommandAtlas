import { scenario, step, commit, head, branch } from '../helpers.js';

const base = [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('F1', ['C2'], 2, 1),
  commit('F2', ['F1'], 3, 1),
];
const merged = (o = {}) => commit('M', ['C3', 'F2'], 4, 0, { label: 'M\nmerge', ...o });

export default scenario(
  {
    id: 'git-merge',
    command: 'git merge',
    category: 'Branches & merging',
    summary:
      'Joins two lines of history. Creates a merge commit with two parents, or just fast-forwards.',
  },
  [
    step(
      'Diverged branches',
      'git switch main',
      'main and feature both have commits the other lacks. They split at C2 — the merge base.',
      base,
      [head('C3', 'HEAD → main'), branch('feature', 'F2')]
    ),
    step(
      'Three-way merge',
      'git merge feature',
      'Git compares C3 and F2 against their common ancestor C2 and combines the changes. The result is M, a commit with two parents. Nothing is rewritten.',
      [...base, merged({ hl: true })],
      [head('M', 'HEAD → main'), branch('feature', 'F2')]
    ),
    step(
      'A new branch',
      'git switch -c hotfix && git commit',
      'hotfix branches from M and gets one commit, H1. main has not moved.',
      [...base, merged(), commit('H1', ['M'], 5, 1, { hl: true })],
      [head('H1', 'HEAD → hotfix'), branch('main', 'M'), branch('feature', 'F2')]
    ),
    step(
      'Fast-forward',
      'git switch main && git merge hotfix',
      'main is a direct ancestor of hotfix, so there is nothing to combine: git just slides the main pointer forward to H1. No merge commit is created.',
      [...base, merged(), commit('H1', ['M'], 5, 1)],
      [head('H1', 'HEAD → main'), branch('hotfix', 'H1'), branch('feature', 'F2')]
    ),
  ]
);
