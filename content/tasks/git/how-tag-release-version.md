---
slug: how-tag-release-version
question: How do I mark a commit as a release version like v1.0.0 and push the tag?
alsoAsked:
  - create a git release tag and push it
  - git tag v1.0.0 command
  - how to tag a commit for deployment
  - push git tags to github
  - annotated tag vs lightweight tag git
  - tag an older commit in git
  - why didn't git push upload my tag
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-tag, git-push, git-show, git-log ]
relatedTasks: [ how-delete-or-recreate-tag, how-export-repo-zip-without-git-metadata ]
status: draft
---

## Short answer
Create an annotated tag with `git tag -a v1.0.0 -m "Release v1.0.0"` and publish it explicitly with `git push origin v1.0.0`.

```bash
git tag -a v1.0.0 -m "Release v1.0.0" && git push origin v1.0.0
```

## Platforms

### Any shell

#### Steps
1. Verify you are on the exact commit you want to release:
   ```bash
   git log --oneline -n 3
   ```
   > Prints the latest commits so you confirm `HEAD` is the release commit.

2. Create an annotated tag pointing to `HEAD`:
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   ```
   > Stores a tag object containing the tagger name, email, date, and release message; prints no output on success.

3. Inspect the tag before publishing it:
   ```bash
   git show v1.0.0 --stat
   ```
   > Prints the tag metadata, release message, and the tagged commit summary.

4. Push the tag to your remote repository:
   ```bash
   git push origin v1.0.0
   ```
   > Uploads the `v1.0.0` tag to `origin` and prints `* [new tag] v1.0.0 -> v1.0.0`.

#### Variations
- Tag a specific earlier commit instead of `HEAD`: `git tag -a v1.0.0 a1b2c3d -m "Release v1.0.0"`
- Push your branch commits along with any reachable annotated tags in one command: `git push --follow-tags`
- List existing version tags sorted by semantic version number: `git tag -l --sort=-v:refname`
- On Windows Command Prompt (`cmd.exe`), always wrap the `-m` message in double quotes (`"Release v1.0.0"`), as single quotes are not treated as argument delimiters in `cmd.exe`.

## How it works
Git supports lightweight tags (simple pointers to a commit) and annotated tags (`-a`), which create full checksummed objects storing tagger identity, date, and a message. Because standard `git push` transfers only branch refs, tags stay local until you push a specific tag name or pass `--follow-tags`.

## Common mistakes
- Running plain `git push` and wondering why the tag does not appear on GitHub; push the tag explicitly with `git push origin v1.0.0` or use `git push --follow-tags`.
- Running `git push origin --tags` carelessly, which uploads every local temporary or experimental tag on your machine; push individual release tags or use `--follow-tags` (which only pushes annotated tags reachable from pushed commits).
- Moving an already-published tag with `git tag -f` and `git push --force`—**warning:** rewriting published release tags breaks downstream builds, checksums, and teammates who already fetched the old tag. Publish a new patch tag (such as `v1.0.1`) instead whenever possible.

## See also
- [git-tag](/command/git-tag)
- [git-push](/command/git-push)
- [I put a release tag on the wrong commit—how do I delete it locally and on the remote so I can move it?](/how/how-delete-or-recreate-tag)
- [How do I export a clean zip or tarball of a release without including the .git history folder?](/how/how-export-repo-zip-without-git-metadata)
