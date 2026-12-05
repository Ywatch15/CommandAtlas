---
slug: how-embed-external-repo-as-subfolder
question: How do I pull an external Git repository into a subfolder of my repo and keep syncing updates?
alsoAsked:
  - include another git repo inside a subdirectory
  - git subtree add and pull tutorial
  - embed external library repo without git submodules
  - sync updates from external repository into subfolder
  - git subtree add prefix squash
  - pull third party git repo into libs folder
  - push subfolder edits back to upstream git subtree
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-subtree, git-remote, git-status, git-log ]
relatedTasks: [ how-extract-subfolder-into-new-repo, how-connect-local-repo-to-remote, how-merge-feature-into-main ]
status: draft
---

## Short answer
Run `git subtree add --prefix=<subfolder> <repo-url> <branch> --squash` to vendor an external repository into a directory inside your repo, and pull future upstream updates with `git subtree pull`.

```bash
git subtree add --prefix=libs/shared-ui https://github.com/org/shared-ui.git main --squash
```

## Platforms

### Any shell

#### Steps
1. Verify your working directory is clean (required by `git subtree`) and confirm `git subtree` is installed:
   ```bash
   git status && git subtree --help
   ```
   > Confirms no uncommitted edits exist and that your Git installation includes the `subtree` subcommand (bundled by default in Git for Windows and Homebrew Git on macOS; some minimal Linux packages require installing `git-subtree` separately).

2. Optional: register the external repository as a named remote so future pulls stay short:
   ```bash
   git remote add shared-ui https://github.com/org/shared-ui.git
   ```
   > Saves `shared-ui` as a remote alias in `.git/config`; prints no output on success.

3. Embed the external repository's `main` branch under `libs/shared-ui` as a squashed history import:
   ```bash
   git subtree add --prefix=libs/shared-ui shared-ui main --squash
   ```
   > Creates `libs/shared-ui/`, copies all files from `shared-ui/main`, and records a squashed merge commit inside your repository.

4. Later, pull new upstream commits from the external repository into the exact same prefix:
   ```bash
   git subtree pull --prefix=libs/shared-ui shared-ui main --squash
   ```
   > Fetches upstream updates from `shared-ui/main` and merges them cleanly into `libs/shared-ui/`.

#### Variations
- Keep the full individual commit history of the external repo instead of squashing (omit `--squash` consistently on every `add` and `pull`): `git subtree add --prefix=libs/shared-ui shared-ui main`
- Push local bug fixes you made inside `libs/shared-ui` back upstream to a branch on the external repository: `git subtree push --prefix=libs/shared-ui shared-ui feat/fix-from-app`
- Use the full repository URL directly without adding a named remote: `git subtree pull --prefix=libs/shared-ui https://github.com/org/shared-ui.git main --squash`

## How it works
Unlike submodules (which only store a pointer to an external commit and require extra clone flags), `git subtree` merges the external repository's actual files and commit metadata directly into a subdirectory of your repository. Teammates who clone your repo receive all files immediately with plain `git clone`, while `--squash` collapses the external repo's history into a single commit per import or pull.

## Common mistakes
- Mixing `--squash` on `git subtree add` with no `--squash` on a later `git subtree pull` (or vice versa), which confuses merge-base tracking and causes unnecessary conflicts; pick one mode and document the exact `git subtree pull` command in your project README.
- Changing the `--prefix` path between `add` and `pull` (or adding a trailing slash inconsistently); always pass the exact same `--prefix=libs/shared-ui` path for every subtree operation.
- Running `git subtree add` or `git subtree pull` when your working directory has modified or staged files, which aborts with `Working tree has modifications. Cannot add.`; commit or stash your edits first.

## See also
- [git-subtree](/command/git-subtree)
- [git-remote](/command/git-remote)
- [How do I split a subfolder and its commit history out of a monorepo into its own standalone repository?](/how/how-extract-subfolder-into-new-repo)
- [How do I link a local Git folder to an empty remote repository URL and push it?](/how/how-connect-local-repo-to-remote)
