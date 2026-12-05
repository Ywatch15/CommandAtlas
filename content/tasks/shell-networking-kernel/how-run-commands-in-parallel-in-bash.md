---
slug: how-run-commands-in-parallel-in-bash
question: How do I run a batch of slow shell tasks in parallel with a cap on concurrency and wait for them to finish?
alsoAsked:
- run bash commands in parallel with max jobs
- xargs -P parallel execution linux macos
- limit concurrency in shell loop
- parallel processing in bash and powershell
- foreach-object -parallel powershell
category: shell-networking-kernel
difficulty: advanced
platforms: [unix, powershell]
commands: [bash, xargs]
relatedTasks: [how-compare-output-of-two-commands-without-temp-files, how-clean-up-temp-files-on-script-exit]
status: draft
---

## Short answer
Feed items into `xargs -P <max-jobs>` with null-delimited or line-delimited inputs, or use `ForEach-Object -Parallel` in PowerShell 7+.
- **Linux and macOS:** `printf '%s\n' item1 item2 item3 | xargs -n 1 -P 4 -I {} echo "Processing {}"`
- **PowerShell:** `1..10 | ForEach-Object -Parallel { Start-Sleep 1; "Done $_" } -ThrottleLimit 4`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Run up to 4 worker processes concurrently (`-P 4`) using `xargs`:
   ```bash
   printf '%s\n' file1.txt file2.txt file3.txt file4.txt | xargs -n 1 -P 4 -I {} sh -c 'echo "Processing $1"; sleep 1' _ {}
   ```
   > Spawns up to 4 parallel jobs at a time, waits for all spawned workers to exit, and returns non-zero if any worker exits non-zero.
2. Handle filenames containing spaces or newlines safely with null-terminated streams (`-0`):
   ```bash
   find . -maxdepth 1 -name '*.log' -print0 | xargs -0 -n 1 -P 4 gzip -k
   ```
   > Passes null-separated paths (`-print0` / `-0`) to up to 4 concurrent `gzip -k` workers safely.
#### Variations
- Run a Bash function or multi-step command per item cleanly by passing `{}` as positional argument `$1` to `bash -c '...' _ {}`.
- Use `wait -n` in Bash 4.3+ loops when you prefer pure shell job control without `xargs`.
#### Gotchas
- Passing `{}` directly inside a `sh -c "... {}"` string instead of as a positional argument (`sh -c '... "$1"' _ {}`) causes command-injection/quoting bugs if filenames contain spaces or quotes.

### Windows PowerShell
#### Steps
1. Run pipeline items concurrently with a concurrency cap (`-ThrottleLimit`) in PowerShell 7+ (`pwsh`):
   ```powershell
   1..8 | ForEach-Object -Parallel {
     Start-Sleep -Seconds 1
     "Completed item $_"
   } -ThrottleLimit 4
   ```
   > Executes up to 4 runspaces concurrently and waits until all items finish before continuing.
2. Pass outer variables into the parallel scriptblock using `$using:`:
   ```powershell
   $prefix = "Job"
   1..4 | ForEach-Object -Parallel { "$using:prefix $_" } -ThrottleLimit 2
   ```
   > References `$prefix` from the caller scope safely inside each parallel runspace.
#### Variations
- `pwsh` also runs on Linux and macOS, so `ForEach-Object -Parallel` works identically across platforms in PowerShell 7+.
- On older Windows PowerShell 5.1 (where `-Parallel` is unavailable), use `Start-Job` and `Wait-Job` instead.
#### Gotchas
- Parallel workers write output asynchronously as each finishes; do not rely on output order matching input order unless you sort afterward.

## How it works
`xargs -P N` maintains a pool of up to `N` child processes, launching a new child as soon as an active slot exits and waiting for all children before `xargs` returns. PowerShell's `ForEach-Object -Parallel` schedules scriptblocks across a bounded pool of runspaces (`-ThrottleLimit`).

## Common mistakes
- **Linux and macOS:** Interpolating `{}` directly inside `bash -c "... {}"` instead of passing `{}` as an argument (`bash -c '... "$1"' _ {}`), which breaks on filenames with spaces or metacharacters.
- **PowerShell:** Trying to use `ForEach-Object -Parallel` in legacy Windows PowerShell 5.1 instead of PowerShell 7+ (`pwsh`).

## See also
- [bash](/command/bash)
- [xargs](/command/xargs)
- [How do I diff the output of two commands directly in the shell without creating temporary files?](/how/how-compare-output-of-two-commands-without-temp-files)
- [How do I ensure a shell script automatically deletes its temporary files even if it crashes or I press Ctrl+C?](/how/how-clean-up-temp-files-on-script-exit)
