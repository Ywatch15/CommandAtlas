---
slug: how-undo-last-commit-keep-code
question: How do I undo my last local commit while keeping all my code changes so I can edit them?
alsoAsked:
  - undo last git commit without losing changes
  - git reset soft head 1
  - uncommit last commit and keep files
  - roll back my latest local commit safely
  - reverse git commit but keep my edits
  - undo commit before pushing to github
  - take back last commit git keep code
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-reset, git-log, git-status ]
relatedTasks: [ how-fix-last-commit-message-or-forgotten-file, how-undo-last-git-commit ]
status: draft
---

## Short answer
Run `git reset --soft HEAD~1` to move your branch back one commit while keeping all changes from that commit staged and intact.

```bash
git reset --soft HEAD~1
```

## Platforms

### Any shell

#### Steps
1. Check your recent commit log and confirm the commit has not been pushed to a shared branch:
   ```bash
   git log --oneline -n 3 && git status
   ```
   > Prints the three most recent commits so you confirm `HEAD` is the commit to undo, and checks whether the branch is ahead of `origin`.

2. Move the branch pointer back one commit while keeping your code changes staged:
   ```bash
   git reset --soft HEAD~1
   ```
   > Moves `HEAD` to the parent commit without modifying the staging index or working tree, printing no output on success.

3. Confirm your changes are still present and ready to edit or re-commit:
   ```bash
   git status
   ```
   > Lists all files from the undone commit under `Changes to be committed`.

#### Variations
- Undo the last commit and keep your edits unstaged in the working tree: `git reset HEAD~1`
- Undo the last 3 local commits while keeping all their edits staged together: `git reset --soft HEAD~3`
- On Windows Command Prompt (`cmd.exe`), prefer `HEAD~1` over `HEAD^`, because `cmd.exe` treats `^` as an escape character unless quoted (`"HEAD^"`).

## How it works
`git reset` moves the current branch pointer (`HEAD`) to an earlier commit (`HEAD~1` means one parent back). With `--soft`, Git leaves both the staging area and your working directory untouched so every edit from the undone commit remains staged; with `--mixed` (the default), Git clears the staging area while keeping all edits in your working directory.

## Common mistakes
- Passing `--hard` (`git reset --hard HEAD~1`) when you meant to keep your code—**warning:** `--hard` permanently overwrites your working tree and discards uncommitted edits. Check `git status` and `git log -n 2` first, and use `--soft` or `--mixed` instead.
- Running `git reset` on a commit you already pushed to a shared branch (`main` or a team branch), which rewrites shared history and causes push rejections; use `git revert HEAD` for pushed commits instead.
- Thinking your undone commit is gone forever if you reset by mistake; `git reflog` still records the old commit hash locally for recovery until garbage collection runs.

## See also
- [git-reset](/command/git-reset)
- [git-log](/command/git-log)
- [I made a typo in my last commit message or forgot to include a file—how do I fix it?](/how/how-fix-last-commit-message-or-forgotten-file)
- [How do I undo the last Git commit?](/how/how-undo-last-git-commit)
