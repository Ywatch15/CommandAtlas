import { scenario, step, commit, head, branch, tag } from '../helpers.js';

const graph = () => [
  commit('C1', [], 0, 0),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0),
  commit('F1', ['C2'], 2, 1),
  commit('F2', ['F1'], 3, 1),
];

// Branch pills are hidden for the branch HEAD is attached to (HEAD pill replaces them).
const refs = (current, headAt, branches) => {
  const out = Object.entries(branches)
    .filter(([name]) => name !== current)
    .map(([name, at]) => branch(name, at));
  out.push(tag('v1.0', 'C1'));
  out.push(head(headAt, current ? `HEAD → ${current}` : 'HEAD (detached)'));
  return out;
};

export default scenario(
  {
    id: 'git-switch',
    command: 'git switch',
    category: 'Branches & merging',
    summary:
      'A focused replacement for “git checkout <branch>”: changes branches only, never files.',
  },
  [
    step(
      'On main',
      'git branch',
      "main is checked out. switch is safer than checkout because it can only move between branches — it can't overwrite individual files.",
      graph(),
      refs('main', 'C3', { main: 'C3', feature: 'F2' })
    ),
    step(
      'Change branch',
      'git switch feature',
      'HEAD is re-attached to feature and the working tree is updated. Git refuses if uncommitted changes would be overwritten.',
      graph(),
      refs('feature', 'F2', { main: 'C3', feature: 'F2' })
    ),
    step(
      'Create and switch',
      'git switch -c hotfix C2',
      '-c creates the branch (here at C2, the optional start point) and switches to it in a single step.',
      graph(),
      refs('hotfix', 'C2', { main: 'C3', feature: 'F2', hotfix: 'C2' })
    ),
    step(
      'Detached HEAD, explicitly',
      'git switch --detach v1.0',
      'Looking at old code is explicit: --detach is required to land on a tag or commit, so detached HEAD never happens by accident.',
      graph(),
      refs(null, 'C1', { main: 'C3', feature: 'F2', hotfix: 'C2' })
    ),
    step(
      'Go back',
      'git switch -',
      'A lone dash means "the previous branch" — here, back to hotfix.',
      graph(),
      refs('hotfix', 'C2', { main: 'C3', feature: 'F2', hotfix: 'C2' })
    ),
  ]
);
