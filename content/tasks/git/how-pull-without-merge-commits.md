---
slug: how-pull-without-merge-commits
question: How do I pull remote updates while replaying my local commits cleanly on top instead of creating merge commits?
alsoAsked:
  - git pull without merge commit
  - git pull rebase command
  - avoid automatic merge commits on git pull
  - keep linear history when pulling from github
  - replay local unpushed commits on top of origin
  - pull remote changes cleanly with rebase
  - fix divergent branches error when running git pull
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-pull, git-rebase, git-status, git-log ]
relatedTasks: [ how-update-feature-branch-from-main, how-continue-or-abort-stuck-rebase, how-fetch-updates-without-merging ]
status: draft
---

## Short answer
Run `git pull --rebase` to fetch incoming remote commits and replay your local unpushed commits directly on top of them.

```bash
git pull --rebase
```

## Platforms

### Any shell

#### Steps
1. Check your branch status before pulling:
   ```bash
   git status
   ```
   > Confirms your current branch and whether uncommitted edits exist in your working directory.

2. Fetch remote updates and replay your local commits on top of the updated upstream branch:
   ```bash
   git pull --rebase
   ```
   > Downloads remote commits, moves your branch tip to the remote commit, reapplies your local unpushed commits in order, and prints `Successfully rebased and updated refs/heads/<branch>`.

3. Verify the resulting linear history:
   ```bash
   git log --oneline --graph -n 10
   ```
   > Displays a straight commit line with your local commits sitting cleanly above the latest remote commit and no `Merge branch '...'` commit.

#### Variations
- Automatically stash local uncommitted edits before rebasing and pop them afterward: `git pull --rebase --autostash`
- Preserve local merge commits instead of flattening them during rebase (Git 2.18+): `git pull --rebase=merges`
- Refuse both merges and rebases unless the branch can fast-forward cleanly: `git pull --ff-only`
- Abort the pull if a rebase conflict occurs and restore your pre-pull branch state: `git rebase --abort`

## How it works
`git pull --rebase` runs `git fetch` followed by `git rebase` instead of `git merge`. It temporarily sets aside your local unpushed commits, fast-forwards your branch to the remote-tracking tip, and replays each local commit one by one on top of it.

## Common mistakes
- Running `git pull --rebase` with uncommitted edits in tracked files without `--autostash`, which causes Git to abort with `cannot pull with rebase: You have unstaged changes`; commit, run `git stash`, or pass `--autostash`.
- Getting confused when conflicts pause the pull midway; resolve the conflict markers, run `git add <file>`, and finish with `git rebase --continue` (not `git commit`), or cancel with `git rebase --abort`.
- Running `git pull --rebase` after you have already merged another local branch into your current branch without `=merges`, which flattens and replays every commit from that merged branch; inspect `git log --oneline --graph` first or use `git pull --rebase=merges`.

## See also
- [git-pull](/command/git-pull)
- [git-rebase](/command/git-rebase)
- [I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?](/how/how-continue-or-abort-stuck-rebase)
