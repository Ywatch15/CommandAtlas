import { scenario, step, commit, staged, work, head } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const start = () => [...base, commit('C4', ['C3'], 3, 0, { msg: 'the commit we will undo' })];

export default scenario(
  {
    id: 'git-reset',
    command: 'git reset',
    category: 'Undo & cleanup',
    summary:
      'Moves the current branch to another commit, and optionally rewrites the index and working tree to match.',
  },
  [
    step(
      'Starting point',
      'git log --oneline',
      'main → C4. We want to undo C4. The three modes of reset differ in how far the rewind reaches into the three areas.',
      start(),
      [head('C4', 'HEAD → main')]
    ),
    step(
      '--soft',
      'git reset --soft HEAD~1',
      'Only the branch pointer moves to C3. The changes of C4 stay in the index, fully staged — ready to be re-committed (great for squashing).',
      [...base, staged('C4', ['C3'], 3, 0, { label: 'C4 changes\nstill staged', hl: true })],
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Back to the start',
      'git reset --hard ORIG_HEAD',
      'ORIG_HEAD remembers where HEAD was before a risky operation, so you can rewind the experiment.',
      start(),
      [head('C4', 'HEAD → main')]
    ),
    step(
      '--mixed (default)',
      'git reset HEAD~1',
      'The branch moves and the index is reset, too. C4 changes survive in the working tree as unstaged modifications.',
      [...base, work('C4', ['C3'], 3, 0, { label: 'C4 changes\nunstaged', hl: true })],
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Back to the start',
      'git reset --hard ORIG_HEAD',
      'Rewind once more to compare the last mode.',
      start(),
      [head('C4', 'HEAD → main')]
    ),
    step(
      '--hard',
      'git reset --hard HEAD~1',
      'Branch, index and working tree are all reset to C3. The changes are discarded — the only way back is the reflog (git reflog).',
      base,
      [head('C3', 'HEAD → main')]
    ),
  ]
);
