---
slug: how-squash-wip-commits
question: I have five messy "wip" commits—how do I squash them into one clean commit before opening a PR?
alsoAsked:
  - squash last 5 commits into one git
  - combine multiple git commits into a single commit
  - git rebase interactive squash wip commits
  - clean up commit history before pull request
  - merge several local commits into one message
  - git rebase -i head~5
  - collapse messy commits into one clean commit
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-rebase, git-log, git-reset, git-commit ]
relatedTasks: [ how-continue-or-abort-stuck-rebase, how-force-push-safely-after-rebase, how-fix-last-commit-message-or-forgotten-file ]
status: draft
---

## Short answer
Run `git rebase -i HEAD~5`, keep `pick` on the first commit, change the remaining four lines to `squash` (or `fixup`), and save the combined commit message.

```bash
git rebase -i HEAD~5
```

## Platforms

### Any shell

#### Steps
1. Count the exact number of local commits you want to combine:
   ```bash
   git log --oneline -n 8
   ```
   > Displays the latest 8 commits so you confirm only your feature branch's unpushed (or private-PR) commits are included.

2. Start an interactive rebase over the last 5 commits:
   ```bash
   git rebase -i HEAD~5
   ```
   > Opens your configured text editor listing those 5 commits oldest-first, each prefixed with `pick`.

3. In the editor, keep `pick` on line 1, replace `pick` with `squash` (or `s`) on lines 2 through 5, save, and close; then edit the combined commit message in the second editor prompt and save:
   ```bash
   git log --oneline -n 3
   ```
   > Confirms the 5 commits have collapsed into one single commit with your clean message.

#### Variations
- Discard the messy WIP messages automatically without editing a combined message: mark lines 2 through 5 with `fixup` (`f`) instead of `squash` (`s`).
- Squash every commit on your feature branch since it diverged from `origin/main` without counting commits: `git rebase -i origin/main`
- Squash the last 5 commits in one non-interactive step (no editor todo list): `git reset --soft HEAD~5 && git commit -m "Implement search filters"`
- Cancel the squash cleanly at any point if something goes wrong: `git rebase --abort`

## How it works
`git rebase -i HEAD~5` replays the 5 commits onto their common base (`HEAD~5`). Marking subsequent commits as `squash` folds their diffs into the preceding `pick` commit and lets you edit the combined message, producing a single new commit object with a new hash.

## Common mistakes
- Changing the very first line in the interactive rebase editor from `pick` to `squash`; there is no prior commit to fold it into, so Git aborts with `cannot 'squash' without a previous commit`. Always leave line 1 as `pick`.
- Squashing commits that are already on `main` or a branch shared with teammates—**warning:** squashing rewrites commit hashes and breaks teammates' histories. Only squash private feature branches, and use `git push --dry-run --force-with-lease` before updating a pushed PR branch.
- Leaving `git rebase -i` open in an unfamiliar editor (`vim`) and closing the terminal; in `vim`, press `i` to edit, `Esc`, then type `:wq` and press `Enter` to save (or `:cq` to abort).

## See also
- [git-rebase](/command/git-rebase)
- [git-log](/command/git-log)
- [I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?](/how/how-continue-or-abort-stuck-rebase)
- [Git rejected my push after a rebase—how do I force push without accidentally overwriting a teammate's commits?](/how/how-force-push-safely-after-rebase)
