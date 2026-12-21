import { scenario, step, commit, work, untracked, staged, head } from '../helpers.js';

const base = [
  commit('C1', [], 0, 0, { msg: 'initial commit' }),
  commit('C2', ['C1'], 1, 0, { msg: 'add app skeleton' }),
];
const refs = [head('C2', 'HEAD → main')];

export default scenario(
  {
    id: 'git-add',
    command: 'git add',
    category: 'Staging & snapshots',
    summary:
      'Copies changes from the working tree into the index (staging area) so they can be committed.',
  },
  [
    step(
      'Three kinds of changes',
      'git status -s',
      'Two tracked files are modified and one new file is untracked. Nothing is staged, so a commit would record nothing.',
      [
        ...base,
        work('a.txt', ['C2'], 2, -1.4, { label: 'a.txt\nmodified' }),
        work('b.txt', ['C2'], 2, 0, { label: 'b.txt\nmodified' }),
        untracked('notes.md', [], 2, 1.4, { label: 'notes.md\nuntracked' }),
      ],
      refs
    ),
    step(
      'Stage one file',
      'git add a.txt',
      'a.txt moves from the working tree up into the index. The snapshot of its contents is now stored as a blob, ready for the next commit.',
      [
        ...base,
        staged('a.txt', ['C2'], 2, -1.4, { label: 'a.txt\nstaged', hl: true }),
        work('b.txt', ['C2'], 2, 0, { label: 'b.txt\nmodified' }),
        untracked('notes.md', [], 2, 1.4, { label: 'notes.md\nuntracked' }),
      ],
      refs
    ),
    step(
      'Stage everything',
      'git add -A',
      'Every modification, deletion and new file is staged. Untracked files become tracked ("new file").',
      [
        ...base,
        staged('a.txt', ['C2'], 2, -1.4, { label: 'a.txt\nstaged' }),
        staged('b.txt', ['C2'], 2, 0, { label: 'b.txt\nstaged', hl: true }),
        staged('notes.md', ['C2'], 2, 1.4, { label: 'notes.md\nnew file', hl: true }),
      ],
      refs
    ),
    step(
      'Edit after staging',
      'echo "more" >> a.txt',
      'The index stores a snapshot, not a pointer. Editing a.txt again leaves the staged version untouched and creates a second, unstaged change — a.txt is in both areas.',
      [
        ...base,
        staged('a.txt', ['C2'], 2, -1.4, { label: 'a.txt\nstaged' }),
        work('a.txt*', ['C2'], 2, -1.4, { label: 'a.txt\nmodified again', hl: true }),
        staged('b.txt', ['C2'], 2, 0, { label: 'b.txt\nstaged' }),
        staged('notes.md', ['C2'], 2, 1.4, { label: 'notes.md\nnew file' }),
      ],
      refs
    ),
  ]
);
