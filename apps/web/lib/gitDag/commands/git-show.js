import { scenario, step, commit, note, head, tag } from '../helpers.js';

const g = (hl = []) =>
  [
    commit('C1', [], 0, 0),
    commit('C2', ['C1'], 1, 0),
    commit('C3', ['C2'], 2, 0),
    commit('C4', ['C3'], 3, 0),
  ].map((c) => (hl.includes(c.id) ? { ...c, hl: true } : c));
const H = head('C4', 'HEAD → main');

export default scenario(
  {
    id: 'git-show',
    command: 'git show',
    category: 'Inspection',
    summary:
      'Pretty-prints any git object: a commit with its diff, a tag, a tree or a file at a revision.',
    layers: { 1: 'tag objects', '-1': 'what git show prints' },
  },
  [
    step(
      'A history',
      'git log --oneline',
      'git show accepts any object name: commits, tags, trees and blobs.',
      g(),
      [H, tag('v1.0', 'C2')]
    ),
    step(
      'Show a commit',
      'git show HEAD',
      'For a commit you get its metadata (author, date, message) and the patch against its parent, one block per changed file.',
      [
        ...g(['C4']),
        note('meta', ['C4'], 2.4, -1.3, -1, {
          from: 'C4',
          label: 'author · date\nmessage',
          color: '#94a3b8',
        }),
        note('d1', ['C4'], 3, 0, -1, { from: 'C4', label: 'diff\napp.js', color: '#34d399' }),
        note('d2', ['C4'], 3.6, 1.3, -1, {
          from: 'C4',
          label: 'diff\nstyle.css',
          color: '#fb923c',
        }),
      ],
      [H, tag('v1.0', 'C2')]
    ),
    step(
      'Show an annotated tag',
      'git show v1.0',
      'An annotated tag is its own object with tagger, date and message. git show prints that, then the commit it points to.',
      [
        ...g(['C2']),
        note('tagobj', ['C2'], 1, 0, 1, {
          from: 'C2',
          label: 'tag object\ntagger · "Release 1.0"',
          color: '#fbbf24',
          hl: true,
        }),
      ],
      [H, tag('v1.0', 'tagobj')]
    ),
    step(
      'Show a file at a revision',
      'git show HEAD~2:app.js',
      'rev:path names a blob. Git prints the content of app.js exactly as it was at C2 — without checking anything out.',
      [
        ...g(['C2']),
        note('blob', ['C2'], 1, 0, -1, {
          from: 'C2',
          label: 'app.js @ C2\n(blob contents)',
          color: '#22d3ee',
          hl: true,
        }),
      ],
      [H, tag('v1.0', 'C2')]
    ),
  ]
);
