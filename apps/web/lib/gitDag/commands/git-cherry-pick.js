import { scenario, step, commit, head, branch } from '../helpers.js';

const base = (hl) => [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('F1', ['C2'], 2, 1),
  commit('F2', ['F1'], 3, 1, hl === 'F2' ? { hl: true } : {}),
  commit('F3', ['F2'], 4, 1, hl === 'F3' ? { hl: true } : {}),
];
const refs = (h) => [head(h, 'HEAD → main'), branch('feature', 'F3')];

export default scenario(
  {
    id: 'git-cherry-pick',
    command: 'git cherry-pick',
    category: 'Branches & merging',
    summary: 'Re-applies the change introduced by existing commits on top of the current branch.',
  },
  [
    step(
      'Two lines of work',
      'git log --oneline --all --graph',
      'feature has three commits, but you only want one of them on main — not the whole branch.',
      base(),
      refs('C3')
    ),
    step(
      'Choose the commit',
      'git cherry-pick F2',
      'Git computes the diff F1 → F2 and tries to apply that patch on top of the commit HEAD points to.',
      base('F2'),
      refs('C3')
    ),
    step(
      'A copy is created',
      '(new commit F2′)',
      'F2′ has the same change, message and author, but a different parent and hash. The dashed arrow shows its origin. F2 itself is unchanged.',
      [
        ...base(),
        commit('F2p', ['C3'], 3, 0, {
          label: 'F2′',
          from: 'F2',
          hl: true,
          links: [{ to: 'F2', label: 'same patch' }],
        }),
      ],
      refs('F2p')
    ),
    step(
      'Record the source',
      'git cherry-pick -x F3',
      'With -x, the message gets "(cherry picked from commit …)" appended, leaving a trail back to the original.',
      [
        ...base(),
        commit('F2p', ['C3'], 3, 0, { label: 'F2′' }),
        commit('F3p', ['F2p'], 4, 0, {
          label: 'F3′',
          from: 'F3',
          hl: true,
          links: [{ to: 'F3', label: '-x trail' }],
        }),
      ],
      refs('F3p')
    ),
  ]
);
