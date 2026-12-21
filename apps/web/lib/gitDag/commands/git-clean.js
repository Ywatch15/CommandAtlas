import { scenario, step, commit, work, untracked, head } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0)];
const refs = [head('C2', 'HEAD → main')];
const IGN = '#475569';

const files = ({ test = false, tmp = true, ignored = true } = {}) => {
  const t = test ? { state: 'test' } : {};
  return [
    work('a.txt', ['C2'], 2, -2.1, { label: 'a.txt\ntracked · modified' }),
    ...(tmp
      ? [
          untracked('tmp.log', [], 2, -0.7, { label: 'tmp.log\nuntracked', ...t }),
          untracked('build', [], 2, 0.7, { label: 'build/\nuntracked dir', ...t }),
        ]
      : []),
    ...(ignored
      ? [untracked('nm', [], 2, 2.1, { label: 'node_modules/\nignored', color: IGN })]
      : []),
  ];
};

export default scenario(
  {
    id: 'git-clean',
    command: 'git clean',
    category: 'Undo & cleanup',
    summary: 'Deletes untracked files from the working tree. Tracked files are never touched.',
  },
  [
    step(
      'A messy working tree',
      'git status --short --ignored',
      'One tracked file is modified. Build output and logs are untracked, and node_modules is ignored via .gitignore.',
      [...base, ...files()],
      refs
    ),
    step(
      'Dry run first!',
      'git clean -n -d',
      '-n lists what would be removed without deleting anything. Ignored files are not listed.',
      [...base, ...files({ test: true })],
      refs
    ),
    step(
      'Delete untracked',
      'git clean -fd',
      '-f forces the deletion and -d includes directories. tmp.log and build/ are gone for good (they were never committed). a.txt is still modified.',
      [...base, ...files({ tmp: false })],
      refs
    ),
    step(
      'Include ignored files',
      'git clean -fdx',
      '-x also removes files matched by .gitignore — handy for a truly pristine tree. Only the tracked change remains.',
      [...base, ...files({ tmp: false, ignored: false })],
      refs
    ),
  ]
);
