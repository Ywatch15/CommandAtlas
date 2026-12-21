import { scenario, step, commit, note, head } from '../helpers.js';

const colors = { C1: '#38bdf8', C2: '#f472b6', C3: '#fbbf24', C4: '#34d399' };
const gray = '#94a3b8';

const commits = (dim = []) =>
  [
    commit('C1', [], 0, 0, { color: colors.C1, msg: 'Ada: initial version' }),
    commit('C2', ['C1'], 1, 0, { color: colors.C2, msg: 'Linus: reformat code' }),
    commit('C3', ['C2'], 2, 0, { color: colors.C3, msg: 'Grace: add retry logic' }),
    commit('C4', ['C3'], 3, 0, { color: colors.C4, msg: 'Ada: fix typo' }),
  ].map((c) => (dim.includes(c.id) ? { ...c, state: 'dim' } : c));

const code = ['import x', 'function run() {', '  try {', '    retry(x)', '  } catch {}'];
const lines = (map, o = {}) =>
  code.map((txt, i) => {
    const id = `L${i + 1}`;
    const c = map[id];
    return note(id, c ? [c] : [], i, 0, -1, {
      label: `${id}  ${txt}`.slice(0, 22),
      color: c ? colors[c] : gray,
      ...(o[id] || {}),
    });
  });

const refs = [head('C4', 'HEAD → main')];
const blame = { L1: 'C1', L2: 'C3', L3: 'C2', L4: 'C2', L5: 'C4' };

export default scenario(
  {
    id: 'git-blame',
    command: 'git blame',
    category: 'Inspection',
    summary: 'For every line of a file, shows the commit that last changed it.',
    layers: { '-1': 'app.js · lines' },
  },
  [
    step(
      'A file, five lines',
      'cat app.js',
      'Each line was written at some point in history, but nothing tells you where from. The lines are unattributed.',
      [...commits(), ...lines({})],
      refs
    ),
    step(
      'Attribute every line',
      'git blame app.js',
      'Git walks history backwards per line and links each one to the commit that introduced its current content. Colors show the owning commit.',
      [
        ...commits(),
        ...lines(blame, {
          L1: { hl: true },
          L2: { hl: true },
          L3: { hl: true },
          L4: { hl: true },
          L5: { hl: true },
        }),
      ],
      refs
    ),
    step(
      'Limit to a range',
      'git blame -L 2,4 app.js',
      'Only lines 2–4 are reported; the rest of the file is ignored.',
      [
        ...commits(),
        ...lines(blame, {
          L1: { state: 'dim' },
          L5: { state: 'dim' },
          L2: { hl: true },
          L3: { hl: true },
          L4: { hl: true },
        }),
      ],
      refs
    ),
    step(
      'Skip noisy commits',
      'git blame --ignore-rev C2 app.js',
      'C2 only reformatted the code. Ignoring it, git blames L3 and L4 on the commits before the reformat — the real authors.',
      [
        ...commits(['C2']),
        ...lines({ ...blame, L3: 'C1', L4: 'C1' }, { L3: { hl: true }, L4: { hl: true } }),
      ],
      refs
    ),
  ]
);
