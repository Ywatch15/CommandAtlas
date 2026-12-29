---
slug: err-git-detected-dubious-ownership
title: "fatal: detected dubious ownership in repository at '<x>'"
tool: git
category: git
platforms: [any]
difficulty: intermediate
signatures:
- "fatal: detected dubious ownership in repository at '<x>'"
alsoSeenAs:
- git detected dubious ownership in repository
- git safe directory error in docker wsl or ci
- git fails with dubious ownership after sudo or mounting volume
- github actions or devcontainer git dubious ownership
commands: [git-status, git-config, git-log]
relatedTasks: [how-copy-single-commit-to-branch, how-embed-external-repo-as-subfolder, how-find-commit-that-introduced-bug]
relatedErrors: [err-git-not-a-git-repository, err-git-index-lock-exists]
status: draft
---

## What it means
Git refused to run commands in this repository because the directory is owned by a different OS user than the one running `git`. Git enforces this security check (added for CVE-2022-24765) so a malicious user on a shared machine cannot plant a rogue `.git/config` or hook that runs under your account.

## Likely causes
1. You mounted a host repository into a Docker container where the container runs as `root` (UID `0`) while the host files belong to UID `1000`.
2. You accessed a Windows repo under `/mnt/c/...` from WSL, or ran `sudo git ...` on a repo owned by your normal user.
3. A shared server directory or external FAT32/exFAT/NTFS drive reports a different owner than your current account.

## How to fix it

### 1. Verify who owns the repository directory
```bash
ls -ld . .git && id
```
> Compares the directory owner against your current user (`id`). Confirm the directory genuinely belongs to you or a trusted workspace before adding an exception.

### 2. Mark that specific repository path as safe
```bash
git config --global --add safe.directory /path/to/repo
```
> Adds the exact repository path to `safe.directory` in `~/.gitconfig`. On Windows, use forward slashes (`C:/path/to/repo`) or the exact path Git printed in the error message.

### 3. Or fix directory ownership if it was accidentally changed by sudo
```bash
sudo chown -R "$USER":"$(id -gn)" /path/to/repo
```
> **Warning:** `chown -R` recursively changes ownership on every file in the directory. Run `pwd` and `ls -ld /path/to/repo` first to confirm you are targeting only your repository folder, never a system directory.

### 4. Verify Git commands work again
```bash
git status
```
> Runs normally without the dubious ownership error.

## Platform notes
- **PowerShell and cmd:** Copy the exact `git config --global --add safe.directory ...` command printed by Git (using forward slashes, such as `C:/Users/alex/project`). For UNC paths (`\\wsl$\...`), Git requires the `%(prefix)/` form it prints in the hint.
- **Docker / CI containers:** Inside a trusted single-purpose container where mount paths vary, you can pass `git config --global --add safe.directory '*'`â€”avoid using `'*'` on multi-user servers.

## Prevent it
- Avoid running `sudo git` inside user-owned repositories, and match your container's `USER` UID to the host UID when bind-mounting source trees.

## See also
- [git-config](/command/git-config)
- [git-status](/command/git-status)
- [git-log](/command/git-log)
