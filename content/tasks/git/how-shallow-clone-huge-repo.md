---
slug: how-shallow-clone-huge-repo
question: This repository is massive and takes forever to clone—how do I download only the latest commit or a single branch?
alsoAsked:
  - clone only latest commit git
  - git shallow clone depth 1
  - clone single branch from huge github repo
  - speed up git clone for big monorepo
  - download repo without full git history
  - git partial clone filter blob none
  - unshallow a shallow git clone later
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-clone, git-fetch, git-log ]
relatedTasks: [ how-fetch-updates-without-merging, how-export-repo-zip-without-git-metadata ]
status: draft
---

## Short answer
Run `git clone --depth 1 <url>` to download only the single latest commit on the default branch instead of the entire repository history.

```bash
git clone --depth 1 https://github.com/owner/repo.git
```

## Platforms

### Any shell

#### Steps
1. Clone only the newest commit on the default branch (or pass `-b <branch>` for a specific branch):
   ```bash
   git clone --depth 1 --branch main https://github.com/owner/repo.git
   ```
   > Downloads a truncated history of depth 1 for `main` only (implying `--single-branch`), cutting download size and time sharply.

2. Enter the repository and verify the truncated commit history:
   ```bash
   cd repo && git log --oneline
   ```
   > Prints only the single latest commit on `main`.

3. If you later need full history (for example, to run `git blame` or `git bisect`), convert the clone into a full repository:
   ```bash
   git fetch --unshallow
   ```
   > Downloads the remaining historical commits from `origin` and removes the shallow boundary.

#### Variations
- Download full commit history (for `git log`, `git blame`, and branching) while fetching old file contents lazily on demand (partial/blobless clone, Git 2.19+): `git clone --filter=blob:none https://github.com/owner/repo.git`
- Clone the last 20 commits of one specific branch: `git clone --depth 20 --branch develop --single-branch https://github.com/owner/repo.git`
- Clone a single branch with its full history (ignoring all other remote branches): `git clone --single-branch --branch main https://github.com/owner/repo.git`
- Fetch deeper history incrementally without unshallowing everything: `git fetch --deepen=50`

## How it works
A standard `git clone` transfers every commit, tree, and file blob from the entire history of every branch. Passing `--depth 1` restricts transfer to the tip commit snapshot and enables `--single-branch` automatically, recording a shallow cutoff commit in `.git/shallow`.

## Common mistakes
- Expecting `git log`, `git blame`, or `git merge-base` to work across older history inside a `--depth 1` clone; shallow clones truncate ancestors, so run `git fetch --unshallow` (or start with `--filter=blob:none` instead of `--depth 1` if you plan to actively develop).
- Trying to switch to another remote branch after `--depth 1` and seeing it missing; `--depth` implies `--single-branch`, so add the other branch explicitly with `git remote set-branches --add origin other-branch && git fetch --depth 1 origin other-branch`.
- Using `--depth 1` in CI scripts that compute changelogs or diffs against `main`; set a deeper fetch depth or use `--filter=blob:none` so merge-base calculation succeeds.

## See also
- [git-clone](/command/git-clone)
- [git-fetch](/command/git-fetch)
- [How do I export a clean zip or tarball of a release without including the .git history folder?](/how/how-export-repo-zip-without-git-metadata)
