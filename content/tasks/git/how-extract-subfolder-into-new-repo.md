---
slug: how-extract-subfolder-into-new-repo
question: How do I split a subfolder and its commit history out of a monorepo into its own standalone repository?
alsoAsked:
  - extract subdirectory into separate git repo keeping history
  - split folder out of monorepo into new repository
  - git subtree split prefix branch
  - move one package from monorepo to its own github repo
  - preserve git log when separating subfolder into new repo
  - turn subdirectory into independent git project
  - git subtree split and push to new repo
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-subtree, git-init, git-pull, git-push, git-remote, git-log, git-rm, git-commit ]
relatedTasks: [ how-embed-external-repo-as-subfolder, how-connect-local-repo-to-remote ]
status: draft
---

## Short answer
Run `git subtree split --prefix=<subfolder> -b <new-branch>` inside the monorepo to build a clean standalone history branch for that directory, then pull or push that branch into a new repository.

```bash
git subtree split --prefix=packages/payments -b payments-extracted
```

## Platforms

### Any shell

#### Steps
1. Inside the monorepo, extract every commit that touched `packages/payments` into a new standalone branch:
   ```bash
   git subtree split --prefix=packages/payments -b payments-extracted
   ```
   > Replays only commits affecting `packages/payments` with that folder promoted to the repository root, creating a new branch `payments-extracted` without altering `main` or deleting any files.

2. Create a new standalone repository directory alongside your monorepo and initialize it:
   ```bash
   mkdir ../payments-repo && cd ../payments-repo && git init -b main
   ```
   > Creates and initializes an empty repository in `../payments-repo` on branch `main`.

3. Pull the extracted history branch from your local monorepo into the new repository:
   ```bash
   git pull ../monorepo payments-extracted
   ```
   > Imports the complete filtered commit history and files of `packages/payments` directly into the root of `../payments-repo`.

4. Verify the extracted files and commit log before linking a remote and pushing:
   ```bash
   git log --oneline -n 10 && git remote add origin https://github.com/org/payments.git && git push -u origin main
   ```
   > Confirms only the subfolder's commit history is present, links the new GitHub remote, and publishes `main`.

#### Variations
- Push the split branch straight from the monorepo to an empty remote repository without creating an intermediate local folder: `git push https://github.com/org/payments.git payments-extracted:main`
- Speed up repeated splits on large monorepos by recording synthetic split checkpoints with `--rejoin`: `git subtree split --prefix=packages/payments --rejoin -b payments-extracted`
- After confirming the new repository is safely pushed, preview and remove the old folder from the monorepo: `git rm -r --dry-run packages/payments && git rm -r packages/payments && git commit -m "Remove extracted packages/payments"`

## How it works
`git subtree split` walks your repository's commit graph, filters out commits that did not touch `--prefix`, rewrites each matching commit's tree so the subfolder becomes the root directory, and attaches the resulting synthetic history to the branch specified by `-b`. Your original monorepo branch and working directory remain completely untouched.

## Common mistakes
- Deleting `packages/payments` from the monorepo before verifying the new standalone repository's files and history—**warning:** always inspect `git log` and confirm `git push` succeeded in the new repository, and run `git rm -r --dry-run packages/payments` before removing the original directory.
- Including a leading `./` or trailing `/` inconsistently in `--prefix` (for example, `--prefix=./packages/payments/`); use a clean repo-relative path like `--prefix=packages/payments`.
- Expecting `git subtree split` to follow files that were previously renamed or moved into `packages/payments` from another folder; `git subtree split` tracks the exact prefix path, so check the resulting `git log` in the extracted repo if the directory was renamed earlier in history.
- Running `git subtree` on a minimal Linux install where it is packaged separately; verify availability first with `git subtree --help` (Git for Windows and Homebrew Git on macOS bundle it automatically).

## See also
- [git-subtree](/command/git-subtree)
- [git-init](/command/git-init)
- [git-push](/command/git-push)
- [How do I pull an external Git repository into a subfolder of my repo and keep syncing updates?](/how/how-embed-external-repo-as-subfolder)
- [How do I link a local Git folder to an empty remote repository URL and push it?](/how/how-connect-local-repo-to-remote)
