---
slug: how-find-commit-that-introduced-bug
question: The app worked last week and is broken today—how do I binary-search commits to pinpoint which one broke it?
alsoAsked:
  - find which git commit introduced a bug
  - git bisect tutorial step by step
  - binary search git commits for regression
  - automate git bisect with test command
  - app worked yesterday broke today find bad commit git
  - how to stop git bisect and return to main
  - pinpoint breaking commit in git history
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-bisect, git-log, git-show, git-status ]
relatedTasks: [ how-search-history-for-deleted-code, how-see-details-of-one-commit, how-safely-undo-pushed-commit ]
status: draft
---

## Short answer
Start a binary search with `git bisect start`, mark the current broken commit `bad` and a known working commit `good`, then mark each checked-out midpoint `good` or `bad` until Git identifies the first breaking commit.

```bash
git bisect start HEAD <good-commit-hash>
```

## Platforms

### Any shell

#### Steps
1. Ensure your working tree is clean and find a past commit hash where the app definitely worked:
   ```bash
   git status && git log --oneline -n 30
   ```
   > Confirms no uncommitted edits exist and lists recent commits so you can copy a known working commit hash (for example, `4c9d2e1`).

2. Start bisecting with `HEAD` as bad and `4c9d2e1` as good:
   ```bash
   git bisect start HEAD 4c9d2e1
   ```
   > Checks out the commit halfway between `4c9d2e1` and `HEAD` and prints how many revisions and test steps remain (for example, `Bisecting: 14 revisions left to test after this (roughly 4 steps)`).

3. Test the app at the checked-out commit and tell Git whether the bug appears (`bad`) or not (`good`):
   ```bash
   git bisect bad
   ```
   > Halves the remaining search space and checks out the next midpoint commit; repeat `git bisect good` or `git bisect bad` until Git prints `<hash> is the first bad commit`.

4. Inspect the culprit commit and return your repository to your original branch:
   ```bash
   git show <first-bad-hash> && git bisect reset
   ```
   > Displays the breaking commit's diff and metadata, then exits bisect mode and checks out the branch you started on.

#### Variations
- Automate the entire search with a test script or command (exit `0` = good, non-zero except `125` = bad, `125` = untestable/skip): `git bisect start HEAD 4c9d2e1 && git bisect run npm test`
- Skip a midpoint commit that fails to compile or cannot be tested cleanly: `git bisect skip`
- Inspect your bisect decision log if you think you mislabeled a step: `git bisect log`
- Use custom labels when searching for when a performance change or fix appeared instead of a bug: `git bisect start --term-old=slow --term-new=fast`

## How it works
`git bisect` performs a binary search across the commit DAG between a known good ancestor and a bad descendant, reducing $N$ commits to roughly $\log_2(N)$ checks (1,000 commits take ~10 tests). It maintains state in `.git/BISECT_*` while temporarily detaching `HEAD` at each midpoint until `git bisect reset` restores your original branch.

## Common mistakes
- Forgetting to run `git bisect reset` after finding the bad commit, leaving your repository stuck in a detached `HEAD` bisect state; always run `git bisect reset` when done.
- Mixing up `good` and `bad` on a single step, which sends the binary search into the wrong half of history; check `git bisect log`, save it if needed, or run `git bisect reset` to restart cleanly.
- Running `git bisect run` with a test command that fails to exit `125` on build errors (or relies on untracked files); make sure your test command returns `0` for passing, `1` for the bug, and `125` when a commit cannot build.

## See also
- [git-bisect](/command/git-bisect)
- [git-show](/command/git-show)
- [A function disappeared months ago—how do I search commit history to find when it was removed?](/how/how-search-history-for-deleted-code)
- [I already pushed a bad commit to a shared branch—how do I undo it safely without rewriting history?](/how/how-safely-undo-pushed-commit)
