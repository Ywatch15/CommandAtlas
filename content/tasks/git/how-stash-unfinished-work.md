---
slug: how-stash-unfinished-work
question: I need to switch branches right now—how do I temporarily set aside my half-finished work without committing?
alsoAsked:
  - save uncommitted changes temporarily in git
  - git stash my current edits before switching branches
  - shelve half finished code in git without committing
  - hide local modifications to pull or switch branch
  - git stash push with a message
  - pause current work in git and clean working tree
  - put changes aside temporarily in git
category: git
difficulty: beginner
supportedOS: [linux, macos, windows]
commands: [git-stash, git-status]
relatedTasks:
  [
    how-bring-back-stashed-work,
    how-stash-untracked-new-files,
    how-switch-to-existing-branch,
    how-work-on-two-branches-simultaneously,
  ]
status: draft
---

## Short answer
Run `git stash push -m "<description>"` to save your staged and unstaged changes to the stash stack and revert your tracked files back to `HEAD` so you can switch branches cleanly.

```bash
git stash push -m "WIP: navbar refactor"
```

## Steps
1. Check which files are modified, staged, or untracked before stashing:
   ```bash
   git status
   ```
   > Lists tracked modifications (included by default) and brand-new untracked files (ignored unless you pass `-u`).

2. Save your current tracked changes with a short label:
   ```bash
   git stash push -m "WIP: navbar refactor"
   ```
   > Records your working-tree and index edits onto `stash@{0}`, resets tracked files to `HEAD`, and prints `Saved working directory and index state On <branch>: WIP: navbar refactor`.

3. Verify your working tree is clean and ready to switch branches:
   ```bash
   git status
   ```
   > Displays `nothing to commit, working tree clean` (or lists only untouched untracked files).

4. Confirm your entry appears in the stash stack:
   ```bash
   git stash list
   ```
   > Prints `stash@{0}: On <branch>: WIP: navbar refactor` so you can find and restore it later.

## How it works
`git stash push` snapshots your tracked working-directory edits and staging index as special commit objects stored on a local stack referenced by `refs/stash`, then restores your tracked files to match `HEAD`. Stashes stay strictly local to your repository and are never uploaded by `git push`.

## Variations
- Include brand-new untracked files alongside tracked modifications: `git stash push -u -m "WIP: new component"`
- Stash only one specific file or directory while leaving other edits in your working tree: `git stash push -m "WIP: auth only" -- src/auth.js`
- Keep already-staged changes in the index while stashing only unstaged edits (useful for testing what you are about to commit): `git stash push --keep-index`
- Interactively choose specific change hunks to stash: `git stash push -p`
- On Windows Command Prompt (`cmd.exe`), always wrap the `-m` message in double quotes (`git stash push -m "WIP: navbar"`), because single quotes do not group spaces in `cmd.exe`.

## Common mistakes
- Running plain `git stash` when you created new files and expecting them to be saved; plain `git stash` skips untracked files, so use `git stash push -u` if new files should be included.
- Using `git stash push -a` (`--all`) when you only wanted untracked files—**warning:** `-a` also removes and stashes `.gitignore`d files like `.env`, local databases, and `node_modules/`. Check `git status` and use `-u` instead.
- Piling up dozens of unlabeled `git stash` entries and forgetting what each one holds; always add `-m "short description"`, or create a temporary WIP branch if you plan to set work aside for more than a day.

## See also
- [git-stash](/command/git-stash)
- [git-status](/command/git-status)
- [How do I inspect my saved stashes and restore one back into my working folder?](/how/how-bring-back-stashed-work)
- [Stashing ignored the brand-new files I created—how do I include untracked files in a stash?](/how/how-stash-untracked-new-files)
- [How do I check out a second branch in a separate directory to test a hotfix without stashing my current work?](/how/how-work-on-two-branches-simultaneously)
