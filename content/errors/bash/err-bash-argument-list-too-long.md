---
slug: err-bash-argument-list-too-long
title: "bash: <x>: Argument list too long"
tool: bash
category: bash
platforms: [unix]
difficulty: intermediate
signatures:
- "bash: <x>: Argument list too long"
- "bash: /bin/rm: Argument list too long"
- "bash: /bin/mv: Argument list too long"
- "bash: /bin/grep: Argument list too long"
alsoSeenAs:
- bash rm argument list too long
- linux too many files wildcard glob argument list too long
- mv or cp argument list too long
- grep argument list too long on large directory
commands: [bash, shopt, exec]
relatedTasks: [how-add-folder-to-path-permanently, how-chain-commands-only-if-previous-succeeds]
relatedErrors: [err-bash-too-many-arguments, err-bash-ambiguous-redirect]
status: draft
---

## What it means
When Bash expanded a wildcard glob (like `*.log` or `*`) before calling an external command (`rm`, `mv`, `cp`, `grep`), the combined size of the command arguments plus your environment variables exceeded the kernel's `ARG_MAX` limit (typically ~2 MB on Linux, ~1 MB on macOS).

## Likely causes
1. A directory contains tens or hundreds of thousands of files (such as cache, session, or log files) and you ran `rm *.log` or `mv * archive/`.
2. A command substitution (`grep pattern $(find . -type f)`) expanded thousands of file paths onto a single command line.
3. Large exported shell environment variables reduced the remaining space available under `ARG_MAX`.

## How to fix it

### 1. Check the kernel ARG_MAX limit and file count first
```bash
getconf ARG_MAX
find . -maxdepth 1 -name '*.log' | wc -l
```
> Shows your system's byte ceiling for command arguments and how many files matched your pattern without overflowing the shell.

### 2. Use find -exec ... + to batch files safely into chunks
```bash
find . -maxdepth 1 -name '*.log' -exec mv -t archive/ {} +
```
> `find` automatically splits matched paths into kernel-safe batches and handles spaces in filenames cleanly (on macOS, where `mv -t` is unavailable, use `find . -maxdepth 1 -name '*.log' -exec mv {} archive/ \;`).

### 3. Delete large sets of files safely with find -delete
```bash
find . -maxdepth 1 -type f -name '*.tmp' -print | head -n 10
find . -maxdepth 1 -type f -name '*.tmp' -delete
```
> **Warning:** `find ... -delete` permanently deletes every matched file with no trash recovery. Always run the preview command with `-print` first and place `-delete` at the very end of the `find` expression.

### 4. Use null-delimited xargs for arbitrary pipelines
```bash
find . -type f -name '*.log' -print0 | xargs -0 grep -l "ERROR"
```
> Pipes filenames safely using null bytes (`-print0` / `-0`) and splits them into batches that never exceed `ARG_MAX`, even if filenames contain spaces or quotes.

## Platform notes
- **Linux vs macOS:** macOS has a smaller default `ARG_MAX` (often `1048576` bytes vs `2097152` on Linux) and BSD `mv`/`cp` do not support GNU `-t <dir>`. Use `xargs -0 -I {}` or `-exec ... \;` when writing macOS-compatible commands.

## Prevent it
- Use `find ... -print0 | xargs -0` or `find ... -exec ... {} +` in scripts whenever processing directories whose file count can grow unbounded.
- For recursive text searches, run `grep -r "ERROR" .` directly instead of expanding `grep "ERROR" */*`.

## See also
- [bash](/command/bash)
- [shopt](/command/shopt)
- [exec](/command/exec)
