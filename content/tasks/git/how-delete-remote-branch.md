---
slug: how-delete-remote-branch
question: How do I delete an old branch from GitHub after my pull request is merged?
alsoAsked:
  - remove branch from remote origin git
  - git push origin delete branch
  - delete merged branch on github from terminal
  - clean up remote branches in git
  - how to remove a branch from origin server
  - git delete branch remotely and locally
  - erase remote feature branch after PR merge
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-push, git-fetch, git-branch ]
relatedTasks: [ how-delete-local-branch, how-list-all-branches, how-rename-local-branch ]
status: draft
---

## Short answer
Preview the deletion with `--dry-run`, then run `git push origin --delete <branch-name>` to remove the branch from the remote repository.

```bash
git push origin --delete feat/user-login
```

## Platforms

### Any shell

#### Steps
1. List remote-tracking branches to confirm the exact branch name on `origin`:
   ```bash
   git branch -r
   ```
   > Lists all remote-tracking refs such as `origin/feat/user-login`.

2. Preview the remote deletion without modifying the server:
   ```bash
   git push --dry-run origin --delete feat/user-login
   ```
   > Simulates the deletion and prints `- [deleted] feat/user-login` if the ref exists and you have permission.

3. Delete the branch on `origin`:
   ```bash
   git push origin --delete feat/user-login
   ```
   > Removes the branch reference on the remote server and prints `- [deleted] feat/user-login`.

4. Prune stale remote-tracking references locally so your branch list stays clean:
   ```bash
   git fetch --prune
   ```
   > Removes any leftover `origin/*` tracking refs for branches that no longer exist on the remote.

#### Variations
- Use the shorter refspec syntax (empty source before the colon): `git push origin :feat/user-login`
- Delete multiple merged remote branches in one command: `git push origin --delete feat/nav feat/footer`
- Delete the matching local branch right afterward if you no longer need it: `git branch -d feat/user-login`

## How it works
`git push origin --delete <branch>` sends a ref-deletion request to the remote repository, removing `refs/heads/<branch>` on the server and also removing your local `origin/<branch>` tracking ref. It does not delete your local branch or erase commits that were already merged into `main`.

## Common mistakes
- Deleting a remote branch without previewing the exact name first—**warning:** deleting an unmerged remote branch removes the shared reference for your whole team. Verify the branch is merged and run `git push --dry-run origin --delete <branch>` first.
- Prefixing the branch name with `origin/` (running `git push origin --delete origin/feat/login`), which fails with `error: unable to delete 'origin/feat/login': remote ref does not exist`; omit the `origin/` prefix.
- Expecting teammates' local repositories to remove `origin/<branch>` automatically; each teammate must run `git fetch --prune` to clear their stale remote-tracking reference.

## See also
- [git-push](/command/git-push)
- [git-fetch](/command/git-fetch)
- [How do I safely delete a merged branch, and how do I force-delete one I am abandoning?](/how/how-delete-local-branch)
