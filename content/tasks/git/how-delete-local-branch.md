---
slug: how-delete-local-branch
question: How do I safely delete a merged branch, and how do I force-delete one I am abandoning?
alsoAsked:
  - remove local git branch after merge
  - git branch -d vs -D
  - delete old feature branch locally
  - force delete unmerged git branch
  - clean up local git branches
  - git cannot delete checked out branch
  - how to erase an abandoned branch on my computer
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-branch, git-switch, git-log, git-reflog ]
relatedTasks: [ how-delete-remote-branch, how-list-all-branches, how-merge-feature-into-main ]
status: draft
---

## Short answer
Switch off the branch first, then run `git branch -d <branch>` for a safe delete of a merged branch or `git branch -D <branch>` to force-delete an unmerged branch.

```bash
git branch -d feat/user-login
```

## Platforms

### Any shell

#### Steps
1. Switch to `main` (or another branch) because Git refuses to delete the branch you are currently on:
   ```bash
   git switch main
   ```
   > Moves `HEAD` to `main` and prints `Switched to branch 'main'`.

2. Check whether the target branch is already merged into your current branch:
   ```bash
   git branch --merged
   ```
   > Lists local branches whose commits are already reachable from `main` and therefore safe to delete with `-d`.

3. Delete the merged branch safely:
   ```bash
   git branch -d feat/user-login
   ```
   > Deletes the branch pointer and prints `Deleted branch feat/user-login (was 8f3a1c2)`, or aborts with an error if unmerged commits remain.

4. If you are intentionally abandoning an unmerged branch, preview its unmerged commits first and then force-delete it:
   ```bash
   git log main..exp/old-idea --oneline && git branch -D exp/old-idea
   ```
   > Prints every commit unique to `exp/old-idea` so you confirm nothing needed is lost, then force-deletes the branch pointer and prints its last commit hash.

#### Variations
- List local branches that still have unmerged commits before cleaning up: `git branch --no-merged`
- Delete several merged local branches in a single command: `git branch -d feat/nav feat/footer fix/typo`
- Recreate a branch immediately if you force-deleted it by mistake using the hash Git printed: `git branch exp/old-idea <printed-commit-hash>`

## How it works
`git branch -d` checks that the branch's tip commit is merged into its upstream branch or `HEAD` before removing `.git/refs/heads/<branch>`. `git branch -D` (shorthand for `--delete --force`) skips that reachability check and removes the reference immediately, leaving its commits unreachable until garbage collection.

## Common mistakes
- Running `git branch -D` by habit on every branch—**warning:** `-D` bypasses the unmerged-work safety check and hides commits that were never merged or pushed. Preview unique commits with `git log main..<branch> --oneline` first, and default to lowercase `-d`.
- Trying to delete the branch you currently have checked out, which fails with `error: Cannot delete branch '...' used by worktree`; run `git switch main` first.
- Expecting `git branch -d` to also delete the branch on GitHub; it only removes the local branch, whereas remote branches require `git push origin --delete <branch>`.
- Seeing `git branch -d` refuse to delete a squash-merged PR branch because Git sees a different commit hash on `main`; verify the PR is merged in `git log main` before using `git branch -D`.

## See also
- [git-branch](/command/git-branch)
- [git-switch](/command/git-switch)
- [How do I delete an old branch from GitHub after my pull request is merged?](/how/how-delete-remote-branch)
