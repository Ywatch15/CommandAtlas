---
slug: how-export-repo-zip-without-git-metadata
question: How do I export a clean zip or tarball of a release without including the .git history folder?
alsoAsked:
  - export git repo as zip without .git folder
  - git archive zip release tag
  - create clean source code archive from git
  - package git branch into tar.gz without git metadata
  - zip tracked files only from git repo
  - download clean copy of project without untracked files
  - git archive output tarball
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-archive, git-tag ]
relatedTasks: [ how-tag-release-version, how-shallow-clone-huge-repo, how-delete-or-recreate-tag ]
status: draft
---

## Short answer
Run `git archive --format=zip --output=release.zip <ref>` to package the tracked files of a tag, branch, or commit into a clean archive with no `.git` folder or untracked clutter.

```bash
git archive --format=zip --prefix=my-app-v1.0.0/ --output=my-app-v1.0.0.zip v1.0.0
```

## Platforms

### Any shell

#### Steps
1. Verify the tag or branch you want to export:
   ```bash
   git tag -l --sort=-v:refname
   ```
   > Lists your existing tags newest-first so you confirm the exact ref name (such as `v1.0.0` or `HEAD`).

2. Export the release into a clean zip file nested inside a top-level folder:
   ```bash
   git archive --format=zip --prefix=my-app-v1.0.0/ --output=my-app-v1.0.0.zip v1.0.0
   ```
   > Creates `my-app-v1.0.0.zip` containing only tracked files at `v1.0.0` under a clean `my-app-v1.0.0/` root directory, with no `.git` directory or local untracked files; prints no output on success.

3. Verify the archive contents before sharing or uploading it:
   ```bash
   unzip -l my-app-v1.0.0.zip
   ```
   > Lists every archived file path (on Windows PowerShell without `unzip`, inspect with `tar -tf my-app-v1.0.0.zip`).

#### Variations
- Export a gzip-compressed tarball instead of a zip file: `git archive --format=tar.gz --prefix=my-app-v1.0.0/ --output=my-app-v1.0.0.tar.gz v1.0.0`
- Export the current commit (`HEAD`) of a specific subdirectory only: `git archive --format=zip --output=web-bundle.zip HEAD apps/web`
- List all archive formats supported by your Git installation: `git archive --list`

## How it works
`git archive` reads the tree directly from Git's object database for the specified commit, branch, or tag rather than zipping your working directory. As a result, it automatically excludes `.git/`, untracked files, `.env` secrets, and uncommitted edits, and honors any `export-ignore` rules defined in `.gitattributes`.

## Common mistakes
- Forgetting the trailing slash on `--prefix=my-app-v1.0.0/`; without the trailing `/`, Git prepends the text directly onto filenames (`my-app-v1.0.0README.md`) instead of placing them inside a directory.
- Writing the output archive directly inside the repository folder and accidentally committing it later; write it to `../my-app-v1.0.0.zip` or add `*.zip` to `.gitignore`.
- Expecting uncommitted local edits to appear in `git archive HEAD`; `git archive` only packages committed snapshots, so commit your changes first (or create a release tag).

## See also
- [git-archive](/command/git-archive)
- [git-tag](/command/git-tag)
- [How do I mark a commit as a release version like v1.0.0 and push the tag?](/how/how-tag-release-version)
- [This repository is massive and takes forever to clone—how do I download only the latest commit or a single branch?](/how/how-shallow-clone-huge-repo)
