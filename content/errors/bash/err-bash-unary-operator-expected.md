---
slug: err-bash-unary-operator-expected
title: "bash: [: <x>: unary operator expected"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: [: <x>: unary operator expected"
- "<x>: line <x>: [: <x>: unary operator expected"
- "bash: [: =: unary operator expected"
- "bash: [: -eq: unary operator expected"
alsoSeenAs:
- bash if statement unary operator expected
- bash bracket equals unary operator expected
- empty variable in bash if causes unary operator expected
- test command unary operator expected
commands: [bash, set, shopt]
relatedTasks: [how-debug-bash-script-line-by-line, how-make-bash-script-stop-on-error]
relatedErrors: [err-bash-too-many-arguments, err-bash-unbound-variable, err-bash-syntax-error-unexpected-token]
status: draft
---

## What it means
A single-bracket `[ ... ]` test expression received a binary operator (such as `=`, `!=`, or `-eq`) with one side missing. This almost always happens because an unquoted variable was empty, so `[ $status = "ok" ]` collapsed into `[ = "ok" ]`.

## Likely causes
1. A variable inside single brackets `[ ... ]` was left unquoted and expanded to an empty string (`[ $var = "yes" ]` became `[ = "yes" ]`).
2. A command substitution inside `[ ... ]` returned empty output (`[ $(grep ...) -gt 0 ]`).
3. A typo in a variable name expanded to nothing when `set -u` was not enabled.

## How to fix it

### 1. Trace the failing conditional to see which variable expanded to empty
```bash
bash -x script.sh
```
> Shows the exact expanded test (for example, `+ '[' = ok ']'`), confirming which variable was empty.

### 2. Always double-quote variables inside single brackets [ ... ]
```bash
# Bad:  if [ $status = "ok" ]; then
# Good:
if [ "$status" = "ok" ]; then
  echo "Healthy"
fi
```
> Quoting `"$status"` preserves an empty string as a real operand (`[ "" = "ok" ]`), which evaluates cleanly to false instead of crashing with a syntax error.

### 3. Or use Bash double brackets [[ ... ]] in Bash scripts
```bash
if [[ $status == "ok" ]]; then
  echo "Healthy"
fi
```
> `[[ ... ]]` is a Bash keyword rather than a regular command, so it does not perform word splitting on empty variables (quoting `"$status"` is still good practice).

### 4. Provide a numeric default for integer comparisons
```bash
if [ "${count:-0}" -eq 0 ]; then
  echo "No matches"
fi
```
> Ensures `-eq`, `-gt`, or `-lt` always receives a valid integer even if `count` is unset or empty.

## Platform notes
- **Linux and macOS:** Identical in Bash. If your script uses `#!/bin/sh` (POSIX `sh` / `dash`), you must use quoted `[ "$var" = "ok" ]` because `[[ ... ]]` is a Bash/Zsh extension not supported by POSIX `sh`.

## Prevent it
- Double-quote every variable expansion (`"$var"`) inside `[ ... ]`, or run `shellcheck script.sh` to automatically catch unquoted test operands.

## See also
- [bash](/command/bash)
- [set](/command/set)
- [shopt](/command/shopt)
