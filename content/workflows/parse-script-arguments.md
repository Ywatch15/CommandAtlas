---
slug: parse-script-arguments
title: Parse Script Arguments Cleanly
category: shell-scripting
difficulty: intermediate
tags: [bash, getopts, scripting, arguments, cli]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: getopts
    note: Loop over short CLI options and flags cleanly, capturing option values in OPTARG.
  - command: case
    note: Dispatch each parsed flag, handle missing option arguments, and reject unknown flags clearly.
  - command: shift
    note: Discard parsed options using OPTIND so remaining positional arguments start cleanly at $1.
  - command: printf
    note: Print predictable, portable usage help and formatted output without echo quirks.
relatedWorkflows: [write-a-safe-backup-script, schedule-a-recurring-backup, replace-text-across-many-files]
status: draft
---

## Overview
Relying on hardcoded `$1` and `$2` positions makes shell scripts fragile the moment you need an optional flag like `-v` (verbose) or `-o <file>`. This workflow uses POSIX-portable `getopts`, `case`, `shift`, and `printf` so your scripts accept flags in any order alongside positional arguments. Targets Linux and macOS POSIX/Bash shells; requires no external packages.

## Workflow Execution

### Step 1: Parse short flags in a loop with `getopts`
```bash
#!/usr/bin/env bash
set -euo pipefail

verbose=0
output_file="report.txt"

while getopts ":vo:h" opt; do
  # Handled in Step 2
  :
done
```
Defines the optstring `":vo:h"`, where the leading `:` enables silent error handling (so your script prints clean custom messages), `v` and `h` are boolean flags, and `o:` requires an argument stored in `$OPTARG`.

Using built-in `getopts` automatically supports bundled flags (`-vh`), separate or attached arguments (`-o out.log` or `-oout.log`), and `--` to stop option parsing.

### Step 2: Handle each flag and error branch with `case`
```bash
while getopts ":vo:h" opt; do
  case "$opt" in
    v) verbose=1 ;;
    o) output_file="$OPTARG" ;;
    h) printf 'Usage: %s [-v] [-o file] <target...>\n' "$0"; exit 0 ;;
    :) printf 'Error: -%s requires an argument.\n' "$OPTARG" >&2; exit 2 ;;
    \?) printf 'Error: unknown option -%s.\n' "$OPTARG" >&2; exit 2 ;;
  esac
done
```
Dispatches every valid flag cleanly and catches both missing values (`:`) and unknown flags (`\?`) with clear messages sent to stderr (`>&2`) and exit code `2`.

Explicitly handling `:` and `\?` prevents scripts from silently continuing with empty variables or confusing default shell error lines.

### Step 3: Advance to positional arguments with `shift`
```bash
shift $((OPTIND - 1))

if [ "$#" -lt 1 ]; then
  printf 'Error: provide at least one target path.\n' >&2
  exit 2
fi
```
Removes all parsed options from the argument list using `OPTIND - 1` so the first non-option positional argument becomes `"$1"`, and verifies that at least one target remains (`$#`).

Without `shift $((OPTIND - 1))`, `"$1"` would still contain `"-v"` or `"-o"` instead of the actual target filename passed after the flags.

### Step 4: Emit clean, portable output with `printf`
```bash
printf 'Output file: %s (verbose=%d)\n' "$output_file" "$verbose"
for target in "$@"; do
  printf '  Target: %s\n' "$target"
done
```
Formats the parsed settings and loops safely over all remaining positional arguments (`"$@"`, preserving spaces). Test the finished script with `bash script.sh -v -o summary.txt "file one.txt" "file two.txt"`.

Prefer `printf` over `echo` in scripts because `printf` behaves identically across Linux and macOS and never misinterprets strings starting with `-n` or `-e` as flags.

## References
- [getopts command reference](/command/getopts)
- [case command reference](/command/case)
- [shift command reference](/command/shift)
- [printf command reference](/command/printf)
