---
slug: how-clean-up-temp-files-on-script-exit
question: How do I ensure a shell script automatically deletes its temporary files even if it crashes or I press Ctrl+C?
alsoAsked:
- delete temp files on bash script exit
- bash trap EXIT cleanup mktemp
- clean up temporary directory on ctrl c in script
- shell script cleanup handler trap
- remove temp file when script fails
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [bash, trap]
relatedTasks: [how-make-bash-script-stop-on-error, how-debug-bash-script-line-by-line, how-use-default-value-for-empty-variable]
status: draft
---

## Short answer
Create temporary files or directories with `mktemp` and register a `trap cleanup EXIT` function so Bash runs cleanup on normal exit, errors, and interrupt signals.
- **Linux and macOS:** `tmp_dir="$(mktemp -d)" && trap 'rm -rf -- "$tmp_dir"' EXIT`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Create a temporary directory with `mktemp -d` and register an `EXIT` trap right after:
   ```bash
   #!/usr/bin/env bash
   set -euo pipefail

   tmp_dir="$(mktemp -d)"
   cleanup() {
     rm -rf -- "$tmp_dir"
   }
   trap cleanup EXIT
   ```
   > Creates a unique temporary directory and guarantees `cleanup` runs when the shell exits normally, aborts under `set -e`, or exits due to `SIGINT`/`SIGTERM`.
2. Write temporary artifacts inside `"$tmp_dir"` and test script exit:
   ```bash
   printf 'work\n' > "$tmp_dir/data.txt"
   ```
   > Stores temporary files inside `"$tmp_dir"` so the single `EXIT` trap removes everything cleanly when the script ends.
#### Variations
- Guard against an unset variable if `mktemp` failed before assignment: `rm -rf -- "${tmp_dir:-}"` (with a check `[[ -n "${tmp_dir:-}" ]]`).
- Use `mktemp` without `-d` when you only need a single temporary file: `tmp_file="$(mktemp)"` and `rm -f -- "$tmp_file"`.
#### Gotchas
- Windows `cmd.exe` has no `trap` mechanism; in PowerShell, use a `try { ... } finally { Remove-Item -Recurse -Force $tmpDir }` block for guaranteed cleanup.

## How it works
In Bash, `trap <handler> EXIT` registers a command or function to execute whenever the shell exits—whether by reaching the end of the script, calling `exit`, failing under `set -e`, or terminating via handled signals like `SIGINT` (`Ctrl+C`) or `SIGTERM`.

## Common mistakes
- **Linux and macOS:** Running `rm -rf "$tmp_dir"` inside an `EXIT` trap without verifying `tmp_dir` is non-empty (`[[ -n "${tmp_dir:-}" && -d "$tmp_dir" ]]`), which is risky if `mktemp` failed.
- **Linux and macOS:** Defining multiple separate `trap ... EXIT` lines in the same script, where the later `trap` overwrites the earlier handler instead of calling a single combined `cleanup` function.

## See also
- [bash](/command/bash)
- [trap](/command/trap)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
- [How do I give a shell variable a fallback default value when it is unset or empty?](/how/how-use-default-value-for-empty-variable)
