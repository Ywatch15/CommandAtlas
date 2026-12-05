---
slug: how-merge-feature-into-main
question: "How do I combine the finished work from my feature branch into main?"
alsoAsked:
  - "merge branch into main git"
  - "bring feature branch changes into main"
  - "combine two git branches together"
  - "pull changes from my branch into master"
  - "how to finish a feature branch in git"
  - "apply branch commits to main"
  - "git merge feature to main step by step"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-switch, git-merge, git-pull, git-status ]
relatedTasks: [ how-create-and-switch-branch, how-switch-to-existing-branch, how-undo-last-git-commit ]
status: draft
---

## Short answer
Switch to `main`, update it from the remote, and run `git merge <feature-branch>` to bring your feature commits into `main`.

```bash
git switch main && git merge feat/user-login
```

## Platforms

### Any shell

#### Steps
1. Switch to the receiving branch (`main`):
   ```bash
   git switch main
   ```
   > Moves `HEAD` and your working directory to `main` and prints `Switched to branch 'main'`.

2. Update `main` with the latest remote commits before merging:
   ```bash
   git pull --ff-only
   ```
   > Fast-forwards `main` to match `origin/main`, or aborts if `main` has diverged locally.

3. Merge your feature branch into `main`:
   ```bash
   git merge feat/user-login
   ```
   > Either fast-forwards `main` or creates a merge commit, printing the changed files and insertion/deletion summary.

4. Verify the repository state before pushing:
   ```bash
   git status
   ```
   > Confirms `On branch main` with a clean working tree and shows how many commits `main` is ahead of `origin/main`.

#### Variations
- Always create an explicit merge commit even when fast-forward is possible (preserves feature history grouping): `git merge --no-ff feat/user-login`
- Only allow a clean fast-forward merge and abort otherwise: `git merge --ff-only feat/user-login`
- Combine all feature changes into your staging area as a single uncommitted change without creating a merge commit: `git merge --squash feat/user-login`
- Abort an in-progress merge if you hit conflicts you are not ready to resolve: `git merge --abort`

## How it works
`git merge` always integrates the named source branch into whichever branch is currently checked out. If `main` has no new commits since the feature branched off, Git performs a fast-forward by moving the `main` pointer forward; if both branches have new commits, Git runs a three-way merge using their common ancestor and records a merge commit with two parents.

## Common mistakes
- Running `git merge main` while still on `feat/user-login`, which merges `main` into your feature branch instead of the other way around; verify you are on `main` first with `git status`.
- Merging with uncommitted local edits in your working tree, which makes conflict resolution hard to untangle; commit or stash local changes before merging.
- Pushing immediately after a merge conflict without reviewing resolved files; run `git diff HEAD~1` or your test suite before `git push`.

## See also
- [git-merge](/command/git-merge)
- [git-switch](/command/git-switch)
- [How do I move over to another existing branch?](/how/how-switch-to-existing-branch)
- [How do I undo the last Git commit?](/how/how-undo-last-git-commit)
