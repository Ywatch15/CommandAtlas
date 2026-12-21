import { scenario, step, commit, note, head, remoteRef } from '../helpers.js';

const base = [commit('C1', [], 0, 0), commit('C2', ['C1'], 1, 0), commit('C3', ['C2'], 2, 0)];
const H = head('C3', 'HEAD → main');
const origin = (name = 'origin', o = {}) =>
  note('origin', [], 0.4, 0, 1, {
    label: `${name}\ngithub.com/ada/app.git`,
    color: '#2dd4bf',
    ...o,
  });
const upstream = (o = {}) =>
  note('upstream', [], 3, 0, 1, {
    label: 'upstream\ngithub.com/acme/app.git',
    color: '#a78bfa',
    ...o,
  });

export default scenario(
  {
    id: 'git-remote',
    command: 'git remote',
    category: 'Setup & config',
    summary:
      'Manages the named bookmarks (URL + refspec) that point to other copies of your repository.',
    layers: { 1: 'remote configuration' },
  },
  [
    step(
      'No remotes yet',
      'git remote -v',
      'The repository has history but is not connected to anything. The command prints nothing.',
      base,
      [H]
    ),
    step(
      'Add origin',
      'git remote add origin https://github.com/ada/app.git',
      'A remote is just a name and a URL stored in .git/config. Nothing is downloaded yet, no network access is needed.',
      [...base, origin({ hl: true })],
      [H]
    ),
    step(
      'Add a second remote',
      'git remote add upstream https://github.com/acme/app.git',
      'A repo can talk to many remotes — typical when working from a fork: origin is your fork, upstream is the original project.',
      [...base, origin(), upstream({ hl: true })],
      [H]
    ),
    step(
      'Fetch them all',
      'git fetch --all',
      'Each remote gets its own namespace of remote-tracking branches: origin/main and upstream/main.',
      [
        ...base,
        origin('origin', { links: [{ to: 'C3', label: 'fetch' }] }),
        upstream({ links: [{ to: 'C3', label: 'fetch' }] }),
      ],
      [H, remoteRef('origin/main', 'C3'), remoteRef('upstream/main', 'C3')]
    ),
    step(
      'Rename',
      'git remote rename origin github',
      'The remote and all of its remote-tracking branches are renamed in one go.',
      [...base, origin('github', { hl: true }), upstream()],
      [H, remoteRef('github/main', 'C3', 'origin/main'), remoteRef('upstream/main', 'C3')]
    ),
    step(
      'Remove',
      'git remote remove upstream',
      'The remote entry and every upstream/* tracking branch are deleted. Your own commits are untouched.',
      [...base, origin('github')],
      [H, remoteRef('github/main', 'C3', 'origin/main')]
    ),
  ]
);
