---
slug: err-bash-too-many-arguments
title: "bash: [: too many arguments"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: [: too many arguments"
- "<x>: line <x>: [: too many arguments"
alsoSeenAs:
- bash if statement too many arguments
- bash bracket too many arguments variable with spaces
- bash wildcard inside if -f causes too many arguments
- test command too many arguments
commands: [bash, set, shopt]
relatedTasks: [how-debug-bash-script-line-by-line, how-make-bash-script-stop-on-error]
relatedErrors: [err-bash-unary-operator-expected, err-bash-ambiguous-redirect, err-bash-syntax-error-unexpected-token]
status: draft
---

## What it means
A single-bracket `[ ... ]` test expression received more tokens than its operator accepts. This usually happens when an unquoted variable containing spaces or a wildcard glob (`*.log`) expands into multiple separate words inside `[ ... ]`.

## Likely causes
1. An unquoted variable contains spaces (for example, `msg="hello world"` turns `[ $msg = "ok" ]` into `[ hello world = "ok" ]`).
2. A wildcard glob inside `[ -f *.log ]` matched two or more files, expanding into `[ -f a.log b.log ]`.
3. A command substitution without quotes (`[ $(git status -s) != "" ]`) returned multiple words or lines.

## How to fix it

### 1. Trace the script to see how the test expanded
```bash
bash -x script.sh
```
> Shows the exact extra words passed to `[` (for example, `+ '[' -f a.log b.log ']'` or `+ '[' hello world = ok ']'`).

### 2. Double-quote variables and command substitutions inside [ ... ]
```bash
# Bad:  if [ $msg = "hello world" ]; then
# Good:
if [ "$msg" = "hello world" ]; then
  echo "Matched"
fi
```
> Keeps multi-word strings as a single argument so `[` receives exactly one left-hand operand.

### 3. Loop instead of putting a wildcard glob directly inside [ -f ... ]
```bash
shopt -s nullglob
logs=(*.log)
if [ "${#logs[@]}" -gt 0 ]; then
  echo "Found ${#logs[@]} log file(s)"
fi
```
> Safely checks whether one or more files match `*.log` without passing multiple filenames to `-f`.

### 4. Use [[ ... ]] for string comparisons in Bash scripts
```bash
if [[ "$msg" == "hello world" ]]; then
  echo "Matched"
fi
```
> Prevents word splitting and pathname glob expansion inside the test expression in Bash scripts.

## Platform notes
- **Linux and macOS:** Identical in Bash. In POSIX `#!/bin/sh` scripts, always quote `"$var"` inside `[ ... ]` and use a `for f in *.log; do [ -e "$f" ] && ...; break; done` check instead of `shopt -s nullglob` and Bash arrays.

## Prevent it
- Always double-quote variable expansions (`"$var"`) and command substitutions (`"$(cmd)"`) inside `[ ... ]`.
- Never place unquoted globs (`*.txt`) directly after `-f`, `-d`, or `-e`.

## See also
- [bash](/command/bash)
- [shopt](/command/shopt)
- [set](/command/set)
