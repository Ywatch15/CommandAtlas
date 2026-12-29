---
slug: err-git-src-refspec-does-not-match
title: "error: src refspec <x> does not match any"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: src refspec <x> does not match any"
alsoSeenAs:
- git push origin main says src refspec main does not match any
- git push origin master src refspec does not match any
- first git push failed after git init
- pushing newly initialized repository fails with src refspec
commands: [git-push, git-commit, git-branch, git-status]
relatedTasks: [how-rename-local-branch, how-connect-local-repo-to-remote, how-create-and-switch-branch]
relatedErrors: [err-git-no-upstream-branch, err-git-failed-to-push-some-refs, err-git-author-identity-unknown]
status: draft
---

## What it means
You asked `git push` to push a local branch or tag named `<x>`, but no local ref with that name exists yet. Usually either your repository has zero commits so far, or your local branch is named `master` while you ran `git push origin main` (or vice versa).

## Likely causes
1. You ran `git init` and `git add`, then ran `git push` without making your first `git commit` yet (an empty repo has no branch commit to push).
2. Your local default branch is named `master` while you typed `git push origin main` (or your branch is `main` and you typed `master`).
3. There is a typo in the branch or tag name passed to `git push`.

## How to fix it

### 1. Check whether you have any commits and what your branch is named
```bash
git status && git branch -a
```
> If `git status` says `No commits yet`, no branch ref exists to push yet. Otherwise, `git branch -a` prints the exact local branch name (for example, `* master` instead of `main`).

### 2. Create the initial commit if the repository has no commits yet
```bash
git add -A && git commit -m "Initial commit"
```
> Creates the first commit on your current branch so the branch ref actually exists.

### 3. Rename your local branch to main if needed and push
```bash
git branch -M main && git push -u origin main
```
> Renames the current branch to `main`, pushes it to `origin`, and sets it as the upstream tracking branch.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms. Older Git installations default to `master` on `git init`, while GitHub defaults to `main`, making `src refspec main does not match any` a common first-push mismatch.

## Prevent it
- Set `main` as your default branch name globally with `git config --global init.defaultBranch main`.
- Use `git push -u origin HEAD` to push whichever branch you are currently on without mistyping its name.

## See also
- [git-push](/command/git-push)
- [git-commit](/command/git-commit)
- [git-branch](/command/git-branch)
- [git-status](/command/git-status)
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-12-20T17:02:32+05:30.

The user's current state is as follows:
Active Document: d:\Complete Programming\CommandAtlas\content\errors\git\err-git-local-changes-overwritten-by-merge.md (LANGUAGE_UNSPECIFIED)
Cursor is on line: 1
Other open documents:
- d:\Complete Programming\CommandAtlas\apps\web\components\layout\TopNav.jsx (LANGUAGE_UNSPECIFIED)
- d:\Complete Programming\CommandAtlas\apps\web\app\(app)\profile\ProfilePageClient.jsx (LANGUAGE_UNSPECIFIED)
- d:\Complete Programming\CommandAtlas\docs\plans\tailwind-v3-fluid-layout-plan.md (LANGUAGE_UNSPECIFIED)
- d:\Complete Programming\CommandAtlas\apps\web\tests\practice-and-labs.test.js (LANGUAGE_UNSPECIFIED)
- d:\Complete Programming\CommandAtlas\apps\web\postcss.config.js (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>
