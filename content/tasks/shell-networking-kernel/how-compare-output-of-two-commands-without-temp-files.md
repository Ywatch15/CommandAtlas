---
slug: how-compare-output-of-two-commands-without-temp-files
question: How do I diff the output of two commands directly in the shell without creating temporary files?
alsoAsked:
- diff output of two commands without temp file
- compare two command outputs in bash
- process substitution diff <(cmd1) <(cmd2)
- diff two sorted lists without saving files
- compare command output in terminal
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [bash, diff]
relatedTasks: [how-run-commands-in-parallel-in-bash, how-clean-up-temp-files-on-script-exit]
status: draft
---

## Short answer
Use Bash process substitution (`<(...)`) with `diff -u` to compare the outputs of two commands directly without creating temporary files.
- **Linux and macOS:** `diff -u <(command_one) <(command_two)`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Compare the outputs of two commands using unified diff (`-u`) and process substitution:
   ```bash
   diff -u <(ls -1 dir_a) <(ls -1 dir_b)
   ```
   > Prints unified diff lines (`-` and `+`) showing differences between the two outputs, or outputs nothing and exits `0` when identical.
2. Sort outputs first when line order is irrelevant:
   ```bash
   diff -u <(ls -1 dir_a | sort) <(ls -1 dir_b | sort)
   ```
   > Compares sorted line sets so ordering differences do not create noisy diff hunks.
#### Variations
- Show a compact side-by-side summary of differences: `diff -y --suppress-common-lines <(cmd1) <(cmd2)`
- Use `comm -23 <(sort a) <(sort b)` when comparing pre-sorted lines for lines unique to the first stream.
#### Gotchas
- Windows `cmd.exe` does not support `<(...)` process substitution; PowerShell uses `Compare-Object (cmd1) (cmd2)`.

## How it works
Bash process substitution `<(list)` runs `list` in a subshell connected to a FIFO or `/dev/fd/<n>` path and substitutes that path as an argument to `diff`. `diff` reads both file descriptors as standard file arguments without writing temporary files to disk.

## Common mistakes
- **Linux and macOS:** Running process substitution in `sh` (such as `/bin/sh` pointing to `dash`) instead of a shell that supports `<(...)` like `bash` or `zsh`, resulting in syntax errors.
- **Linux and macOS:** Putting a space after `<` (writing `< (cmd)`), which treats `<` as input redirection rather than process substitution.

## See also
- [bash](/command/bash)
- [diff](/command/diff)
- [How do I run a batch of slow shell tasks in parallel with a cap on concurrency and wait for them to finish?](/how/how-run-commands-in-parallel-in-bash)
