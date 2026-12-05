---
slug: how-switch-to-existing-branch
question: "How do I move over to another existing branch?"
alsoAsked:
  - "change git branch to main"
  - "git switch to another branch"
  - "checkout existing remote branch"
  - "go back to previous git branch"
  - "move to teammate's branch locally"
  - "git swap branches"
  - "how do I leave this branch and go to develop"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-switch, git-checkout, git-branch, git-fetch, git-status ]
relatedTasks: [ how-list-all-branches, how-create-and-switch-branch, how-merge-feature-into-main ]
status: draft
---

## Short answer
Run `git switch <branch-name>` to move your working tree and `HEAD` over to another existing local or remote-tracking branch.

```bash
git switch main
```

## Platforms

### Any shell

#### Steps
1. Check for uncommitted edits that might conflict with the target branch:
   ```bash
   git status
   ```
   > Lists modified or staged files so you can commit or stash them if they overlap with changes on the target branch.

2. Switch to the target branch:
   ```bash
   git switch develop
   ```
   > Updates your working directory files to match `develop` and prints `Switched to branch 'develop'`.

3. If the branch only exists on the remote, fetch first and switch to it by short name:
   ```bash
   git fetch origin && git switch feature-api
   ```
   > Downloads remote refs, creates a local `feature-api` branch tracking `origin/feature-api`, and switches to it.

#### Variations
- Jump back to the branch you were just on: `git switch -`
- Use the older command on Git versions before 2.23: `git checkout develop`
- Explicitly track a remote branch when multiple remotes share the same branch name: `git switch --track origin/feature-api`

## How it works
`git switch` updates `HEAD` to point to the target branch ref and replaces tracked files in your working tree to match that branch's latest commit. If no local branch matches the name but exactly one remote has a branch with that name, Git automatically creates a local tracking branch for it.

## Common mistakes
- Switching branches while uncommitted local changes touch files that differ on the target branch, which causes Git to abort with `Your local changes to the following files would be overwritten by checkout`; commit your work or run `git stash` first.
- Running `git switch --discard-changes <branch>` (or `git checkout -f <branch>`) to force the switch—**warning:** this permanently deletes uncommitted local modifications. Inspect changes with `git diff` or save them with `git stash` before switching.
- Running `git checkout origin/feature-api` instead of `git switch feature-api`, which leaves you in a detached `HEAD` state instead of creating a local tracking branch.

## See also
- [git-switch](/command/git-switch)
- [git-checkout](/command/git-checkout)
- [How do I check which branch I am on and list all local or remote branches?](/how/how-list-all-branches)
- [How do I create a new branch for my feature and switch to it right away?](/how/how-create-and-switch-branch)
