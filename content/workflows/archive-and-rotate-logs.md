---
slug: archive-and-rotate-logs
title: Archive and Compress Old Logs
category: unix
difficulty: intermediate
tags: [logs, archiving, compression, cleanup]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: find
    note: Locate old inactive log files and verify the exact list before archiving.
  - command: tar
    note: Bundle the matched log files into a single archive file without losing paths.
  - command: gzip
    note: Compress the tar archive and verify its integrity before removing originals.
  - command: rm
    note: Delete only the archived source log files after confirming the compressed archive is valid.
relatedWorkflows: [free-up-disk-space, schedule-a-recurring-backup, find-large-files]
status: draft
---

## Overview
Keeping months of uncompressed plain-text logs wastes disk space, yet deleting them outright can break compliance or post-incident audits. This workflow locates older rotated logs, bundles and compresses them into a verified `.tar.gz` archive, and only then removes the original files. Targets Linux and macOS shells; requires write access to the log and archive directories.

## Workflow Execution

### Step 1: Identify old log files with `find`
```bash
find /var/log/myapp -maxdepth 1 -type f -name "*.log.*" -mtime +30 -ls
```
Lists rotated log files in `/var/log/myapp` last modified more than 30 days ago (`-mtime +30`) along with their sizes and timestamps. Confirm that the active `app.log` currently being written by your application is not in this list.

Running `find ... -ls` first ensures you never archive or delete today's active log file. Archiving an actively written file produces an inconsistent archive and causes disk space to stay locked if the file is unlinked while open.

### Step 2: Bundle the matched logs with `tar`
```bash
mkdir -p /var/backups/logs
find /var/log/myapp -maxdepth 1 -type f -name "*.log.*" -mtime +30 -print0 | tar --null -T - -cvf /var/backups/logs/myapp-logs-$(date +%F).tar
```
Creates an uncompressed `.tar` bundle containing every file matched by `find`, printing each archived path (`-v`). Using `-print0` with `tar --null -T -` handles spaces or special characters in filenames safely (on macOS BSD `tar`, use `tar --null -T - -cvf ...` the same way).

Creating the archive before compressing or deleting lets you inspect its exact contents cleanly and keeps the original logs untouched until you verify the backup.

### Step 3: Compress and verify the archive with `gzip`
```bash
gzip -9 /var/backups/logs/myapp-logs-$(date +%F).tar && gzip -t /var/backups/logs/myapp-logs-$(date +\%F).tar.gz && tar -tzf /var/backups/logs/myapp-logs-$(date +%F).tar.gz | head -n 20
```
Compresses the `.tar` file into `.tar.gz` at maximum compression (`-9`), tests the compressed stream for corruption (`gzip -t`), and lists the first 20 entries inside the archive (`tar -tzf`). Plain-text logs typically shrink by 80% to 95%.

Running `gzip -t` and `tar -tzf` before deleting originals is your verification checkpoint. If the disk filled up mid-compression or the archive is truncated, `gzip -t` fails loudly and prevents you from deleting the only good copy of your logs.

### Step 4: Remove the archived source logs with `rm`
```bash
find /var/log/myapp -maxdepth 1 -type f -name "*.log.*" -mtime +30 -print0 | xargs -0 -r rm -v
```
**Warning:** `rm` permanently deletes files. Only run this step after Step 3 confirms `gzip -t` succeeded with exit code `0` and the archive lists your expected files.

Removing the original uncompressed logs completes the rotation and frees the disk space immediately while preserving the verified `.tar.gz` archive in `/var/backups/logs/`.

## References
- [find command reference](/command/find)
- [tar command reference](/command/tar)
- [gzip command reference](/command/gzip)
- [rm command reference](/command/rm)
