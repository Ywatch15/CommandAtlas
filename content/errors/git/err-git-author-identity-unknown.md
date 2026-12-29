---
slug: err-git-author-identity-unknown
title: "Author identity unknown"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "Author identity unknown"
- "*** Please tell me who you are."
- "fatal: unable to auto-detect email address (got '<x>')"
alsoSeenAs:
- git commit says please tell me who you are
- git author identity unknown
- unable to auto-detect email address in git
- first git commit failed on new machine or container
commands: [git-commit, git-config, git-log]
relatedTasks: [how-extract-subfolder-into-new-repo, how-fix-last-commit-message-or-forgotten-file, how-squash-wip-commits]
relatedErrors: [err-git-src-refspec-does-not-match, err-git-not-a-git-repository]
status: draft
---

## What it means
Git requires a `user.name` and `user.email` to stamp into every commit object, and neither is configured in your repository or global Git config.

## Likely causes
1. You are committing for the first time on a new laptop, VM, WSL distro, or container where `git config --global` has not been set yet.
2. You are committing inside a CI runner or Docker container that does not inherit your host `~/.gitconfig`.
3. Only one of `user.name` or `user.email` is set, leaving the other blank.

## How to fix it

### 1. Check whether any name or email is configured
```bash
git config --list --show-origin | grep -E 'user\.(name|email)'
```
> Prints any existing `user.name` or `user.email` entries and the file defining them (empty output means neither is set).

### 2. Set your name and email globally for all repositories
```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```
> Saves your identity to `~/.gitconfig` (omit `--global` if you want a different work/personal email for this repository only).

### 3. Retry your commit and verify the author line
```bash
git commit -m "Initial commit" && git log -n 1
```
> Creates the commit and prints `Author: Your Name <you@example.com>`.

## Platform notes
- **PowerShell and cmd:** Wrap names containing spaces in double quotes (`"Your Name"`). Check existing values in PowerShell with `git config --list --show-origin | Select-String 'user\.(name|email)'`.
- **WSL:** WSL has its own Linux `~/.gitconfig` separate from Windows `%USERPROFILE%\.gitconfig`; set your identity inside WSL as well.

## Prevent it
- Configure `user.name` and `user.email` immediately after installing Git on a new machine, or pass one-off values in CI scripts with `git -c user.name="CI Bot" -c user.email="ci@example.com" commit -m "..."`.

## See also
- [git-config](/command/git-config)
- [git-commit](/command/git-commit)
- [git-log](/command/git-log)
