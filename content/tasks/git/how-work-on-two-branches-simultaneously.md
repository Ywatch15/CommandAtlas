---
slug: how-work-on-two-branches-simultaneously
question: How do I check out a second branch in a separate directory to test a hotfix without stashing my current work?
alsoAsked:
  - work on two git branches at the same time
  - checkout another branch in a new folder without cloning again
  - git worktree add hotfix branch
  - keep current branch open while reviewing a PR in git
  - avoid stashing when switching branches urgently
  - list and remove git worktrees cleanly
  - multiple working directories for one git repository
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-worktree, git-branch, git-status ]
relatedTasks: [ how-switch-to-existing-branch, how-delete-local-branch ]
status: draft
---

## Short answer
Run `git worktree add <path> <branch>` to check out a second branch in a sibling folder while leaving your current working directory and uncommitted edits untouched.

```bash
git worktree add ../my-repo-hotfix -b hotfix/login main
```

## Platforms

### Any shell

#### Steps
1. Create a linked worktree in a sibling directory outside your current repository folder:
   ```bash
   git worktree add ../my-repo-hotfix -b hotfix/login main
   ```
   > Creates `../my-repo-hotfix`, checks out a new branch `hotfix/login` starting from `main`, and prints `Preparing worktree (new branch 'hotfix/login')` without touching your original folder.

2. List all active worktrees to verify both directories and their checked-out branches:
   ```bash
   git worktree list
   ```
   > Prints your main working tree first, followed by `../my-repo-hotfix` with its commit hash and `[hotfix/login]`.

3. Open `../my-repo-hotfix` in a second terminal or editor window to fix, test, commit, and push, then verify it has no leftover changes before cleaning up:
   ```bash
   git -C ../my-repo-hotfix status
   ```
   > Confirms `nothing to commit, working tree clean` inside the linked worktree.

4. Remove the linked worktree cleanly once your hotfix is finished:
   ```bash
   git worktree remove ../my-repo-hotfix
   ```
   > Deletes the `../my-repo-hotfix` directory and unregisters its metadata in `.git/worktrees/`, leaving the `hotfix/login` branch intact in Git.

#### Variations
- Check out an existing branch into a new worktree directory: `git worktree add ../my-repo-review feat/pr-42`
- Check out a commit or tag in detached `HEAD` mode (for example, to benchmark an older release without creating a branch): `git worktree add --detach ../my-repo-v1 v1.0.0`
- Preview stale worktree metadata if you deleted a worktree directory manually before pruning it: `git worktree prune --dry-run --verbose && git worktree prune`
- Lock a worktree stored on a removable or network drive so Git never auto-prunes its metadata: `git worktree lock --reason "external drive" ../my-repo-hotfix`

## How it works
A repository normally has one working directory paired with `.git`. `git worktree add` creates an additional linked working tree with its own `HEAD`, staging index, and working files while sharing the exact same `.git` object database, branches, stashes, and remotes as the main repository—so commits made in one directory are immediately visible in the other.

## Common mistakes
- Creating a linked worktree *inside* the main repository folder (such as `./hotfix`), which shows up as a massive untracked directory in `git status`; always place worktrees in a sibling path like `../my-repo-hotfix`.
- Trying to check out the same branch in two worktrees simultaneously, which Git rejects with `fatal: '...' is already used by worktree`; use a separate branch or `--detach` for inspection.
- Running `git worktree remove --force <path>` without checking `git -C <path> status` first—**warning:** `--force` permanently deletes uncommitted edits and untracked files inside that worktree. Check status and commit or move needed files before forcing removal.
- Deleting a worktree folder with `rm -rf` or a file manager instead of `git worktree remove`, which leaves stale entries in `.git/worktrees/` and blocks checking out that branch elsewhere; run `git worktree prune --dry-run` followed by `git worktree prune` to clean up stale records.

## See also
- [git-worktree](/command/git-worktree)
- [git-branch](/command/git-branch)
- [How do I move over to another existing branch?](/how/how-switch-to-existing-branch)
