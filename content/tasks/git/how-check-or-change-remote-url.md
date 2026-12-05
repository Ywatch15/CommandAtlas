---
slug: how-check-or-change-remote-url
question: How do I see which remote URL my repo points to or update it after a repo moves?
alsoAsked:
  - check git origin url
  - change github remote url in git
  - switch git remote from https to ssh
  - update remote repository link after renaming repo
  - git remote set-url origin
  - see where git push sends code
  - point local repo to new github url
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-remote, git-fetch ]
relatedTasks: [ how-connect-local-repo-to-remote ]
status: draft
---

## Short answer
Run `git remote -v` to inspect your current remote URLs, and `git remote set-url origin <new-url>` to update `origin` without re-cloning.

```bash
git remote set-url origin https://github.com/owner/new-repo.git
```

## Platforms

### Any shell

#### Steps
1. View all configured remotes and their fetch and push URLs:
   ```bash
   git remote -v
   ```
   > Prints each remote name (usually `origin`) along with its fetch and push URLs.

2. Update the URL for `origin`:
   ```bash
   git remote set-url origin https://github.com/owner/new-repo.git
   ```
   > Rewrites the remote URL in `.git/config` and prints no output on success.

3. Verify the updated URL and test connectivity to the new remote:
   ```bash
   git remote -v && git fetch origin
   ```
   > Prints the new `origin` URLs and confirms Git can authenticate and read refs from the updated repository.

#### Variations
- Switch `origin` from HTTPS to SSH: `git remote set-url origin git@github.com:owner/repo.git`
- Inspect detailed remote info including tracked branches and HEAD branch: `git remote show origin`
- Rename a remote instead of changing its URL: `git remote rename origin upstream`
- Remove an unused remote cleanly: `git remote remove old-remote`

## How it works
Git stores remote names and URLs in the local repository's `.git/config` file under `[remote "<name>"]`. `git remote set-url` updates that `url` field in place without changing your branches, commits, or working directory.

## Common mistakes
- Running `git remote add origin <new-url>` to update an existing remote, which fails with `error: remote origin already exists`; use `git remote set-url origin <new-url>` instead.
- Pasting a browser URL that includes `/tree/main` or `/issues` instead of the repository `.git` URL, which breaks subsequent `git fetch` and `git push` commands.
- Updating a remote URL to SSH (`git@github.com:...`) before adding your SSH key to the host, causing `Permission denied (publickey)` errors; test connectivity right away with `git fetch origin`.

## See also
- [git-remote](/command/git-remote)
- [git-fetch](/command/git-fetch)
- [How do I link a local Git folder to an empty remote repository URL and push it?](/how/how-connect-local-repo-to-remote)
