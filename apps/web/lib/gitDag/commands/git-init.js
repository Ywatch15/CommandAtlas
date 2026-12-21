import { scenario, step, commit, untracked, staged, note, head } from '../helpers.js';

const files = (o = {}) => ({ label: 'project files', ...o });
const gitDir = (o = {}) =>
  note('gitdir', [], -1.3, 0, 0, { label: '.git/\nHEAD · config\nobjects/ · refs/', ...o });

export default scenario(
  {
    id: 'git-init',
    command: 'git init',
    category: 'Setup & config',
    summary: 'Turns a plain directory into a repository by creating the .git folder.',
  },
  [
    step(
      'A plain folder',
      'mkdir app && cd app',
      'There are files on disk, but no history, no staging area and no branches. Git knows nothing about this directory.',
      [untracked('C1', [], 0, 0, files({ label: 'project files\n(not a repo)' }))]
    ),
    step(
      'Initialise',
      'git init',
      'A hidden .git directory appears: object database, refs and config. HEAD points at the branch main, which does not exist yet (unborn).',
      [gitDir({ hl: true }), untracked('C1', [], 0, 0, files())],
      [head('gitdir', 'HEAD → main (unborn)')]
    ),
    step(
      'Stage',
      'git add .',
      'The files are hashed into the object database and listed in the index.',
      [gitDir(), staged('C1', [], 0, 0, files({ label: 'staged\nproject files' }))],
      [head('gitdir', 'HEAD → main (unborn)')]
    ),
    step(
      'Root commit',
      'git commit -m "Initial commit"',
      'The first commit has no parents — it is the root of the DAG. The branch main is created and HEAD attaches to it.',
      [gitDir(), commit('C1', [], 0, 0, { hl: true, msg: 'Initial commit' })],
      [head('C1', 'HEAD → main')]
    ),
    step(
      'History grows',
      'git commit -m "Add feature"',
      'Each new commit points back to its parent. That chain of parent links is the directed acyclic graph.',
      [gitDir(), commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0, { hl: true })],
      [head('C2', 'HEAD → main')]
    ),
  ]
);
