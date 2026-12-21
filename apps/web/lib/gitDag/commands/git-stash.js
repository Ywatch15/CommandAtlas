import { scenario, step, commit, work, stash, head, ref } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const H = head('C3', 'HEAD → main');
const A = work('a.txt', ['C3'], 3, -1, { label: 'a.txt\nmodified' });
const B = work('b.txt', ['C3'], 3, 0.4, { label: 'b.txt\nmodified' });
const Cw = (o = {}) => work('c.txt', ['C3'], 3, 0.4, { label: 'c.txt\nmodified', ...o });
const S1 = (o = {}) => stash('S1', ['C3'], 3, 2.4, { label: 'WIP: login\na.txt, b.txt', ...o });
const S2 = (o = {}) => stash('S2', ['C3'], 4, 2.4, { label: 'WIP: search\nc.txt', ...o });
const sref = (i, at) => ref(`stash@{${i}}`, at, 'stash', `s${i}`);

export default scenario(
  {
    id: 'git-stash',
    command: 'git stash',
    category: 'Staging & snapshots',
    summary:
      'Shelves uncommitted changes on a stack so you can switch context with a clean working tree.',
  },
  [
    step(
      'Dirty working tree',
      'git status -s',
      'You are halfway through a feature when an urgent bug arrives. The tree is dirty, so you cannot switch branches cleanly.',
      [...base, A, B],
      [H]
    ),
    step(
      'Stash',
      'git stash push -m "WIP: login"',
      'Your changes are stored as a stash commit (with a parent at HEAD) referenced by refs/stash. The working tree resets to match HEAD.',
      [...base, S1({ from: 'a.txt', hl: true })],
      [H, sref(0, 'S1')]
    ),
    step(
      'More unfinished work',
      'echo "x" >> c.txt',
      'Stashes are a stack — you can stash again and again. The first one is safely parked.',
      [...base, S1(), Cw({ hl: true })],
      [H, sref(0, 'S1')]
    ),
    step(
      'Stash again',
      'git stash push -m "WIP: search"',
      'The new entry goes on top as stash@{0} and the old one shifts down to stash@{1}.',
      [...base, S1(), S2({ from: 'c.txt', hl: true })],
      [H, sref(0, 'S2'), sref(1, 'S1')]
    ),
    step(
      'Pop the latest',
      'git stash pop',
      'The top entry is re-applied to the working tree and dropped from the stack (git stash apply would keep it). stash@{0} now refers to the older entry.',
      [...base, S1(), Cw({ from: 'S2', hl: true })],
      [H, sref(0, 'S1')]
    ),
  ]
);
