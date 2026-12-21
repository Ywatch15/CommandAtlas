import { scenario, step, commit, work, staged, head, branch } from '../helpers.js';

const graph = (c3o = {}, f1o = {}) => [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0, c3o),
  commit('F1', ['C2'], 2, 1, f1o),
];
const W = (links = [], o = {}) =>
  work('W', [], 3, 0, { label: 'a.txt\nworking tree', links, ...o });
const I = (links = [], o = {}) => staged('I', [], 3, 0, { label: 'a.txt\nindex', links, ...o });
const refs = [head('C3', 'HEAD → main'), branch('feature', 'F1')];

export default scenario(
  {
    id: 'git-diff',
    command: 'git diff',
    category: 'Staging & snapshots',
    summary:
      'Compares any two of: working tree, index, and commits. The dashed arrow shows what is compared.',
  },
  [
    step(
      'Three snapshots of a.txt',
      'git status',
      'The file exists in HEAD (C3), in the index, and in the working tree. They may all differ, and diff can compare any pair.',
      [...graph(), W(), I()],
      refs
    ),
    step(
      'Unstaged changes',
      'git diff',
      'Default: working tree ↔ index. Shows what you changed but have not yet staged.',
      [...graph(), W([{ to: 'I', label: 'git diff' }], { hl: true }), I([], { hl: true })],
      refs
    ),
    step(
      'Staged changes',
      'git diff --staged',
      'Index ↔ HEAD. This is exactly what the next commit would contain.',
      [...graph({ hl: true }), W(), I([{ to: 'C3', label: 'git diff --staged' }], { hl: true })],
      refs
    ),
    step(
      'Everything since HEAD',
      'git diff HEAD',
      'Working tree ↔ HEAD: staged and unstaged changes combined, ignoring the index.',
      [...graph({ hl: true }), W([{ to: 'C3', label: 'git diff HEAD' }], { hl: true }), I()],
      refs
    ),
    step(
      'Between two commits',
      'git diff main feature',
      'Any two refs can be compared — here the tips of two branches. Use main...feature (three dots) to diff against their merge base instead.',
      [
        ...graph({ hl: true, links: [{ to: 'F1', label: 'git diff main feature' }] }, { hl: true }),
        W(),
        I(),
      ],
      refs
    ),
  ]
);
