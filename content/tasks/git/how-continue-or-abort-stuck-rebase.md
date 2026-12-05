---
slug: how-continue-or-abort-stuck-rebase
question: I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?
alsoAsked:
  - git rebase conflict how to continue
  - abort stuck git rebase cleanly
  - git rebase in progress how to finish
  - fix conflicts during rebase and continue
  - cancel rebase halfway through without losing work
  - stuck in interactive rebase terminal git
  - git rebase --continue vs --abort vs --skip
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-add, git-rebase, git-status, git-diff ]
relatedTasks: [ how-update-feature-branch-from-main, how-squash-wip-commits, how-cancel-messy-merge, how-recover-lost-commits-after-reset ]
status: draft
---

## Short answer
To resume after fixing conflict markers in each file, stage the resolved files with `git add` and run `git rebase --continue`; to cancel and return to before the rebase started, run `git rebase --abort`.

```bash
git add path/to/resolved-file && git rebase --continue
```

## Platforms

### Any shell

#### Steps
1. Check which commit paused the rebase and which files have unresolved conflicts:
   ```bash
   git status
   ```
   > Displays `interactive rebase in progress` (or `rebase in progress`) and lists every conflicted file under `Unmerged paths`.

2. Option A (Resume): Open each conflicted file, resolve the `<<<<<<<`, `=======`, and `>>>>>>>` markers, verify no markers remain, stage the files, and continue:
   ```bash
   git diff --check && git add path/to/resolved-file && git rebase --continue
   ```
   > `git diff --check` catches leftover conflict markers, `git add` marks the file resolved, and `git rebase --continue` replays the current commit and proceeds to the next one.

3. Option B (Back out completely): Cancel the entire rebase and restore your branch to its exact pre-rebase state:
   ```bash
   git rebase --abort
   ```
   > Discards the in-progress rebase state in `.git/rebase-merge` and moves `HEAD` and your working tree back to the original branch commit before the rebase began.

#### Variations
- Skip the current paused commit if its changes are already present on the target branch (review carefully first): `git rebase --skip`
- Accept the base branch's version or your feature branch's version for one specific conflicted file before staging (note that during a rebase, `--ours` is the *target/upstream* base and `--theirs` is *your replaying commit*): `git checkout --theirs -- path/to/file && git add path/to/file`
- Skip opening the commit-message editor on each `--continue` (Linux/macOS): `GIT_EDITOR=true git rebase --continue` (in PowerShell: `$env:GIT_EDITOR="true"; git rebase --continue`)

## How it works
During a rebase, Git applies each commit one at a time onto the new base and stores progress metadata inside `.git/rebase-merge/` (or `.git/rebase-apply/`). When a patch conflicts, Git pauses in a temporary detached `HEAD` state waiting for you to stage resolved files and run `--continue`, skip a redundant commit with `--skip`, or restore the saved `ORIG_HEAD` branch pointer with `--abort`.

## Common mistakes
- Running `git commit` instead of `git rebase --continue` after fixing conflicts, which records a commit in the detached state without advancing the rebase todo list cleanly; always use `git add` followed by `git rebase --continue`.
- Running `git rebase --skip` blindly when a conflict happens—**warning:** `--skip` drops the entire paused commit from your branch history. Only use `--skip` after verifying with `git status` and `git diff` that the commit's changes are genuinely redundant, or recover from `git reflog` if dropped by mistake.
- Mixing up `--ours` and `--theirs` during a rebase; unlike `git merge`, during `git rebase` the base branch being rebased *onto* is `ours` and your branch's commits being replayed are `theirs`.

## See also
- [git-rebase](/command/git-rebase)
- [git-add](/command/git-add)
- [git-status](/command/git-status)
- [My feature branch is behind main—how do I bring in the new changes by rebasing or merging?](/how/how-update-feature-branch-from-main)
- [I started a merge and ran into conflicts I am not ready to resolve—how do I cancel it cleanly?](/how/how-cancel-messy-merge)
