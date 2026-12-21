import { scenario, step, commit, head, branch } from '../helpers.js';

const c = (n) => Array.from({ length: n }, (_, i) => commit(`C${i + 1}`, i ? [`C${i}`] : [], i, 0));

export default scenario(
  {
    id: 'git-branch',
    command: 'git branch',
    category: 'Branches & merging',
    summary:
      'Creates, lists, renames and deletes branches — which are just movable pointers to commits.',
  },
  [
    step(
      'One branch',
      'git branch',
      'main is a pointer to C3 and HEAD points at main. A branch is only a 41-byte file holding a commit hash.',
      c(3),
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Create a branch',
      'git branch feature',
      'A new pointer called feature is created at the current commit. Nothing is copied and HEAD does not move.',
      c(3),
      [head('C3', 'HEAD → main'), branch('feature', 'C3')]
    ),
    step(
      'Commits move only the current branch',
      'git commit -m "work on main"',
      'main advances to C4 because HEAD is attached to it. feature stays behind at C3.',
      c(4),
      [head('C4', 'HEAD → main'), branch('feature', 'C3')]
    ),
    step(
      'Rename',
      'git branch -m feature login',
      'Renaming only changes the name of the pointer — the commits it references are untouched.',
      c(4),
      [head('C4', 'HEAD → main'), branch('login', 'C3', 'feature')]
    ),
    step(
      'Delete',
      'git branch -d login',
      "The pointer is removed. Because C3 is reachable from main, no commits are lost (git would refuse if they weren't merged).",
      c(4),
      [head('C4', 'HEAD → main')]
    ),
  ]
);
