---
slug: how-undo-last-git-commit
question: "How do I undo the last Git commit?"
alsoAsked:
  - "revert my last commit without losing changes"
  - "rollback previous git commit"
  - "cancel unpushed commit git"
  - "undo git commit keep files"
  - "remove latest commit from branch"
  - "take back last git commit"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-reset, git-revert, git-log ]
relatedTasks: []
status: draft
---

## Short answer
Run `git reset --soft HEAD~1` to undo an unpushed commit while keeping all edits staged, or `git revert HEAD` if the commit was already pushed to a shared branch.

```bash
git reset --soft HEAD~1
```

## Platforms

### Any shell

#### Steps
1. Confirm which commit `HEAD` points to with `git log -n 3 --oneline` and check whether it has been pushed (`git status`).
2. If it is local only, run `git reset --soft HEAD~1` to move the branch pointer back one commit while keeping your changes staged.
3. If the commit was already pushed to a shared branch, run `git revert HEAD` to create a clean new inverse commit without rewriting shared history.

#### Variations
Undo the last commit AND unstage the edits (leaving modified files in your working directory):

```bash
git reset HEAD~1
```

Safely invert a pushed commit on `main`:

```bash
git revert HEAD
```

## How it works
`git reset --soft HEAD~1` moves the current branch ref backward by one parent (`HEAD~1`) without modifying the index or working tree. `git revert HEAD` reads the diff of the commit and records a new commit applying the opposite patch.

## Common mistakes
- Running `git reset --hard HEAD~1` when you only meant to edit the commit message — `--hard` permanently discards uncommitted working tree changes and the target commit's edits.
- Rewriting history with `git reset` after pushing to a shared branch and then force-pushing, breaking teammates' local branches.
- Confusing `git reset --soft` (keeps files staged) with `git revert` (adds a new commit).

## See also
- Inspect `git reflog` if you ran `git reset --hard` by accident and need to recover the previous commit SHA.
