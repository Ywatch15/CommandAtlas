import { scenario, step, commit, work, staged, head } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const refs = [head('C3', 'HEAD → main')];
const A = (o = {}) => work('a.txt', ['C3'], 3, -1.2, { label: 'a.txt\nmodified', ...o });
const B = (o = {}) => staged('b.txt', ['C3'], 3, 1.2, { label: 'b.txt\nstaged', ...o });

export default scenario(
  {
    id: 'git-restore',
    command: 'git restore',
    category: 'Undo & cleanup',
    summary:
      'Restores files in the working tree and/or index from the index or any commit. HEAD and branches never move.',
  },
  [
    step(
      'Two kinds of edits',
      'git status',
      'a.txt is modified but unstaged; b.txt is modified and staged. restore can target either area.',
      [...base, A(), B()],
      refs
    ),
    step(
      'Discard working-tree edits',
      'git restore a.txt',
      'The file is overwritten with the version from the index. The unstaged edit is gone for good — it was never stored anywhere.',
      [...base, B()],
      refs
    ),
    step(
      'Unstage',
      'git restore --staged b.txt',
      'The index copy is reset to HEAD. Your edits are not lost: b.txt drops back to the working tree as an unstaged change.',
      [...base, work('b.txt', ['C3'], 3, 1.2, { label: 'b.txt\nmodified', hl: true })],
      refs
    ),
    step(
      'Pull a file from history',
      'git restore --source=C1 a.txt',
      'Any commit can be the source. a.txt is rewritten with its content from C1 — as an unstaged change on top of HEAD.',
      [
        ...base,
        work('b.txt', ['C3'], 3, 1.2, { label: 'b.txt\nmodified' }),
        work('a.txt', ['C3'], 3, -1.2, {
          label: 'a.txt\nfrom C1',
          from: 'C1',
          hl: true,
          links: [{ to: 'C1', label: '--source=C1' }],
        }),
      ],
      refs
    ),
    step(
      'Clean both areas',
      'git restore --staged --worktree --source=HEAD .',
      'Both index and working tree are reset to HEAD in one go. The repository is clean again.',
      base,
      refs
    ),
  ]
);
