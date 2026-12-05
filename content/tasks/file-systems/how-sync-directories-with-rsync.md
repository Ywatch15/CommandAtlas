---
slug: how-sync-directories-with-rsync
question: How do I synchronize or back up directories incrementally with rsync after previewing changes?
alsoAsked:
  - sync two folders with rsync dry run
  - incremental backup with rsync
  - mirror directory with rsync --delete safely
  - rsync preview changes before copying
  - copy changed files only with rsync
category: ssh
difficulty: intermediate
platforms: [ unix ]
commands: [ scp ]
relatedTasks: [ how-throttle-io-of-heavy-filesystem-job, how-watch-filesystem-events-live ]
status: draft
---

## Short answer
Preview changes first with `rsync -avn --delete src/ dest/`, then run `rsync -av --delete src/ dest/` once you confirm the file list is right.

```bash
rsync -avn --delete /path/to/src/ /path/to/dest/
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Dry-run (`-n`) with archive (`-a`) and verbose (`-v`) flags to preview what will be transferred or deleted.

```bash
rsync -avn --delete /path/to/src/ /path/to/dest/
```
> Shows which files would be copied, updated, or deleted without modifying `/path/to/dest/`.

2. Run the actual incremental synchronization once the preview looks right.

```bash
rsync -av --delete /path/to/src/ /path/to/dest/
```
> Transfers only new or modified files while preserving permissions, timestamps, symlinks, and directory structure, and removes files in `dest/` that no longer exist in `src/`.

3. Verify the destination directory contents match expectations.

```bash
rsync -avn --delete /path/to/src/ /path/to/dest/
```
> Produces minimal/empty transfer output when `dest/` is already in sync with `src/`.

#### Variations
- Omit `--delete` when you want additive backups that keep old or deleted files in the destination: `rsync -av /path/to/src/ /path/to/dest/`.
- Sync to or from a remote host over SSH: `rsync -avz /path/to/src/ user@host:/path/to/dest/`.
- Exclude build artifacts or temporary files: `rsync -av --exclude 'node_modules' --exclude '*.log' /path/to/src/ /path/to/dest/`.

## How it works
`rsync` compares file sizes, modification timestamps (and optionally checksums) between source and destination, transferring only changed files or delta blocks. Trailing slashes matter: a trailing slash on `src/` copies the *contents* of `src/`, whereas omitting the trailing slash creates a `src` subdirectory inside `dest/`.

## Common mistakes
- **Linux and macOS:** **Warning:** Using `--delete` with a wrong source path or accidental trailing-slash mistake can permanently delete files in the destination directory; always run `-avn --delete` first and verify paths.
- **Linux and macOS:** Mixing up `/path/to/src/` (contents of `src`) and `/path/to/src` (the `src` directory itself), producing nested `dest/src/...` paths.
- **Linux and macOS:** Running `rsync` without `-a` when you need permissions, symlinks, and timestamps preserved.

## See also
- [command](/command/scp)
- [task](/how/how-throttle-io-of-heavy-filesystem-job)
- [task](/how/how-watch-filesystem-events-live)
