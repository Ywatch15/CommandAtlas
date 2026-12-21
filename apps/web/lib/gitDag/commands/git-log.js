import { scenario, step, commit, head, branch } from '../helpers.js';

// hl: ids to highlight, others get dimmed (when hl is provided)
const graph = (hl) => {
  const nodes = [
    commit('C1', [], 0, 0),
    commit('C2', ['C1'], 1, 0),
    commit('C3', ['C2'], 2, 0),
    commit('C4', ['C3'], 3, 0),
    commit('F1', ['C2'], 2, 1),
    commit('F2', ['F1'], 3, 1),
    commit('M', ['C4', 'F2'], 4, 0, { label: 'M\nmerge' }),
  ];
  if (!hl) return nodes;
  return nodes.map((n) => (hl.includes(n.id) ? { ...n, hl: true } : { ...n, state: 'dim' }));
};
const refs = [head('M', 'HEAD → main'), branch('feature', 'F2')];

export default scenario(
  {
    id: 'git-log',
    command: 'git log',
    category: 'Inspection',
    summary:
      'Walks the commit graph backwards from one or more starting points and lists what it finds.',
  },
  [
    step(
      'A merged history',
      'git log --oneline --graph --all',
      'M is a merge commit with two parents. Everything below is reachable from HEAD by following parent links.',
      graph(),
      refs
    ),
    step(
      'Default walk',
      'git log',
      'Starting at HEAD, git visits every ancestor — through both parents of the merge — newest first. All 7 commits are listed.',
      graph(['M', 'C4', 'F2', 'C3', 'F1', 'C2', 'C1']),
      refs
    ),
    step(
      'Mainline only',
      'git log --first-parent',
      'At a merge, follow only the first parent. Branch commits F1 and F2 are skipped, giving the story of what landed on main.',
      graph(['M', 'C4', 'C3', 'C2', 'C1']),
      refs
    ),
    step(
      'Range',
      'git log feature..main',
      '"Reachable from main but not from feature". C1 and C2 are excluded because feature already contains them.',
      graph(['M', 'C4', 'C3']),
      refs
    ),
    step(
      'Limit the output',
      'git log -2',
      'Stop after N commits. Combine with --author, --since, --grep or a path (-- file) to filter further.',
      graph(['M', 'C4']),
      refs
    ),
  ]
);
