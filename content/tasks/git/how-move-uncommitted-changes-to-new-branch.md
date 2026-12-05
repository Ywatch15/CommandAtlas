---
slug: how-move-uncommitted-changes-to-new-branch
question: I started editing files on main by mistake—how do I move those uncommitted changes to a fresh branch?
alsoAsked:
  - move unstaged changes from main to new branch
  - edited files on wrong branch before committing
  - transfer uncommitted work to another branch git
  - git stash move changes to new branch
  - started coding on main how to switch to feature branch
  - carry local edits over to a fresh git branch
  - move modified and untracked files to new branch
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-switch, git-stash, git-status ]
relatedTasks: [ how-move-commits-off-main, how-stash-untracked-new-files, how-create-and-switch-branch ]
status: draft
---

## Short answer
If you are branching directly from your current commit on `main`, run `git switch -c <new-branch>` to carry all uncommitted edits straight onto the new branch—or use `git stash push -u` if you need to switch to a different base commit first.

```bash
git switch -c feat/my-changes
```

## Platforms

### Any shell

#### Steps
1. Check your active branch and see which files are modified, staged, or untracked:
   ```bash
   git status
   ```
   > Lists your uncommitted edits and confirms you have not committed them to `main` yet.

2. If your new branch starts from the current commit of `main`, create and switch to it directly:
   ```bash
   git switch -c feat/my-changes
   ```
   > Creates `feat/my-changes` at the same commit while leaving all staged, unstaged, and untracked changes intact in your working directory, leaving `main` completely untouched.

3. If you instead need to pull latest `main` or switch to a different existing branch first, stash everything (including new untracked files), switch, and pop:
   ```bash
   git stash push -u -m "move to feature" && git switch -c feat/my-changes origin/main && git stash pop
   ```
   > Temporarily saves tracked and untracked edits, creates `feat/my-changes` from `origin/main`, and reapplies your edits onto the new branch.

4. Verify your edits now live on the feature branch:
   ```bash
   git status
   ```
   > Shows `On branch feat/my-changes` with all of your modified and new files ready to commit.

#### Variations
- Move an existing stash directly onto a freshly created branch in one step: `git stash branch feat/my-changes "stash@{0}"`
- Use the older branch-creation syntax on Git versions before 2.23: `git checkout -b feat/my-changes`
- On Windows PowerShell, quote `"stash@{0}"` when referencing a specific stash entry so PowerShell does not parse `{}` as a script block.

## How it works
Uncommitted changes exist in your working tree and staging index rather than inside any branch commit. When you run `git switch -c <new-branch>` at the same commit, Git simply creates a new branch pointer and updates `HEAD`, so your edits automatically belong to the new branch once you commit them. Using `git stash push -u` is only necessary when switching to a different commit whose files might conflict with your edits.

## Common mistakes
- Running `git stash` without `-u` when you created brand-new untracked files; plain `git stash` leaves untracked files behind in the working directory, so pass `-u` (`--include-untracked`) when stashing across different commits.
- Running `git restore .` thinking you must clear `main` before creating a new branch—**warning:** `git restore .` permanently deletes your uncommitted edits. Simply run `git switch -c <new-branch>` directly or `git stash push -u` first.
- Trying to use this workflow after you already ran `git commit` on `main`; committed work requires creating the feature branch and then resetting `main` back to its previous commit.

## See also
- [git-switch](/command/git-switch)
- [git-stash](/command/git-stash)
- [I accidentally made two commits directly on main—how do I move them to a new branch and reset main back?](/how/how-move-commits-off-main)
- [Stashing ignored the brand-new files I created—how do I include untracked files in a stash?](/how/how-stash-untracked-new-files)
