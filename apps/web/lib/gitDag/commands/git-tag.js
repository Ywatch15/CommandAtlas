import { scenario, step, commit, note, head, tag } from '../helpers.js';

const g = (n = 4) =>
  Array.from({ length: n }, (_, i) => commit(`C${i + 1}`, i ? [`C${i}`] : [], i, 0));
const tagObj = (o = {}) =>
  note('tagobj', ['C4'], 3, 0, 1, {
    label: 'tag object\nAda · "Release 1.1"',
    color: '#fbbf24',
    ...o,
  });

export default scenario(
  {
    id: 'git-tag',
    command: 'git tag',
    category: 'Branches & merging',
    summary: 'Gives a permanent, human-friendly name to a commit — usually a release.',
    layers: { 1: 'annotated tag objects' },
  },
  [
    step(
      'Unnamed commits',
      'git log --oneline',
      'Commits are identified by hashes. Branches move; for something that should never move — like a release — use a tag.',
      g(),
      [head('C4', 'HEAD → main')]
    ),
    step(
      'Lightweight tag',
      'git tag v1.0 C2',
      'A lightweight tag is just a ref pointing at a commit — like a branch that never moves.',
      g(),
      [head('C4', 'HEAD → main'), tag('v1.0', 'C2')]
    ),
    step(
      'Annotated tag',
      'git tag -a v1.1 -m "Release 1.1"',
      'An annotated tag is a real object with tagger, date, message and optional GPG signature. The ref v1.1 points at that object, which in turn points at the commit. Prefer this for releases.',
      [...g(), tagObj({ from: 'C4', hl: true })],
      [head('C4', 'HEAD → main'), tag('v1.0', 'C2'), tag('v1.1', 'tagobj')]
    ),
    step(
      'Tags stay put',
      'git commit -m "after release"',
      'main advances to C5 but both tags keep pointing at their original commits.',
      [...g(5), tagObj()],
      [head('C5', 'HEAD → main'), tag('v1.0', 'C2'), tag('v1.1', 'tagobj')]
    ),
    step(
      'Delete a tag',
      'git tag -d v1.0',
      'Only the name is removed; C2 itself is untouched. To delete it on a server too: git push origin --delete v1.0.',
      [...g(5), tagObj()],
      [head('C5', 'HEAD → main'), tag('v1.1', 'tagobj')]
    ),
  ]
);
