---
slug: err-bash-ambiguous-redirect
title: "bash: <x>: ambiguous redirect"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: <x>: ambiguous redirect"
- "<x>: line <x>: <x>: ambiguous redirect"
alsoSeenAs:
- bash ambiguous redirect when writing to file
- bash redirect variable with spaces ambiguous redirect
- bash empty variable redirect error
- redirect output to wildcard glob ambiguous redirect
commands: [bash, set, pwd]
relatedTasks: [how-check-current-directory-and-move, how-debug-bash-script-line-by-line, how-make-bash-script-stop-on-error]
relatedErrors: [err-bash-too-many-arguments, err-bash-unbound-variable, err-bash-cd-no-such-file-or-directory]
status: draft
---

## What it means
Bash tried to redirect input or output (`>`, `>>`, or `<`) to a filename, but the target expression expanded to either **zero words** (an unset/empty variable) or **multiple words** (a variable with spaces or a wildcard glob matching multiple files). Because a redirection requires exactly one filename, Bash aborted.

## Likely causes
1. You redirected to an unquoted variable whose value is empty or unset (for example, `echo "ok" > $LOG_FILE` when `LOG_FILE` is empty).
2. The target variable contains spaces and was not double-quoted (for example, `log="my app.log"` with `> $log`).
3. You redirected to a wildcard glob that matched two or more files (for example, `cat < *.txt` or `echo "hi" >> *.log`).
4. You accidentally used `>` or `<` inside single brackets `[ $a > $b ]` intending a string comparison, which Bash parsed as file redirection.

## How to fix it

### 1. Inspect the exact value of the target variable
```bash
bash -x script.sh
```
> Shows what the variable or glob expanded to right before the redirection failed (empty string vs multiple filenames).

### 2. Always double-quote variables used as redirection targets
```bash
# Bad:  echo "done" > $LOG_FILE
# Good:
LOG_FILE="${LOG_FILE:-output.log}"
echo "done" > "$LOG_FILE"
```
> Ensures `LOG_FILE` has a non-empty fallback and keeps paths containing spaces as a single filename.

### 3. Loop instead of redirecting directly to a wildcard glob
```bash
for f in *.log; do
  echo "rotated" >> "$f"
done
```
> Redirects to one explicit file per iteration instead of asking Bash to redirect into multiple files simultaneously.

### 4. Use [[ ... ]] or escaped operators for string comparisons
```bash
# Bad:  if [ "$a" > "$b" ]; then
# Good:
if [[ "$a" > "$b" ]]; then
  echo "a sorts after b"
fi
```
> Prevents Bash from treating `>` or `<` inside a conditional as an I/O redirect.

## Platform notes
- **Linux and macOS:** Behavior is identical in Bash. In Zsh (macOS default interactive shell), redirecting to multiple files invokes `MULTIOS` instead of `ambiguous redirect`, so scripts tested in Zsh may fail when run under `#!/usr/bin/env bash`.

## Prevent it
- Enable `set -u` so unset redirect variables fail immediately with an explicit `unbound variable` error, and always wrap redirection targets in double quotes (`> "$path"`).

## See also
- [bash](/command/bash)
- [set](/command/set)
- [pwd](/command/pwd)
