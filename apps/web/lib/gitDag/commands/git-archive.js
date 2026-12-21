import { scenario, step, commit, note, head, tag } from '../helpers.js';

const line = [
  commit('C1', [], 0, 0, { msg: 'initial commit' }),
  commit('C2', ['C1'], 1, 0),
  commit('C3', ['C2'], 2, 0, { msg: 'release 1.0' }),
  commit('C4', ['C3'], 3, 0),
];
const dim = (ids) => line.map((c) => (ids.includes(c.id) ? { ...c, state: 'dim' } : c));
const refs = [tag('v1.0', 'C3'), head('C4', 'HEAD → main')];

export default scenario(
  {
    id: 'git-archive',
    command: 'git archive',
    category: 'Export',
    summary: 'Packs the tree of any commit or tag into a tar/zip — without the .git directory.',
    layers: { 1: 'artifacts (outside the repo)' },
  },
  [
    step(
      'Pick a tree-ish',
      'git tag --list',
      'archive works on a tree-ish: a commit, tag or branch. Here v1.0 points at C3 while main has moved on to C4.',
      line,
      refs
    ),
    step(
      'Select the snapshot',
      'git archive --format=zip --prefix=app-1.0/ v1.0',
      'Only the tree stored in C3 is read. History, the index and untracked files are never touched.',
      line.map((c) => (c.id === 'C3' ? { ...c, hl: true } : c)),
      refs
    ),
    step(
      'Write the zip',
      '… -o app-1.0.zip',
      'The files of C3 are streamed into app-1.0.zip, prefixed with app-1.0/. No .git folder, so it is perfect for releases.',
      [
        ...dim(['C1', 'C2', 'C4']).map((c) => (c.id === 'C3' ? { ...c, hl: true } : c)),
        note('zip', ['C3'], 2, 0, 1, {
          from: 'C3',
          label: 'app-1.0.zip',
          msg: 'Snapshot of v1.0, no history',
        }),
      ],
      refs
    ),
    step(
      'Stream to tar',
      'git archive HEAD | tar -x -C /tmp/export',
      'Archives can be piped. This exports the latest tree (C4) straight into a directory — a clean export with no repository metadata.',
      [
        ...line,
        note('zip', ['C3'], 2, 0, 1, { label: 'app-1.0.zip' }),
        note('export', ['C4'], 3, 0, 1, { from: 'C4', label: '/tmp/export/', hl: true }),
      ],
      refs
    ),
  ]
);
