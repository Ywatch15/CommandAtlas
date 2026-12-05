---
slug: how-find-and-clean-broken-symlinks
question: How do I locate broken symbolic links across a directory tree and remove them safely?
alsoAsked:
  - find broken symlinks in linux
  - delete dead soft links safely
  - locate dangling symbolic links
  - remove broken links under directory
  - find -L -type l broken symlinks
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, rm ]
relatedTasks: [ how-create-hard-link-vs-symlink ]
status: draft
---

## Short answer
Run `find -L /path/to/dir -xtype l` to list broken symbolic links first, then remove only verified broken links with `find -L /path/to/dir -xtype l -delete`.

```bash
find -L /path/to/dir -xtype l
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview all broken symbolic links under the target directory without modifying anything.

```bash
find -L /path/to/dir -xtype l
```
> Prints the path of every symbolic link whose target does not exist, outputting nothing if no broken links are found.

2. Inspect the target each broken link points to before deleting.

```bash
find -L /path/to/dir -xtype l -exec ls -ld {} +
```
> Shows full link details and `-> <target>` paths for each broken symlink so you can confirm it is safe to remove.

3. Remove the listed broken symbolic links.

```bash
find -L /path/to/dir -xtype l -delete
```
> Deletes each broken symbolic link entry from the filesystem and exits with status `0`.

#### Variations
- Remove broken links interactively with confirmation prompts: `find -L /path/to/dir -xtype l -exec rm -i {} +`.
- On BSD/macOS where `-xtype` behavior can differ, test with `find -L /path/to/dir -type l` and inspect targets carefully before deleting.
- Restrict search depth with `-maxdepth 2` when scanning large trees.

## How it works
When `-L` follows symbolic links during traversal, `-xtype l` matches entries that are symbolic links whose resolved target cannot be found (or form a loop). Removing the symlink unlinks only the link file itself and does not touch any target directory or file.

## Common mistakes
- **Linux and macOS:** **Warning:** Never run `rm -rf` on a symlink without trailing-slash awareness or broad globs—always preview matches with `find ... -xtype l` first and delete only confirmed broken links.
- **Linux and macOS:** Running `find` without `-L` or `-xtype l` can miss broken links or match valid symlinks instead.
- **Linux and macOS:** Deleting a symlink to a directory removes the link, not the directory contents—unless you mistakenly pass a trailing slash or run a recursive delete on the wrong path.

## See also
- [command](/command/find)
- [command](/command/rm)
- [task](/how/how-create-hard-link-vs-symlink)
