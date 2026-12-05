---
slug: how-bring-back-stashed-work
question: How do I inspect my saved stashes and restore one back into my working folder?
alsoAsked:
  - view saved git stashes and restore one
  - get my stashed changes back in git
  - git stash pop vs apply
  - see what is inside a git stash before restoring
  - unstash my code changes
  - bring back old stash from list
  - list all git stashes and apply specific one
  - recover work I put in git stash
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-stash, git-status ]
relatedTasks: []
status: draft
---

## Short answer
List your stashes with `git stash list`, inspect one with `git stash show -p`, and restore the most recent stash with `git stash pop`.

```bash
git stash pop
```

## Platforms

### Any shell

#### Steps
1. List all saved stashes with their index numbers and descriptions:
   ```bash
   git stash list
   ```
   > Prints each saved stash from newest to oldest, such as `stash@{0}: WIP on main: a1b2c3d Add navbar`.

2. Inspect the exact line changes inside a stash before restoring it:
   ```bash
   git stash show -p "stash@{0}"
   ```
   > Prints the unified diff stored in `stash@{0}` without modifying your working directory.

3. Restore the top stash and remove it from the stash stack:
   ```bash
   git stash pop
   ```
   > Reapplies the saved changes to your working tree, removes `stash@{0}` on clean apply, and prints `git status` output plus `Dropped refs/stash@{0}`.

4. Verify your restored files:
   ```bash
   git status
   ```
   > Lists the reapplied files under `Changes not staged for commit` (or `Unmerged paths` if conflicts occurred).

#### Variations
- Restore a specific older stash while keeping it in the stash list: `git stash apply "stash@{2}"`
- Restore staged changes back into the staging area instead of leaving everything unstaged: `git stash pop --index`
- Create a new branch directly from the commit a stash was made on and pop the stash there (avoids conflicts on a moved branch): `git stash branch fix/from-stash "stash@{0}"`
- On Windows PowerShell, always quote the stash reference (`"stash@{0}"` or `'stash@{0}'`), because PowerShell parses unquoted braces `{}` as a script block.

## How it works
Git stores stashes as commit-like entries in a stack referenced by `refs/stash`, indexed from `stash@{0}` (newest) upward. `git stash pop` merges the stash diff into your current working tree and deletes that stash entry only if the apply completes without conflicts; `git stash apply` performs the same restore while leaving the stash saved in the stack.

## Common mistakes
- Running `git stash drop` or `git stash clear` before verifying what is stored—**warning:** dropping or clearing stashes removes their references immediately. Always inspect entries first with `git stash list` and `git stash show -p "stash@{N}"`.
- Assuming `git stash pop` deleted your stash after a merge conflict; when conflicts occur, Git keeps the stash in the list so you do not lose data, so remove it manually with `git stash drop` only after resolving conflicts.
- Running `git stash show` without `-p` and seeing only filenames and line counts; pass `-p` (or `--patch`) to see the actual code diff, and add `-u` (`--include-untracked`) if the stash also contains untracked files.

## See also
- [git-stash](/command/git-stash)
- [git-status](/command/git-status)
