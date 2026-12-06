---
slug: write-a-safe-backup-script
title: Write a Safe Backup Script
category: shell-scripting
difficulty: intermediate
tags: [bash, scripting, backup, trap, tar]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: function
    note: Organize logging and cleanup logic into reusable shell functions at the top of the script.
  - command: getopts
    note: Parse source, destination, and dry-run flags cleanly so the script is safe to reuse.
  - command: trap
    note: Register an EXIT trap to clean up temporary files automatically even on errors or Ctrl+C.
  - command: tar
    note: Write the compressed backup to a temporary file first and move it into place only on success.
  - command: exit
    note: Return explicit zero or non-zero exit codes so cron and CI jobs detect failures accurately.
relatedWorkflows: [parse-script-arguments, schedule-a-recurring-backup, archive-and-rotate-logs]
status: draft
---

## Overview
Quick one-line backup scripts often overwrite good backups with empty archives when a disk fills up, leave temp files scattered in `/tmp` after a crash, or fail silently without notifying cron. This workflow builds a defensive Bash backup script piece by piece using strict error handling, functions, flag parsing, automatic temp-file cleanup, and atomic archive creation. Targets Linux and macOS Bash shells (`bash` 4+); requires write access to the destination backup directory.

## Workflow Execution

### Step 1: Structure reusable helpers with `function`
```bash
#!/usr/bin/env bash
set -euo pipefail

log() { printf '[%s] %s\n' "$(date '+\%F \%T')" "$*"; }
usage() { printf 'Usage: %s -s <source_dir> -d <dest_dir> [-n]\n' "$0" >&2; }
```
Enables strict mode (`set -euo pipefail`) so errors, unset variables, and failed pipes stop execution immediately, then defines concise `log` and `usage` functions for consistent timestamped output.

Defining helper functions at the top keeps validation, logging, and error messages uniform throughout the script instead of repeating `echo` boilerplate.

### Step 2: Parse flags safely with `getopts`
```bash
src="" dest="" dry_run=0
while getopts ":s:d:nh" opt; do
  case "$opt" in
    s) src="$OPTARG" ;;
    d) dest="$OPTARG" ;;
    n) dry_run=1 ;;
    h) usage; exit 0 ;;
    *) usage; exit 2 ;;
  esac
done
[[ -d "$src" && -n "$dest" ]] || { usage; exit 2; }
```
Reads `-s` (source folder), `-d` (destination folder), and optional `-n` (dry-run preview), rejecting unknown flags or missing paths before any filesystem work begins.

Adding a `-n` dry-run flag and validating `[[ -d "$src" ]]` upfront prevents running `tar` against a mistyped or unmounted source path.

### Step 3: Guarantee temporary file cleanup with `trap`
```bash
tmp_archive="$(mktemp "${TMPDIR:-/tmp}/backup.XXXXXX.tar.gz")"
cleanup() { rm -f -- "$tmp_archive"; }
trap cleanup EXIT
```
Creates a unique temporary archive file and registers `cleanup` on the `EXIT` signal so Bash automatically deletes `$tmp_archive` whether the script finishes normally, hits an error, or is interrupted with `Ctrl+C`.

Registering `trap cleanup EXIT` immediately after `mktemp` ensures failed or interrupted backups never leak partial gigabyte files in `/tmp`.

### Step 4: Build and verify the archive atomically with `tar`
```bash
mkdir -p -- "$dest"
final_archive="$dest/backup-$(date '+%Y%m%d-%H%M%S').tar.gz"
if (( dry_run )); then
  log "Dry run: would archive '$src' -> '$final_archive'"
else
  tar -czf "$tmp_archive" -C "$(dirname "$src")" "$(basename "$src")"
  gzip -t "$tmp_archive"
  mv -- "$tmp_archive" "$final_archive"
  log "Backup written and verified: $final_archive"
fi
```
Creates the compressed archive inside `$tmp_archive`, verifies gzip integrity (`gzip -t`), and only moves it to `$final_archive` once verified.

Writing to a temp file and moving it into place atomically ensures `$dest` never contains a half-written, corrupted `.tar.gz` if the disk fills up mid-run.

### Step 5: Return clear status codes with `exit`
```bash
exit 0
```
Exits explicitly with `0` on success (while validation errors in Step 2 exited `2`, and any failed `tar` or `gzip -t` under `set -e` exits non-zero automatically). Test your completed script first with `bash backup.sh -s ./project -d ./backups -n` before running without `-n`.

Returning accurate exit codes lets `cron`, `systemd`, or monitoring wrappers alert immediately when a scheduled backup fails.

## References
- [function command reference](/command/function)
- [getopts command reference](/command/getopts)
- [trap command reference](/command/trap)
- [tar command reference](/command/tar)
- [exit command reference](/command/exit)
