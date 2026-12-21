import { scenario, step, commit, note, head } from '../helpers.js';

const g = (dim = []) =>
  [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)].map((c) =>
    dim.includes(c.id) ? { ...c, state: 'dim' } : c
  );
const e = (id, col, label, to, o = {}) =>
  note(id, [], col, 0, -1, { label, links: [to], color: '#fbbf24', ...o });

export default scenario(
  {
    id: 'git-reflog',
    command: 'git reflog',
    category: 'Inspection',
    summary:
      'A local journal of every position HEAD has been at — your safety net after a bad reset.',
    layers: { '-1': 'reflog (local only, expires)' },
  },
  [
    step(
      'Healthy history',
      'git log --oneline',
      'HEAD → main → C3. The reflog silently records every time HEAD moves: commits, checkouts, resets, rebases…',
      g(),
      [head('C3', 'HEAD → main')]
    ),
    step(
      'Oops, hard reset',
      'git reset --hard C1',
      'main is moved back to C1 and C2/C3 vanish from git log — but they are still in the object database, just unreachable from any branch.',
      g(['C2', 'C3']),
      [head('C1', 'HEAD → main')]
    ),
    step(
      'Read the journal',
      'git reflog',
      'Every HEAD position is listed, newest first. HEAD@{1} is where you were before the reset — and it still points at C3.',
      [
        ...g(['C2', 'C3']),
        e('ec', 0, 'HEAD@{0}\nreset: moving to C1', 'C1', { hl: true }),
        e('eb', 2, 'HEAD@{1}\ncommit: C3', 'C3', { hl: true }),
        e('ea', 1, 'HEAD@{2}\ncommit: C2', 'C2'),
      ],
      [head('C1', 'HEAD → main')]
    ),
    step(
      'Recover',
      'git reset --hard HEAD@{1}',
      'main jumps back to C3 and nothing is lost. The recovery itself is logged as a new reflog entry.',
      [
        ...g(),
        e('ed', 3, 'HEAD@{0}\nreset: moving to HEAD@{1}', 'C3', { hl: true }),
        e('ec', 0, 'HEAD@{1}\nreset: moving to C1', 'C1'),
        e('eb', 2, 'HEAD@{2}\ncommit: C3', 'C3'),
        e('ea', 1, 'HEAD@{3}\ncommit: C2', 'C2'),
      ],
      [head('C3', 'HEAD → main')]
    ),
  ]
);
