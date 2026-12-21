import gitAdd from './commands/git-add.js';
import gitArchive from './commands/git-archive.js';
import gitBisect from './commands/git-bisect.js';
import gitBlame from './commands/git-blame.js';
import gitBranch from './commands/git-branch.js';
import gitCheckout from './commands/git-checkout.js';
import gitCherryPick from './commands/git-cherry-pick.js';
import gitClean from './commands/git-clean.js';
import gitClone from './commands/git-clone.js';
import gitCommit from './commands/git-commit.js';
import gitConfig from './commands/git-config.js';
import gitDiff from './commands/git-diff.js';
import gitFetch from './commands/git-fetch.js';
import gitInit from './commands/git-init.js';
import gitLog from './commands/git-log.js';
import gitMerge from './commands/git-merge.js';
import gitPull from './commands/git-pull.js';
import gitPush from './commands/git-push.js';
import gitRebase from './commands/git-rebase.js';
import gitReflog from './commands/git-reflog.js';
import gitRemote from './commands/git-remote.js';
import gitReset from './commands/git-reset.js';
import gitRestore from './commands/git-restore.js';
import gitRevert from './commands/git-revert.js';
import gitRm from './commands/git-rm.js';
import gitShortlog from './commands/git-shortlog.js';
import gitShow from './commands/git-show.js';
import gitStash from './commands/git-stash.js';
import gitStatus from './commands/git-status.js';
import gitSubtree from './commands/git-subtree.js';
import gitSwitch from './commands/git-switch.js';
import gitTag from './commands/git-tag.js';
import gitWorktree from './commands/git-worktree.js';

export const GIT_DAG_CATEGORY_ORDER = [
  'Setup & config',
  'Staging & snapshots',
  'Branches & merging',
  'Remotes',
  'Inspection',
  'Undo & cleanup',
  'Export',
];

export const GIT_DAG_COMMANDS = [
  gitAdd,
  gitArchive,
  gitBisect,
  gitBlame,
  gitBranch,
  gitCheckout,
  gitCherryPick,
  gitClean,
  gitClone,
  gitCommit,
  gitConfig,
  gitDiff,
  gitFetch,
  gitInit,
  gitLog,
  gitMerge,
  gitPull,
  gitPush,
  gitRebase,
  gitReflog,
  gitRemote,
  gitReset,
  gitRestore,
  gitRevert,
  gitRm,
  gitShortlog,
  gitShow,
  gitStash,
  gitStatus,
  gitSubtree,
  gitSwitch,
  gitTag,
  gitWorktree,
].sort((a, b) => a.id.localeCompare(b.id));
