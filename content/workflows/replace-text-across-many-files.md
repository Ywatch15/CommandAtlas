---
slug: replace-text-across-many-files
title: Replace Text Across Many Files Safely
category: text-processing
difficulty: intermediate
tags: [sed, grep, find, refactoring, text-processing]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: grep
    note: Search for the exact string across the tree first to inspect every match and avoid unintended hits.
  - command: find
    note: Scope the exact list of target files safely while excluding .git and binary folders.
  - command: xargs
    note: Pass null-delimited filenames cleanly so paths with spaces or special characters never break.
  - command: sed
    note: Preview the substitution first, then apply in-place edits with backups enabled.
  - command: diff
    note: Review the exact line-by-line changes against backups (or git diff) before cleaning up backup files.
relatedWorkflows: [compare-and-patch-config-files, analyze-web-server-logs, clean-up-a-csv-file]
status: draft
---

## Overview
Running a blind recursive find-and-replace across a project can corrupt `.git` metadata, modify binary assets, or replace partial words you never meant to touch. This workflow previews every match first, restricts edits to verified text files, creates automatic backups during `sed` replacement, and inspects the exact diff before finalizing. Targets Linux and macOS shells (noting the GNU vs macOS `sed -i` difference); requires write access to the target files.

## Workflow Execution

### Step 1: Preview every matching line with `grep`
```bash
grep -rn --exclude-dir=.git --exclude-dir=node_modules "old-api.example.com" ./src
```
Prints every filename, line number, and matching line containing `old-api.example.com` while skipping `.git` and `node_modules`. Check for false positives (such as comments, documentation URLs, or substring matches) before replacing anything.

Starting with `grep -rn` lets you verify your exact search term and scope while the files are still completely untouched.

### Step 2: Build the exact file list with `find`
```bash
find ./src -type f \( -name "*.conf" -o -name "*.yaml" -o -name "*.env" \) -print0
```
Locates only regular files matching your intended extensions under `./src` and emits NUL-delimited paths (`-print0`). Inspect the readable list first by temporarily dropping `-print0` (`find ./src -type f ...`) to confirm no unintended files appear.

Scoping with `find` prevents touching images, lockfiles, or `.git` objects that `sed` would corrupt if edited in place.

### Step 3: Preview the command batch safely with `xargs`
```bash
find ./src -type f \( -name "*.conf" -o -name "*.yaml" \) -print0 | xargs -0 -r grep -l "old-api.example.com"
```
Feeds the NUL-delimited paths from `find` safely into `xargs -0 -r` (handling spaces in filenames and skipping execution if zero files match) and prints only the files that actually contain the target string.

Testing the `find | xargs` pipeline with a read-only `grep -l` confirms your file selection before invoking `sed -i`.

### Step 4: Run the replacement with backup files using `sed`
```bash
find ./src -type f \( -name "*.conf" -o -name "*.yaml" \) -print0 | xargs -0 -r sed -i.bak 's|old-api\.example\.com|new-api.example.com|g'
```
**Warning:** In-place `sed -i` overwrites files directly. Passing `-i.bak` (with no space between `-i` and `.bak`) works identically on both GNU/Linux and macOS/BSD `sed` and saves an untouched `.bak` copy of every file before editing. Using `|` as the delimiter avoids escaping slashes in URLs, and escaping dots (`\.`) matches literal periods instead of any character.

Creating `.bak` files gives you an instant rollback path even outside a Git repository.

### Step 5: Verify every change with `diff`
```bash
diff -u ./src/app.conf.bak ./src/app.conf
```
Shows a unified line-by-line diff between the backup and the modified file (or run `git diff` if the directory is a Git repository). Once every replacement looks right, preview and remove the `.bak` files cleanly (`find ./src -type f -name "*.bak" -ls`, then `find ./src -type f -name "*.bak" -delete`).

Inspecting the diff catches accidental over-replacements immediately while the `.bak` originals are still sitting right next to each file.

## References
- [grep command reference](/command/grep)
- [find command reference](/command/find)
- [xargs command reference](/command/xargs)
- [sed command reference](/command/sed)
- [diff command reference](/command/diff)
