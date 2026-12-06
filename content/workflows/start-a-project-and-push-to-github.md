---
slug: start-a-project-and-push-to-github
title: Start a Project and Push It to GitHub
category: git
difficulty: beginner
tags: [git, github, repository, version-control, onboarding]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: git-init
    note: Initialize a new local Git repository with main as the default branch.
  - command: git-add
    note: Stage your project files after adding a .gitignore so secrets and build artifacts stay out.
  - command: git-commit
    note: Record your first clean snapshot in local Git history with a clear message.
  - command: git-remote
    note: Link your local repository to an empty remote repository on GitHub.
  - command: git-push
    note: Push your main branch to GitHub and set upstream tracking for future pushes.
relatedWorkflows: [feature-branch-workflow, undo-git-mistakes, find-the-commit-that-broke-it]
status: draft
---

## Overview
Turning a local project folder into a version-controlled repository on GitHub takes five predictable steps—as long as you exclude secrets and generated build directories before your first commit. This workflow initializes the repo cleanly on `main`, stages and commits your files, connects your GitHub remote, and sets up branch tracking. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires `git` configured with `user.name` and `user.email`, plus an empty repository already created on GitHub (without an auto-generated README or license).

## Workflow Execution

### Step 1: Initialize the local repository with `git-init`
```bash
git init -b main
```
Creates the hidden `.git/` directory inside your project folder and sets the initial branch name explicitly to `main` (avoiding legacy `master` mismatches with GitHub). Before staging files, add a `.gitignore` file covering `.env`, `node_modules/`, `dist/`, and OS clutter like `.DS_Store`.

Initializing with `-b main` and creating `.gitignore` first prevents accidentally committing secrets or gigabytes of dependency files into your very first commit.

### Step 2: Stage your project files with `git-add`
```bash
git add . && git status
```
Adds all non-ignored files in the current directory to the staging area, then prints `git status` so you can verify every single file about to be committed.

Always pair `git add .` with `git status` before committing—catching an unignored `.env` or large binary here takes two seconds to unstage (`git restore --staged .env`), whereas scrubbing it after pushing to GitHub is far harder.

### Step 3: Create your initial commit with `git-commit`
```bash
git commit -m "Initial commit: project scaffold"
```
Writes the staged snapshot permanently into local Git history and prints the new commit hash and file count summary.

Git requires at least one commit on `main` before you can push the branch to a remote server.

### Step 4: Connect your GitHub repository with `git-remote`
```bash
git remote add origin git@github.com:youruser/your-repo.git && git remote -v
```
Registers your GitHub repository URL under the standard name `origin` (or use `https://github.com/youruser/your-repo.git` if authenticating over HTTPS) and confirms both `fetch` and `push` URLs via `git remote -v`.

Checking `git remote -v` catches typos in the repository name or SSH/HTTPS format before you attempt the push.

### Step 5: Push and set upstream tracking with `git-push`
```bash
git push -u origin main
```
Uploads your local `main` branch and commit history to GitHub and sets `origin/main` as the upstream tracking branch (`-u`). On future commits, you can simply run `git push` and `git pull` with no extra arguments.

Passing `-u` on the first push links your local and remote branches cleanly so `git status` immediately reports whenever your local branch is ahead or behind GitHub.

## References
- [git-init command reference](/command/git-init)
- [git-add command reference](/command/git-add)
- [git-commit command reference](/command/git-commit)
- [git-remote command reference](/command/git-remote)
- [git-push command reference](/command/git-push)
