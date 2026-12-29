---
slug: err-git-pathspec-did-not-match
title: "error: pathspec '<x>' did not match any file(s) known to git"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: pathspec '<x>' did not match any file(s) known to git"
alsoSeenAs:
- git checkout branch says pathspec did not match
- git add or git rm pathspec did not match any files
- git commit -m message failed with pathspec did not match
- cannot checkout remote branch pathspec error
commands: [git-checkout, git-switch, git-add, git-restore, git-branch, git-fetch]
relatedTasks: [how-switch-to-existing-branch, how-create-and-switch-branch, how-delete-local-branch]
relatedErrors: [err-git-src-refspec-does-not-match, err-git-detached-head]
status: draft
---

## What it means
Git could not find a branch, tag, or file path matching `<x>`. Because `git checkout` accepts both branch names and file paths, a missing branch or a quoting mistake in a command often surfaces as a `pathspec` error.

## Likely causes
1. You tried to check out a remote branch that your local repo has not fetched yet (or mistyped the branch name).
2. You forgot `-m` or used smart/unmatched quotes in `git commit -m "message"`, causing Git to treat a word from your message as a file path.
3. The file path is spelled with the wrong case or relative directory from your current working folder.
4. You ran `git rm` or `git restore` on an untracked file that Git does not track yet.

## How to fix it

### 1. Fetch remote branches and list all known branches
```bash
git fetch origin && git branch -a
```
> Updates your local list of remote branches (`remotes/origin/...`) and prints exact branch names so you can spot spelling or prefix differences.

### 2. Switch to the remote branch cleanly
```bash
git switch feature/login
```
> Automatically creates a local tracking branch matching `origin/feature/login` (use `git switch -c feature/login origin/feature/login` if multiple remotes exist).

### 3. Verify the exact file path and tracked status (for file operations)
```bash
git status -s && ls -la
```
> Confirms the file's exact spelling, directory, and whether Git tracks it. Quote paths containing spaces (`git add "my file.txt"`).

### 4. Check quoting on commit messages
```bash
git commit -m "Fix login validation"
```
> Uses standard straight ASCII quotes (`"..."`) after `-m` so Git does not parse extra words as file pathspecs.

## Platform notes
- **cmd (Windows):** Single quotes (`'...'`) are NOT string delimiters in `cmd.exe`. Running `git commit -m 'fix bug'` in `cmd` makes Git treat `bug'` as a pathspec and fail with `pathspec 'bug'' did not match`. Always use double quotes (`"fix bug"`) in `cmd`.
- **Linux vs macOS/Windows:** Linux filesystems are case-sensitive (`README.md` â‰  `readme.md`), so exact letter casing matters.

## Prevent it
- Use `git switch` for branches and `git restore` for files instead of `git checkout` so Git gives clearer error messages.
- Run `git fetch` before switching to branches created by teammates.

## See also
- [git-switch](/command/git-switch)
- [git-branch](/command/git-branch)
- [git-fetch](/command/git-fetch)
- [git-checkout](/command/git-checkout)
- [git-restore](/command/git-restore)
