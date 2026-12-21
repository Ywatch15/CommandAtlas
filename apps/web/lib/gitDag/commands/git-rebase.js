import { scenario, step, commit, head, branch } from '../helpers.js';

const PINK = '#f472b6';
const main = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const feat = (o = {}) => [commit('F1', ['C2'], 2, 1, o), commit('F2', ['F1'], 3, 1, o)];
const replayed = (o1 = {}, o2 = {}) => [
  commit('F1p', ['C3'], 3, 0, { label: 'F1′', color: PINK, from: 'F1', ...o1 }),
  commit('F2p', ['F1p'], 4, 0, { label: 'F2′', color: PINK, from: 'F2', ...o2 }),
];

export default scenario(
  {
    id: 'git-rebase',
    command: 'git rebase',
    category: 'Branches & merging',
    summary:
      'Replays your commits on top of another base, producing new commits and a linear history.',
  },
  [
    step(
      'feature is behind main',
      'git switch feature',
      'feature forked from C2, but main has since gained C3. You want your work to sit on top of the latest main.',
      [...main, ...feat()],
      [head('F2', 'HEAD → feature'), branch('main', 'C3')]
    ),
    step(
      'Replay commits',
      'git rebase main',
      'Git sets F1 and F2 aside and re-applies each patch on top of C3, one at a time. F1′ and F2′ have the same changes but new parents — and therefore new hashes.',
      [...main, ...feat({ state: 'dim' }), ...replayed({ hl: true }, { hl: true })],
      [head('F2', 'HEAD (rebasing)'), branch('main', 'C3')]
    ),
    step(
      'Branch pointer moves',
      '(rebase finishes)',
      'feature is moved to F2′. The old commits are unreachable (still in the reflog for a while). Rule of thumb: never rebase commits others already have.',
      [...main, ...replayed({}, { hl: true })],
      [head('F2p', 'HEAD → feature'), branch('main', 'C3')]
    ),
    step(
      'Fast-forward merge',
      'git switch main && git merge feature',
      'Because feature now descends directly from main, merging is a pure fast-forward — a perfectly linear history with no merge commit.',
      [...main, ...replayed()],
      [head('F2p', 'HEAD → main'), branch('feature', 'F2p')]
    ),
  ]
);
