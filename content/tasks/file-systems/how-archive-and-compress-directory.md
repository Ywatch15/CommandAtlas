---
slug: how-archive-and-compress-directory
question: How do I bundle and compress a directory into .tar.gz or extract it into a specific path?
alsoAsked:
  - compress folder to tar.gz in linux
  - extract tar.gz to specific directory
  - create tar gz archive from folder
  - untar file into folder with -C
  - tar -czf and tar -xzf examples
category: unix
difficulty: beginner
platforms: [ unix ]
commands: [ tar, mkdir ]
relatedTasks: [ how-throttle-io-of-heavy-filesystem-job, how-split-and-rejoin-large-files ]
status: draft
---

## Short answer
Create a `.tar.gz` archive with `tar -czf archive.tar.gz my_dir`, and extract it into a target directory with `mkdir -p dest_dir && tar -xzf archive.tar.gz -C dest_dir`.

```bash
tar -czf project-backup.tar.gz my_project
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Bundle and gzip-compress `my_project` into `project-backup.tar.gz`.

```bash
tar -czf project-backup.tar.gz my_project
```
> Creates (`-c`) `project-backup.tar.gz` (`-f`) using gzip compression (`-z`) containing `my_project` and exits with status `0`.

2. Create the destination folder and extract the archive into it (`-C`).

```bash
mkdir -p /tmp/restored && tar -xzf project-backup.tar.gz -C /tmp/restored
```
> Ensures `/tmp/restored` exists and extracts (`-x`) the compressed archive contents into `/tmp/restored`.

3. List the extracted files to confirm the output path.

```bash
ls -la /tmp/restored
```
> Shows the extracted directory or files inside `/tmp/restored`.

#### Variations
- Preview archive contents before extracting: `tar -tzf project-backup.tar.gz`.
- Exclude unwanted directories while archiving: `tar --exclude='*.log' -czf project-backup.tar.gz my_project`.
- Use `-xzvf` when you want verbose output listing each file as it extracts.

## How it works
`tar` packs multiple files and directories with metadata (permissions, timestamps, paths) into a single tape-archive stream, and `-z` filters that stream through `gzip` compression on creation or decompression on extraction. `-C <dir>` changes directory to `<dir>` before extracting.

## Common mistakes
- **Linux and macOS:** **Warning:** Extracting an archive from an untrusted source or with unexpected leading paths can overwrite existing files in the target directory; inspect contents first with `tar -tzf archive.tar.gz` and extract into a dedicated folder with `-C`.
- **Linux and macOS:** Swapping the argument order after `-f` (for example `tar -czf my_project archive.tar.gz`), which overwrites `my_project` as the archive file.
- **Linux and macOS:** Passing `-C` to a non-existent directory without creating it first (`mkdir -p`), causing extraction to fail.

## See also
- [command](/command/tar)
- [command](/command/mkdir)
- [task](/how/how-throttle-io-of-heavy-filesystem-job)
- [task](/how/how-split-and-rejoin-large-files)
