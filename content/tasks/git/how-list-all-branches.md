---
slug: how-list-all-branches
question: "How do I check which branch I am on and list all local or remote branches?"
alsoAsked:
  - "show all git branches"
  - "what branch am I currently on"
  - "list remote branches from github"
  - "git see local and remote branches"
  - "check active branch name git"
  - "view branches with last commit message"
  - "why can't I see my teammate's branch in git branch"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-branch, git-fetch, git-status ]
relatedTasks: [ how-create-and-switch-branch, how-switch-to-existing-branch ]
status: draft
---

## Short answer
Run `git branch -a` to list every local and remote-tracking branch, with an asterisk (`*`) marking your active branch.

```bash
git branch -a
```

## Platforms

### Any shell

#### Steps
1. Fetch the latest branch references from the remote so the remote list is up to date:
   ```bash
   git fetch --prune
   ```
   > Downloads newly created remote branch references and removes stale tracking refs for branches deleted on the remote.

2. List all local and remote-tracking branches:
   ```bash
   git branch -a
   ```
   > Prints local branches first (with `*` beside the active branch), followed by `remotes/origin/...` entries inside a pager (press `q` to quit).

3. View each local branch alongside its tracked upstream and latest commit:
   ```bash
   git branch -vv
   ```
   > Displays each local branch, its short commit hash, upstream sync status (such as `[ahead 1]` or `[gone]`), and latest commit subject.

#### Variations
- List only local branches: `git branch`
- List only remote-tracking branches: `git branch -r`
- Print only the active branch name with no formatting (useful in shell scripts, Git 2.22+): `git branch --show-current`
- Sort branches by most recent commit first: `git branch --sort=-committerdate`

## How it works
`git branch` reads local branch references stored in `.git/refs/heads/` and remote-tracking references cached in `.git/refs/remotes/`. It only inspects your local `.git` directory, so it does not contact the remote server until you run `git fetch`.

## Common mistakes
- Expecting `git branch -a` to show a teammate's newly pushed branch without fetching first; run `git fetch` to refresh local remote-tracking refs.
- Getting stuck in the pager when the repository has many branches; press `q` to exit, or run `git --no-pager branch -a`.
- Assuming `git branch --show-current` always prints a branch name; it outputs nothing when you are in a detached `HEAD` state, so use `git status` when diagnosing detached commits.

## See also
- [git-branch](/command/git-branch)
- [git-fetch](/command/git-fetch)
- [How do I move over to another existing branch?](/how/how-switch-to-existing-branch)
- [How do I create a new branch for my feature and switch to it right away?](/how/how-create-and-switch-branch)
