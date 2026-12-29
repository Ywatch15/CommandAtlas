---
slug: err-bash-syntax-error-unexpected-token
title: "bash: syntax error near unexpected token '<x>'"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: syntax error near unexpected token `<x>'"
- "bash: -c: line <x>: syntax error near unexpected token `<x>'"
- "<x>: line <x>: syntax error near unexpected token `<x>'"
alsoSeenAs:
- bash syntax error near unexpected token newline or fi or done
- bash script syntax error near unexpected token $'\r'
- shell script fails with unexpected token ( or )
- windows line endings cause bash syntax error unexpected token
commands: [bash, set, source]
relatedTasks: [how-add-folder-to-path-permanently, how-create-command-alias-in-shell, how-debug-bash-script-line-by-line]
relatedErrors: [err-bash-unary-operator-expected, err-bash-bad-interpreter, err-bash-bad-substitution]
status: draft
---

## What it means
Bash's parser encountered a character or keyword (`(`, `)`, `fi`, `done`, `newline`, or `$'\r'`) in a place where shell grammar does not allow it. Execution stops immediately before that command runs.

## Likely causes
1. The script was edited on Windows and has `CRLF` (`\r\n`) line endings, producing `syntax error near unexpected token $'\r'`.
2. You left unescaped special characters (`(`, `)`, `&`, `;`, `<`, `>`) inside a filename, URL, or argument without quoting them.
3. A control block (`if ...; then ...; fi`, `for ...; do ...; done`, or `case ... esac`) is missing a required semicolon, newline, or closing keyword.
4. You ran a Bash-specific construct (such as process substitution `<(...)`) under POSIX `sh` (`dash`) instead of `bash`.

## How to fix it

### 1. Run a dry syntax check to pinpoint the exact line
```bash
bash -n script.sh
```
> Reports the exact failing line number without executing the script. Always inspect the line *above* the reported line too, since a missing `;` or quote often surfaces on the next line.

### 2. Check for hidden Windows CRLF line endings
```bash
file script.sh
```
> If the output includes `with CRLF line terminators`, strip carriage returns with `sed -i 's/\r$//' script.sh` (or `dos2unix script.sh`) and re-run `bash -n script.sh`.

### 3. Quote filenames, URLs, and arguments containing metacharacters
```bash
# Bad:  cp report (final).pdf backup/
# Good:
cp "report (final).pdf" backup/
```
> Wrapping arguments containing spaces or parentheses in double or single quotes stops Bash from parsing them as subshells or function definitions.

### 4. Fix missing block keywords or delimiters
```bash
# Bad:  if [ "$env" = "prod" ] echo "prod" fi
# Good:
if [ "$env" = "prod" ]; then
  echo "prod"
fi
```
> Confirms every `if` has a matching `then` and `fi`, and every `for`/`while` has `do` and `done`. Re-verify with `bash -n script.sh`.

## Platform notes
- **macOS (BSD sed):** Use `sed -i '' $'s/\r$//' script.sh` instead of GNU `sed -i 's/\r$//' script.sh`.
- **WSL / Git Bash:** Configure Git or your editor (VS Code bottom-right status bar: `LF`) to save `.sh` files with Unix `LF` line endings.

## Prevent it
- Run `bash -n script.sh` and `shellcheck script.sh` in CI or before committing shell scripts.
- Add `*.sh text eol=lf` to `.gitattributes` so Windows checkouts never inject `\r` into shell scripts.

## See also
- [bash](/command/bash)
- [set](/command/set)
- [source](/command/source)
