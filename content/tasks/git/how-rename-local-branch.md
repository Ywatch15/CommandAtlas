---
slug: how-rename-local-branch
question: How do I rename a local branch I misspelled?
alsoAsked:
  - change name of current git branch
  - fix typo in git branch name
  - git rename branch locally and on github
  - git branch -m new name
  - rename another branch without switching to it
  - change master branch name to main
  - update misspelled branch name git
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-branch, git-push, git-status ]
relatedTasks: [ how-list-all-branches, how-delete-local-branch, how-delete-remote-branch ]
status: draft
---

## Short answer
Run `git branch -m <new-name>` to rename the branch you are currently on, or `git branch -m <old-name> <new-name>` to rename another local branch.

```bash
git branch -m feat/correct-name
```

## Platforms

### Any shell

#### Steps
1. Check your active branch and existing branch names so you do not collide with an existing branch:
   ```bash
   git branch
   ```
   > Lists all local branches with `*` beside the active branch.

2. Rename the current branch:
   ```bash
   git branch -m feat/user-profile
   ```
   > Renames the branch reference in `.git/refs/heads/` and prints no output on success.

3. Verify the new branch name:
   ```bash
   git status
   ```
   > Displays `On branch feat/user-profile`.

4. If you already pushed the misspelled branch to a remote, push the new name and remove the old remote branch:
   ```bash
   git push -u origin feat/user-profile && git push origin --delete feat/usr-proflie
   ```
   > Publishes the renamed branch with updated upstream tracking and deletes the old misspelled branch on `origin`.

#### Variations
- Rename a different local branch without switching to it first: `git branch -m old-typo-name new-clean-name`
- Update a branch's upstream after renaming if it was still tracking the old remote branch name: `git branch --unset-upstream && git push -u origin feat/user-profile`
- Rename a branch with a case-only change on case-insensitive filesystems (macOS or Windows) if an older Git version rejects it: rename in two steps (`git branch -m temp-name && git branch -m Feat/User-Profile`).

## How it works
`git branch -m` (move) renames the local branch reference file, preserves its commit history and reflog, and updates `HEAD` if it is the active branch. Because local branches and remote branches are independent refs, renaming locally does not automatically rename the branch on a remote server.

## Common mistakes
- Using uppercase `-M` (`git branch -M <new-name>`) without checking existing branches—**warning:** `-M` forcefully overwrites an existing branch with the same name and drops its previous tip pointer. Check `git branch` first and use lowercase `-m` so Git warns you if the target name already exists.
- Running plain `git push` after renaming a branch that was already pushed; Git may still push to the old upstream branch name until you push with `-u origin <new-name>` and delete the old remote branch.
- Renaming a branch that has an open pull request on GitHub without checking PR settings; deleting the old remote branch immediately closes an open PR unless you rename the branch through the host's UI first.

## See also
- [git-branch](/command/git-branch)
- [git-push](/command/git-push)
- [How do I check which branch I am on and list all local or remote branches?](/how/how-list-all-branches)
- [How do I delete an old branch from GitHub after my pull request is merged?](/how/how-delete-remote-branch)
