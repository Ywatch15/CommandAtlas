import { scenario, step, commit, note, head } from '../helpers.js';

const AUTH = {
  Ada: '#38bdf8',
  Linus: '#f472b6',
  Grace: '#fbbf24',
};
const log = [
  ['C1', 'Ada'],
  ['C2', 'Ada'],
  ['C3', 'Linus'],
  ['C4', 'Grace'],
  ['C5', 'Ada'],
  ['C6', 'Linus'],
  ['C7', 'Ada'],
];
const commits = (from = 0) =>
  log.map(([id, a], i) =>
    commit(id, i ? [`C${i}`] : [], i, 0, {
      color: AUTH[a],
      label: `${id}\n${a}`,
      ...(i < from ? { state: 'dim' } : {}),
    })
  );
const authors = (from, sized, o = {}) => {
  const groups = {};
  log.slice(from).forEach(([id, a]) => (groups[a] = [...(groups[a] || []), id]));
  const pos = { Ada: 2, Grace: 3.5, Linus: 5 };
  return Object.entries(groups).map(([a, ids]) =>
    note(`au-${a}`, ids, pos[a], 0, -1, {
      color: AUTH[a],
      label: sized ? `${ids.length}  ${a}` : a,
      size: sized ? 0.7 + ids.length * 0.2 : 1,
      ...o,
    })
  );
};
const refs = [head('C7', 'HEAD → main')];

export default scenario(
  {
    id: 'git-shortlog',
    command: 'git shortlog',
    category: 'Inspection',
    summary: 'Groups commits by author — the basis for release notes and contributor statistics.',
    layers: { '-1': 'authors (grouped output)' },
  },
  [
    step(
      'Commits by different people',
      'git log --format="%h %an"',
      'Seven commits by three authors. Colors show who wrote what, but the log is chronological, so authors are interleaved.',
      commits(),
      refs
    ),
    step(
      'Group by author',
      'git shortlog',
      'Commits are collected under each author name (arrows), keeping chronological order inside each group.',
      [...commits(), ...authors(0, false, { hl: true })],
      refs
    ),
    step(
      'Count and sort',
      'git shortlog -sn',
      '-s prints only the commit count, -n sorts by it. Node size reflects the count: Ada 4, Linus 2, Grace 1.',
      [...commits(), ...authors(0, true)],
      refs
    ),
    step(
      'Restrict a range',
      'git shortlog -sn C4..HEAD',
      'Any revision range works. Only C5–C7 are counted, so Grace drops out entirely.',
      [...commits(4), ...authors(4, true)],
      refs
    ),
  ]
);
