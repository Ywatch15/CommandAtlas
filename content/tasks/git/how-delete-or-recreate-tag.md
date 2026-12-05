---
slug: how-delete-or-recreate-tag
question: I put a release tag on the wrong commit—how do I delete it locally and on the remote so I can move it?
alsoAsked:
  - delete git tag locally and remotely
  - move git tag to another commit
  - fix wrong release tag in git
  - remove pushed tag from github
  - git tag -d and push delete tag
  - recreate version tag on right commit
  - undo git tag after pushing
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-tag, git-push, git-show ]
relatedTasks: [ how-tag-release-version, how-delete-remote-branch, how-export-repo-zip-without-git-metadata ]
status: draft
---

## Short answer
Delete the local tag with `git tag -d v1.0.0`, delete the remote tag with `git push origin :refs/tags/v1.0.0`, then recreate and push the tag on the intended commit.

```bash
git tag -d v1.0.0 && git push origin :refs/tags/v1.0.0
```

## Platforms

### Any shell

#### Steps
1. Verify which commit the tag currently points to before removing it:
   ```bash
   git show v1.0.0 --stat
   ```
   > Prints the tagged commit hash and summary so you confirm it is the wrong commit.

2. Delete the tag from your local repository:
   ```bash
   git tag -d v1.0.0
   ```
   > Removes the local tag reference and prints `Deleted tag 'v1.0.0' (was <hash>)`.

3. Preview removing the tag from `origin`, then delete it remotely:
   ```bash
   git push --dry-run origin :refs/tags/v1.0.0 && git push origin :refs/tags/v1.0.0
   ```
   > Uses the full `:refs/tags/...` refspec so Git deletes only the tag (never a branch with the same name) and prints `- [deleted] v1.0.0`.

4. Recreate the annotated tag on the correct commit and push it:
   ```bash
   git tag -a v1.0.0 a1b2c3d -m "Release v1.0.0" && git push origin v1.0.0
   ```
   > Attaches `v1.0.0` to commit `a1b2c3d` and uploads the new tag to `origin`.

#### Variations
- Delete the remote tag using `--delete` (when no branch shares the same name): `git push origin --delete v1.0.0`
- Move a local-only (unpushed) tag directly in one step: `git tag -f -a v1.0.0 a1b2c3d -m "Release v1.0.0"`
- Force your teammates' local clones to pull a moved tag cleanly: `git fetch --tags --force`

## How it works
Local tags under `.git/refs/tags/` and remote tags on `origin` are independent references. Deleting a tag locally does not remove it from the remote, and pushing a newly recreated tag with the same name fails unless the remote tag is deleted first (or overwritten).

## Common mistakes
- Moving a release tag that users, package registries, or CI pipelines have already downloaded—**warning:** existing clones do not automatically overwrite local tags on a normal `git fetch`, leading to mismatched release builds and broken checksums. If a release is already public, publish a new patch tag (`v1.0.1`) instead of moving `v1.0.0`.
- Running `git push origin --delete v1.0.0` when both a branch and a tag share the name `v1.0.0`, which causes an ambiguous-ref error; always use the explicit refspec `git push origin :refs/tags/v1.0.0`.
- Forgetting to delete the remote tag before re-pushing the recreated local tag, which fails with `[rejected] v1.0.0 -> v1.0.0 (already exists)`.

## See also
- [git-tag](/command/git-tag)
- [git-push](/command/git-push)
- [How do I mark a commit as a release version like v1.0.0 and push the tag?](/how/how-tag-release-version)
- [How do I delete an old branch from GitHub after my pull request is merged?](/how/how-delete-remote-branch)
