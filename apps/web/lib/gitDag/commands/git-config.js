import { scenario, step, note } from '../helpers.js';

const system = (o = {}) =>
  note('system', [], 0, 0, 3, {
    label: '/etc/gitconfig\ncore.autocrlf=input',
    color: '#94a3b8',
    ...o,
  });
const global = (extra = '', o = {}) =>
  note('global', ['system'], 0, 0, 2, {
    label: `~/.gitconfig\nuser.name=Ada${extra}`,
    color: '#a78bfa',
    ...o,
  });
const local = (o = {}) =>
  note('local', ['global'], 0, 0, 1, {
    label: '.git/config\nuser.email=ada@work.dev',
    color: '#38bdf8',
    ...o,
  });
const wt = (o = {}) =>
  note('wt', ['local'], 0, 0, 0, {
    label: '.git/config.worktree\ncore.sparseCheckout=true',
    color: '#fbbf24',
    ...o,
  });
const effective = (o = {}) =>
  note('eff', ['wt'], 0, 0, -1, {
    label:
      'effective config\nuser.name=Ada · user.email=ada@work.dev\nalias.st=status · core.autocrlf=input',
    color: '#4ade80',
    ...o,
  });

export default scenario(
  {
    id: 'git-config',
    command: 'git config',
    category: 'Setup & config',
    summary: 'Reads and writes settings across four scopes; the most specific scope wins.',
    layers: {
      3: 'system  --system',
      2: 'global  --global',
      1: 'local  --local (default)',
      0: 'worktree  --worktree',
      '-1': 'effective result',
    },
  },
  [
    step(
      'Two scopes already exist',
      'git config --list --show-origin',
      'system settings apply to every user on the machine; global settings to your user account. Each scope inherits from the one above (arrows).',
      [system(), global()]
    ),
    step(
      'Write to the repo',
      'git config user.email ada@work.dev',
      'Without a scope flag, git writes to .git/config — the local scope. It overrides global and system for this repository only.',
      [system(), global(), local({ hl: true })]
    ),
    step(
      'Write globally',
      'git config --global alias.st status',
      'A global alias is stored in ~/.gitconfig and is available in every repository you own.',
      [system(), global('\nalias.st=status', { hl: true }), local()]
    ),
    step(
      'Per-worktree setting',
      'git config --worktree core.sparseCheckout true',
      'With extensions.worktreeConfig enabled, a value can be limited to a single linked worktree. This is the most specific scope.',
      [system(), global('\nalias.st=status'), local(), wt({ hl: true })]
    ),
    step(
      'Resolve',
      'git config --get user.email',
      'Git reads all scopes from most general to most specific, so later (lower) scopes override earlier ones. The bottom node is what git actually uses.',
      [system(), global('\nalias.st=status'), local(), wt(), effective({ hl: true })]
    ),
  ]
);
