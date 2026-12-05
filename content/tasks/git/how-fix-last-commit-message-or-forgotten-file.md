---
slug: how-fix-last-commit-message-or-forgotten-file
question: "I made a typo in my last commit message or forgot to include a file—how do I fix it?"
alsoAsked:
  - "edit last git commit message"
  - "add forgotten file to previous commit"
  - "fix spelling mistake in git commit"
  - "git commit amend without changing message"
  - "update most recent commit locally"
  - "include missed changes in last commit"
  - "redo my last commit message"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-add, git-commit, git-log, git-status ]
relatedTasks: [ how-undo-last-git-commit, how-unstage-file-keep-edits ]
status: draft
---

## Short answer
Stage any forgotten file with `git add`, then run `git commit --amend` to replace the most recent local commit with updated files or a corrected message.

```bash
git add forgotten-file.js && git commit --amend --no-edit
```

## Platforms

### Any shell

#### Steps
1. Check whether the last commit has already been pushed to a shared branch:
   ```bash
   git status
   ```
   > Shows whether your branch is ahead of `origin/<branch>` (unpushed, safe to amend) and lists any unstaged files you forgot to include.

2. Stage the forgotten file (skip this step if you are only fixing the commit message):
   ```bash
   git add src/utils.js
   ```
   > Adds the missed file to the staging area so it merges into the amended commit; prints no output on success.

3. Amend the last commit—either keeping the message or replacing it:
   ```bash
   git commit --amend -m "Add validation helper to login flow"
   ```
   > Replaces the tip commit with a new commit object containing the staged files and updated message, printing the new short hash and change summary.

4. Confirm the updated commit entry in history:
   ```bash
   git log -n 1 --stat
   ```
   > Prints the latest commit message and the exact list of files recorded inside it.

#### Variations
- Add a forgotten file while keeping the original commit message untouched: `git add path/to/file && git commit --amend --no-edit`
- Fix only the commit message in your configured text editor (leave staging area empty): `git commit --amend`
- Update the commit's author timestamp to the current time while amending: `git commit --amend --reset-author --no-edit`
- On Windows Command Prompt (`cmd.exe`), always wrap the `-m` message in double quotes (`git commit --amend -m "Fix typo"`), because single quotes are not treated as argument delimiters in `cmd.exe`.

## How it works
Commits in Git are immutable. `git commit --amend` creates a brand-new commit object using the same parent as `HEAD`, combining the previous commit's snapshot with anything currently in the staging area, and then moves the current branch pointer to the new commit.

## Common mistakes
- Amending a commit that you already pushed to a shared branch (`main` or a team branch). Because `--amend` changes the commit hash, a normal `git push` will be rejected. **Warning:** do not run `git push --force` on shared branches—make a regular follow-up commit instead, or if it is a private feature branch, verify with `git push --dry-run --force-with-lease` before pushing.
- Forgetting that any unrelated files already sitting in the staging area get folded into the amended commit; check `git status` before running `git commit --amend`.
- Trying to amend an older commit further back in history; `--amend` only edits the single most recent commit (`HEAD`), while older commits require interactive rebase (`git rebase -i`).

## See also
- [git-commit](/command/git-commit)
- [git-add](/command/git-add)
- [How do I undo the last Git commit?](/how/how-undo-last-git-commit)
- [I accidentally ran git add on the wrong file—how do I unstage it without losing my changes?](/how/how-unstage-file-keep-edits)
