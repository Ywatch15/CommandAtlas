---
slug: find-the-commit-that-broke-it
title: Find the Commit That Broke It
category: git
difficulty: advanced
tags: [git, debugging, bisect, blame, regressions]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: git-log
    note: Identify a recent known-good commit hash and the current broken commit to bound the search.
  - command: git-bisect
    note: Binary-search commit history to isolate the exact first commit that introduced the bug.
  - command: git-blame
    note: Inspect which commit and author last modified the suspect lines in the affected file.
  - command: git-diff
    note: Review the full patch introduced by the culprit commit to understand why the bug occurred.
relatedWorkflows: [undo-git-mistakes, feature-branch-workflow, start-a-project-and-push-to-github]
status: draft
---

## Overview
When a regression appears after dozens or hundreds of commits, reading every commit message by hand is slow and error-prone. This workflow bounds the regression window, binary-searches history in logarithmic steps with `git bisect`, traces line-level authorship, and inspects the exact breaking patch. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires a clean working tree (`git status` showing no uncommitted edits).

## Workflow Execution

### Step 1: Locate a known-good baseline commit with `git-log`
```bash
git log --oneline -n 25
```
Prints the last 25 commits in compact `<hash> <subject>` format. Identify the current broken commit (`HEAD`) and an older commit hash or tag (for example, `v2.1.0` or `c4d5e6f`) where the feature definitely worked.

Bounding the search range first gives `git bisect` clear endpoints. Even across 1,000 commits, binary search narrows down the culprit in at most 10 checks.

### Step 2: Binary-search history for the breaking commit with `git-bisect`
```bash
git bisect start
git bisect bad HEAD
git bisect good c4d5e6f
```
Checks out the midpoint commit and reports how many steps remain (`Bisecting: 12 revisions left to test after this (roughly 4 steps)`). Test the app at each midpoint and run `git bisect good` or `git bisect bad` (or automate the entire search with `git bisect run npm test`) until Git prints `<hash> is the first bad commit`. Always finish with `git bisect reset` to return cleanly to your original branch.

Using `git bisect` eliminates guesswork and proves mathematically which single commit changed the program's behavior—even when the commit message looks completely unrelated.

### Step 3: Trace line-level changes with `git-blame`
```bash
git blame -L 40,65 src/auth.js
```
Displays the commit hash, author, timestamp, and code for lines 40 through 65 of `src/auth.js` (add `-w` to ignore whitespace-only reformatting commits).

Running `git blame` around the failing function confirms whether the culprit commit from Step 2 directly modified those lines or changed a helper or configuration file called by them.

### Step 4: Inspect the exact breaking patch with `git-diff`
```bash
git diff 7a8b9c0^ 7a8b9c0 -- src/auth.js
```
Shows the exact line-by-line diff between the parent of the culprit commit (`7a8b9c0^`) and `7a8b9c0` itself (omit `-- src/auth.js` to view every file touched by that commit).

Reading the full diff reveals the original intent behind the change so you can write a proper fix—or safely revert `7a8b9c0` with `git revert`—without reintroducing whatever bug that commit was trying to solve.

## References
- [git-log command reference](/command/git-log)
- [git-bisect command reference](/command/git-bisect)
- [git-blame command reference](/command/git-blame)
- [git-diff command reference](/command/git-diff)
