---
slug: how-create-and-switch-branch
question: "How do I create a new branch for my feature and switch to it right away?"
alsoAsked:
  - "make a new git branch and checkout to it"
  - "git create branch and move to it"
  - "start a feature branch from main"
  - "how to open a new branch in git"
  - "git switch create branch command"
  - "branch off current commit in one step"
  - "create new branch without leaving terminal"
  - "make separate branch for my changes"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-switch, git-checkout, git-branch, git-status ]
relatedTasks: [ how-list-all-branches, how-switch-to-existing-branch, how-merge-feature-into-main ]
status: draft
---

## Short answer
Run `git switch -c <branch-name>` to create a new branch from your current commit and switch to it immediately.

```bash
git switch -c feat/user-login
```

## Platforms

### Any shell

#### Steps
1. Check which branch you are currently on so you branch from the right base:
   ```bash
   git status
   ```
   > Displays your active branch name and confirms whether any uncommitted changes are present.

2. Create the new branch and switch to it in one command:
   ```bash
   git switch -c feat/user-login
   ```
   > Creates `feat/user-login` at the current commit, moves `HEAD` to it, and prints `Switched to a new branch 'feat/user-login'`.

3. Verify the active branch:
   ```bash
   git branch
   ```
   > Lists all local branches with an asterisk (`*`) next to `feat/user-login`.

#### Variations
- Use the older equivalent on Git versions before 2.23: `git checkout -b feat/user-login`
- Create the branch starting from another branch or commit instead of the current one: `git switch -c hotfix/nav main`
- Create a branch without switching to it yet: `git branch feat/user-login`
- Push the new branch to `origin` and set upstream tracking right away: `git push -u origin feat/user-login`

## How it works
`git switch -c` creates a new branch pointer under `.git/refs/heads/` referencing your current commit, then updates `HEAD` to point to that branch. Because a branch is just a lightweight reference, your existing uncommitted edits stay intact in the working tree.

## Common mistakes
- Branching while still on another unfinished feature branch instead of `main`, which carries unrelated commits into your new branch; check `git status` or pass `main` explicitly as the start point (`git switch -c feat/login main`).
- Using spaces or invalid characters (such as `..` or `~`) in branch names, which causes Git to reject the name; use lowercase words separated by hyphens or slashes.
- Running `git switch -C <existing-branch>` by mistake—**warning:** uppercase `-C` forcefully resets an existing branch to your current commit and drops its previous tip from the branch pointer. Check existing names with `git branch` first, and use lowercase `-c` so Git refuses to overwrite an existing branch.

## See also
- [git-switch](/command/git-switch)
- [git-checkout](/command/git-checkout)
- [git-branch](/command/git-branch)
- [How do I check which branch I am on and list all local or remote branches?](/how/how-list-all-branches)
- [How do I move over to another existing branch?](/how/how-switch-to-existing-branch)
