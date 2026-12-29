---
slug: err-bash-bad-substitution
title: "bash: <x>: bad substitution"
tool: bash
category: bash
platforms: [unix]
difficulty: intermediate
signatures:
- "bash: <x>: bad substitution"
- "<x>: line <x>: <x>: bad substitution"
- "<x>: <x>: Bad substitution"
alsoSeenAs:
- bash bad substitution error in script
- sh script bad substitution uppercase or substring
- bash lowercase ${var,,} bad substitution on macos
- github actions or makefile bad substitution error
commands: [bash, type, which, source, set]
relatedTasks: [how-find-which-binary-runs, how-add-folder-to-path-permanently, how-create-command-alias-in-shell]
relatedErrors: [err-bash-syntax-error-unexpected-token, err-bash-unbound-variable, err-bash-bad-interpreter]
status: draft
---

## What it means
The shell encountered a `${...}` parameter expansion expression whose syntax is invalid—or is a Bash-only feature being executed by POSIX `sh` (`dash`) or an older Bash version (such as macOS Bash 3.2).

## Likely causes
1. You ran a Bash script using `sh script.sh` (or `#!/bin/sh`), and POSIX `sh` does not support Bash expansions like `${var:0:5}`, `${var//a/b}`, `${var,,}`, or arrays `${arr[@]}`.
2. You used Bash 4+ case-modification syntax (`${var,,}` lowercase or `${var^^}` uppercase) on macOS's built-in `/bin/bash` 3.2.
3. You put a typo, space, or invalid character inside `${...}` (such as `${MY-VAR}` instead of `${MY_VAR}`, or `${{ secrets.TOKEN }}` left unexpanded from a template).
4. You tried to nest parameter expansions directly (`${${var}:0:3}`), which Bash does not allow.

## How to fix it

### 1. Check which shell and version is actually running the script
```bash
head -n 1 script.sh && bash --version | head -n 1
```
> Confirms whether the script uses `#!/bin/sh` instead of `#!/usr/bin/env bash`, or whether `/bin/bash` is version 3.2 on macOS.

### 2. Run the script explicitly with bash instead of sh
```bash
bash script.sh
```
> If `bash script.sh` succeeds where `sh script.sh` failed, update line 1 of the script to `#!/usr/bin/env bash` (and avoid invoking it via `sh script.sh` in CI or Makefiles).

### 3. Replace Bash 4+ expansions with portable alternatives if needed
```bash
# Instead of Bash 4+ lowercase ${name,,}:
lower="$(printf '\%s' "$name" | tr '[:upper:]' '[:lower:]')"
```
> Works across POSIX `sh`, macOS Bash 3.2, and Linux Bash 5.x without triggering `bad substitution`.

### 4. Fix invalid syntax or split nested expansions into two steps
```bash
# Bad:  echo "${${path##*/}%.tar.gz}"
# Good:
filename="${path##*/}"
stem="${filename%.tar.gz}"
echo "$stem"
```
> Breaks nested `${...}` operations into clean sequential assignments that Bash parses reliably.

## Platform notes
- **Debian / Ubuntu:** `/bin/sh` is symlinked to `dash`, not `bash`. Any Bash-specific `${var/a/b}` or `${var:0:4}` fails with `Bad substitution` under `sh`.
- **macOS:** `/bin/bash` is frozen at Bash 3.2, which rejects `${var,,}`, `${var^^}`, and `${var@Q}` with `bad substitution`. Install Homebrew Bash (`brew install bash`) or use portable tools (`tr`, `awk`, `sed`).

## Prevent it
- Match your shebang (`#!/bin/sh` vs `#!/usr/bin/env bash`) to the syntax you actually use, and lint scripts with `shellcheck` to flag Bashisms in `sh` scripts.

## See also
- [bash](/command/bash)
- [type](/command/type)
- [which](/command/which)
- [source](/command/source)
- [set](/command/set)
