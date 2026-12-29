---
slug: err-git-repository-not-found
title: "remote: Repository not found."
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "remote: Repository not found."
- "fatal: repository '<x>' not found"
alsoSeenAs:
- git clone or push says repository not found
- github says remote repository not found even though it exists
- private repo not found on git push
- wrong github account logged in repository not found
commands: [git-clone, git-remote, git-push, git-fetch]
relatedTasks: [how-check-or-change-remote-url, how-connect-local-repo-to-remote, how-delete-remote-branch]
relatedErrors: [err-git-remote-origin-already-exists, err-git-failed-to-push-some-refs]
status: draft
---

## What it means
The remote Git host (such as GitHub or GitLab) rejected the request either because the repository URL does not exist, or because the account you authenticated with does not have permission to view that private repository. Hosting platforms intentionally return `Repository not found` for unauthorized private repos to avoid leaking their existence.

## Likely causes
1. There is a typo in the organization name, repository name, or URL path.
2. You are authenticated with the wrong GitHub/GitLab account (for example, a cached personal credential in Credential Manager or macOS Keychain when accessing a work repo).
3. Your personal access token (PAT) or SSH key lacks read/write access to the private repository.
4. The repository was renamed, transferred to another owner, or deleted.

## How to fix it

### 1. Check the exact remote URL configured in your repo
```bash
git remote -v
```
> Prints the fetch and push URLs. Compare the exact spelling and case of the owner and repo name against the repository page in your browser.

### 2. Test which account your SSH key authenticates as (for SSH URLs)
```bash
ssh -T git@github.com
```
> Prints `Hi <username>! You've successfully authenticated...`. Confirm `<username>` is the account that has access to the repository (for GitLab, test `ssh -T git@gitlab.com`).

### 3. Fix a mistyped URL or switch between HTTPS and SSH
```bash
git remote set-url origin git@github.com:org/correct-repo.git && git fetch origin
```
> Updates `origin` and tests read access immediately.

### 4. Clear stale cached HTTPS credentials if using the wrong account
```bash
printf "protocol=https\nhost=github.com\n\n" | git credential reject
```
> Erases the cached `github.com` credential from your configured Git credential helper so the next `git fetch` or `git push` prompts for the right account and token.

## Platform notes
- **PowerShell and cmd:** On Windows, you can also inspect or remove saved `git:https://github.com` entries in Windows Credential Manager (Control Panel > Credential Manager > Windows Credentials), or run `git credential-manager github list` if using Git Credential Manager.
- **macOS:** Stale HTTPS credentials live in Keychain Access under `github.com`.

## Prevent it
- Copy clone URLs directly from the repository's Code button instead of typing them manually.
- Use separate SSH `Host` aliases in `~/.ssh/config` when juggling personal and work GitHub/GitLab accounts on one machine.

## See also
- [git-remote](/command/git-remote)
- [git-clone](/command/git-clone)
- [git-push](/command/git-push)
- [git-fetch](/command/git-fetch)
