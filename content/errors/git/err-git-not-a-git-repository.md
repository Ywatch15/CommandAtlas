---
slug: err-git-not-a-git-repository
title: "fatal: not a git repository (or any of the parent directories): .git"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
  - "fatal: not a git repository (or any of the parent directories): .git"
  - "fatal: not a git repository (or any parent up to mount point <x>)"
  - "fatal: this operation must be run in a work tree"
alsoSeenAs:
  - "git says current folder is not a git repo"
  - "running git command outside project directory"
  - "missing .git folder in repository"
  - "git status fails with fatal not a git repository"
commands: [git-status, git-init]
relatedErrors: [err-permission-denied]
status: draft
---

## What it means
Git searched your current working directory and walked up every parent directory until the filesystem root (or mount point), and found no `.git` metadata directory.

## Likely causes
1. Your terminal is in the parent folder (or home directory) instead of inside the cloned repository folder.
2. You created a new project folder and have not initialized Git yet with `git init`.
3. A script or archive extraction copied source files without the hidden `.git` folder.
4. `GIT_DIR` or `GIT_WORK_TREE` is set in your shell environment to a stale or invalid path.

## How to fix it
1. Check your current directory and whether a `.git` folder exists nearby:
   ```bash
   pwd && ls -la
   ```
   > Prints the current directory path and lists hidden entries so you can see if `.git` is absent or inside a subfolder.
2. Change into the actual repository directory and verify `git status`:
   ```bash
   cd my-project && git status
   ```
   > Prints `On branch main` once you are inside a valid Git working tree.
3. If this is a brand-new local project that has never been tracked by Git, initialize a repository:
   ```bash
   git init
   ```
   > Prints `Initialized empty Git repository in .../.git/`.

## Prevent it
- Check `git rev-parse --show-toplevel` in scripts before running destructive Git commands.

## See also
- [git-status](/command/git-status)
- [git-init](/command/git-init)
