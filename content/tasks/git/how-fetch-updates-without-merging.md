---
slug: how-fetch-updates-without-merging
question: How do I download remote updates to inspect them without changing my local files yet?
alsoAsked:
  - git fetch vs git pull
  - check what teammates pushed without merging
  - download remote commits safely without touching working tree
  - preview incoming changes from origin main
  - refresh remote tracking branches in git
  - see new commits on github before pulling
  - update origin/main locally without changing my branch
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-fetch, git-log, git-diff, git-merge ]
relatedTasks: []
status: draft
---

## Short answer
Run `git fetch origin` to download remote commits into your remote-tracking branches without altering your local branches or working directory.

```bash
git fetch origin
```

## Platforms

### Any shell

#### Steps
1. Download all new commits and branch references from `origin`:
   ```bash
   git fetch origin
   ```
   > Downloads remote objects, updates `origin/*` refs, and prints a summary of updated branches without touching your working files.

2. List the incoming commits that exist on `origin/main` but not on your current branch:
   ```bash
   git log --oneline HEAD..origin/main
   ```
   > Prints each new remote commit's short hash and subject line.

3. Preview which files and lines would change if you integrated those commits:
   ```bash
   git diff --stat HEAD..origin/main
   ```
   > Displays a summary of incoming file additions, modifications, and line counts.

4. When you are ready to apply the updates to your current branch, merge them in:
   ```bash
   git merge --ff-only origin/main
   ```
   > Fast-forwards your branch to `origin/main`, or aborts cleanly if you have diverged local commits.

#### Variations
- Fetch from all configured remotes and remove stale references to deleted remote branches: `git fetch --all --prune`
- Fetch only a single branch to reduce network transfer: `git fetch origin main`
- Inspect incoming commits against whichever upstream your current branch tracks (quote `'@{u}'` in Windows PowerShell): `git log --oneline "HEAD..@{u}"`

## How it works
`git fetch` downloads missing commit objects from the remote repository and updates only remote-tracking branches under `.git/refs/remotes/<remote>/` (such as `origin/main`). Your local branches (`.git/refs/heads/*`), staging area, and working tree stay completely unchanged until you explicitly merge or rebase.

## Common mistakes
- Running `git fetch` and wondering why your files on disk did not update; fetching intentionally stops before merging, so follow up with `git merge origin/<branch>` or `git rebase origin/<branch>` when ready.
- Comparing `HEAD` against `main` instead of `origin/main` after fetching; `git fetch` updates `origin/main`, not your local `main` branch.
- Leaving `--prune` off for months so deleted remote branches pile up in `git branch -r`; use `git fetch --prune` periodically to keep remote-tracking refs clean.

## See also
- [git-fetch](/command/git-fetch)
- [git-log](/command/git-log)
- [git-diff](/command/git-diff)
