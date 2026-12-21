import { scenario, step, commit, remoteCommit, head, branch } from '../helpers.js';

const main = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const lib = (n = 2) => [
  remoteCommit('Lb1', [], 0, 1, { label: 'lib 1' }),
  remoteCommit('Lb2', ['Lb1'], 1, 1, { label: 'lib 2' }),
  ...(n > 2 ? [remoteCommit('Lb3', ['Lb2'], 2, 1, { label: 'lib 3' })] : []),
];
const SQ = (o = {}) => commit('Sq', [], 3, 1, { label: 'Squash\nlib 2', ...o });
const M = (o = {}) => commit('M', ['C3', 'Sq'], 4, 0, { label: 'M\nsubtree add', ...o });
const SQ2 = (o = {}) => commit('Sq2', ['Sq'], 5, 1, { label: 'Squash\nlib 3', ...o });
const M2 = (o = {}) => commit('M2', ['M', 'Sq2'], 6, 0, { label: 'M2\nsubtree pull', ...o });
const E1 = (o = {}) => commit('E1', ['M2'], 7, 0, { label: 'E1\nfix in lib', ...o });
const libBranch = (at) => branch('lib/main', at, 'libmain');

export default scenario(
  {
    id: 'git-subtree',
    command: 'git subtree',
    category: 'Remotes',
    summary:
      'Embeds another repository inside a sub-directory of yours — no submodules or extra checkout step.',
    layers: { 1: 'external repository (lib)' },
  },
  [
    step(
      'Two independent repos',
      'git remote add lib https://github.com/acme/lib.git',
      'Your project (bottom) and a library repo (top) have unrelated histories. You want the library inside vendor/lib/.',
      [...main, ...lib()],
      [head('C3', 'HEAD → main'), libBranch('Lb2')]
    ),
    step(
      'Add the subtree',
      'git subtree add --prefix=vendor/lib lib main --squash',
      'The library’s files land in vendor/lib/. --squash collapses its history into one commit Sq, which is joined into your history by a merge commit M.',
      [...main, ...lib(), SQ({ from: 'Lb2', hl: true }), M({ hl: true })],
      [head('M', 'HEAD → main'), libBranch('Lb2')]
    ),
    step(
      'Pull upstream changes',
      'git subtree pull --prefix=vendor/lib lib main --squash',
      'The library released lib 3. Another squashed snapshot Sq2 is created and merged in as M2. vendor/lib/ now holds the new version.',
      [...main, ...lib(3), SQ(), M(), SQ2({ from: 'Lb3', hl: true }), M2({ hl: true })],
      [head('M2', 'HEAD → main'), libBranch('Lb3')]
    ),
    step(
      'Contribute back',
      'git subtree push --prefix=vendor/lib lib fix-login',
      'You fixed a bug in vendor/lib/ (E1). Push extracts only the commits touching that folder into a standalone commit Lb4 on top of the library history and pushes it.',
      [
        ...main,
        ...lib(3),
        remoteCommit('Lb4', ['Lb3'], 3, 1, { label: 'Lb4\nsplit from E1', from: 'E1', hl: true }),
        SQ(),
        M(),
        SQ2(),
        M2(),
        E1(),
      ],
      [head('E1', 'HEAD → main'), libBranch('Lb3'), branch('fix-login', 'Lb4')]
    ),
  ]
);
