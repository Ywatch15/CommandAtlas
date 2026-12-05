---
slug: how-prune-deleted-remote-branches
question: Branches deleted on GitHub still clutter my local remote-tracking list—how do I clean them out?
alsoAsked:
  - remove stale origin branches in git
  - git fetch prune deleted remote branches
  - clean up old remote tracking branches git
  - git branch -r still shows deleted github branches
  - sync deleted branches from origin
  - git remote prune origin dry run
  - remove gone branches from local git
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-fetch, git-remote, git-branch ]
relatedTasks: [ how-delete-remote-branch, how-delete-local-branch, how-list-all-branches, how-fetch-updates-without-merging ]
status: draft
---

## Short answer
Preview stale references with `git remote prune origin --dry-run`, then run `git fetch --prune` to remove every local `origin/*` tracking ref whose branch no longer exists on the remote.

```bash
git fetch --prune
```

## Platforms

### Any shell

#### Steps
1. Preview which stale remote-tracking branches would be removed without changing anything yet:
   ```bash
   git remote prune origin --dry-run
   ```
   > Lists lines prefixed with `* [would prune] origin/<branch>` for every remote-tracking ref that was deleted on `origin`.

2. Fetch updates and delete all stale remote-tracking references:
   ```bash
   git fetch --prune
   ```
   > Downloads current remote updates and prints `- [deleted] (none) -> origin/<branch>` for each pruned ref.

3. Check which local branches were tracking those deleted remote branches:
   ```bash
   git branch -vv
   ```
   > Displays `[origin/<branch>: gone]` beside any local branch whose upstream was deleted on GitHub so you can review and safely delete merged ones with `git branch -d`.

#### Variations
- Prune across every configured remote (`origin`, `upstream`, etc.) at once: `git fetch --all --prune`
- Prune stale refs for `origin` without downloading new commits: `git remote prune origin`
- Also prune local tags that no longer exist on the remote (use with care if you keep local-only tags): `git fetch --prune --prune-tags`

## How it works
Your local repository caches remote branch pointers under `.git/refs/remotes/origin/`. Plain `git fetch` adds and updates refs, but leaves old refs behind when branches are deleted on the server. Passing `--prune` (`-p`) removes any local `origin/*` ref that no longer exists on the remote without deleting your own local branches under `refs/heads/`.

## Common mistakes
- Assuming `git fetch --prune` deletes your local branches; it only removes read-only remote-tracking refs (`origin/*`). Your local branches stay intact until you check `git branch -vv` and remove merged ones with `git branch -d <branch>`.
- Running `git fetch --prune --prune-tags` when you have unpublished local tags—**warning:** `--prune-tags` deletes local tags that do not exist on the remote server. Omit `--prune-tags` unless you want local tags synchronized strictly to the remote.
- Blindly piping `: gone]` branches from `git branch -vv` into `git branch -D`—**warning:** `-D` force-deletes unmerged work. Always review `git branch -vv` and use lowercase `git branch -d` first so Git refuses to delete unmerged commits.

## See also
- [git-fetch](/command/git-fetch)
- [git-remote](/command/git-remote)
- [git-branch](/command/git-branch)
- [How do I delete an old branch from GitHub after my pull request is merged?](/how/how-delete-remote-branch)
- [How do I safely delete a merged branch, and how do I force-delete one I am abandoning?](/how/how-delete-local-branch)
