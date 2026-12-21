import { scenario, step, commit, head, ref } from '../helpers.js';

const N = 8;
// o: { C1: {state:'good'}, ... }
const line = (o = {}) =>
  Array.from({ length: N }, (_, i) =>
    commit(`C${i + 1}`, i ? [`C${i}`] : [], i, 0, o[`C${i + 1}`] || {})
  );

export default scenario(
  {
    id: 'git-bisect',
    command: 'git bisect',
    category: 'Inspection',
    summary: 'Binary-searches history to find the exact commit that introduced a bug.',
  },
  [
    step(
      'Define the range',
      'git bisect start C8 C1',
      'C8 is known to be broken (bad) and C1 is known to work (good). The culprit hides somewhere between them.',
      line({ C1: { state: 'good' }, C8: { state: 'bad' } }),
      [head('C8', 'HEAD → main'), ref('bad', 'C8', 'info', 'rb'), ref('good', 'C1', 'info', 'rg')]
    ),
    step(
      'Check out the midpoint',
      '(git checks out C4)',
      'Git picks the commit halfway through the suspect range. 6 commits left to consider → only ~3 tests needed.',
      line({ C1: { state: 'good' }, C8: { state: 'bad' }, C4: { state: 'test' } }),
      [head('C4', 'HEAD (bisecting)')]
    ),
    step(
      'C4 works',
      'git bisect good',
      'The bug is not in C4, so C1–C4 are all cleared. The range halves; git jumps to C6.',
      line({
        C1: { state: 'dim' },
        C2: { state: 'dim' },
        C3: { state: 'dim' },
        C4: { state: 'good' },
        C6: { state: 'test' },
        C8: { state: 'bad' },
      }),
      [head('C6', 'HEAD (bisecting)')]
    ),
    step(
      'C6 is broken',
      'git bisect bad',
      'The bug already exists at C6, so C7 and C8 are not the culprit. Only C5 and C6 remain; git tests C5.',
      line({
        C1: { state: 'dim' },
        C2: { state: 'dim' },
        C3: { state: 'dim' },
        C4: { state: 'good' },
        C5: { state: 'test' },
        C6: { state: 'bad' },
        C7: { state: 'dim' },
        C8: { state: 'dim' },
      }),
      [head('C5', 'HEAD (bisecting)')]
    ),
    step(
      'Culprit found',
      'git bisect bad',
      'C5 is bad and its parent C4 is good, so C5 is the first bad commit. Three tests instead of eight.',
      line({
        C1: { state: 'dim' },
        C2: { state: 'dim' },
        C3: { state: 'dim' },
        C4: { state: 'good' },
        C5: { state: 'bad', hl: true },
        C6: { state: 'dim' },
        C7: { state: 'dim' },
        C8: { state: 'dim' },
      }),
      [head('C5', 'HEAD'), ref('first bad commit', 'C5', 'tag', 'fbc')]
    ),
    step(
      'Done — reset',
      'git bisect reset',
      'The bisect refs are removed and HEAD returns to the branch you started on.',
      line(),
      [head('C8', 'HEAD → main')]
    ),
  ]
);
