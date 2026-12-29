---
slug: err-bash-bad-interpreter
title: "bash: syntax error: unexpected end of file"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: syntax error: unexpected end of file"
- "<x>: line <x>: syntax error: unexpected end of file"
- "<x>: line <x>: unexpected EOF while looking for matching `<x>'"
alsoSeenAs:
- bash unexpected end of file at last line of script
- bash unexpected eof while looking for matching quote
- bash script says syntax error unexpected end of file even though code looks fine
- unclosed if or heredoc in bash script
commands: [bash, set, source]
relatedTasks: [how-add-folder-to-path-permanently, how-create-command-alias-in-shell, how-debug-bash-script-line-by-line]
relatedErrors: [err-bash-syntax-error-unexpected-token, err-bash-bad-interpreter]
status: draft
---

## What it means
Bash reached the very end of your script while still waiting for something to close—an unclosed quote (`'` or `"`), an unclosed control block (`if`/`fi`, `for`/`done`, `{`/`}`), or a heredoc delimiter (`EOF`) that was never matched.

## Likely causes
1. A single quote (`'`), double quote (`"`), or command substitution (`$(...)`) was opened and never closed.
2. An `if`, `for`, `while`, `case`, or function block is missing its closing `fi`, `done`, `esac`, or `}`.
3. A heredoc (`cat <<EOF`) has its closing `EOF` indented with spaces or followed by trailing spaces/CRLF `\r`, so Bash never recognizes the end marker.
4. The script has Windows `CRLF` (`\r\n`) line endings, preventing `EOF` or `fi` from matching cleanly.

## How to fix it

### 1. Run bash -n to see whether a specific quote or line is flagged
```bash
bash -n script.sh
```
> Often prints an earlier helper line such as `line 14: unexpected EOF while looking for matching '"'` right before `unexpected end of file`, pointing straight to the unclosed quote.

### 2. Inspect heredoc end markers for leading or trailing whitespace
```bash
grep -n 'EOF' script.sh | cat -A
```
> Shows hidden tabs, trailing spaces, and Windows `^M` (`\r`) characters (`$` marks true end-of-line). The closing `EOF` must sit alone at column 1 with no trailing spaces (or use `<<-EOF` if indenting strictly with tabs).

### 3. Strip Windows CRLF line endings if present
```bash
file script.sh
sed -i 's/\r$//' script.sh
```
> Removes hidden `\r` characters that break heredoc terminators and block closings (on macOS, use `sed -i '' $'s/\r$//' script.sh`).

### 4. Verify every opening keyword has a matching closer
```bash
bash -n script.sh && echo "Syntax OK"
```
> Prints `Syntax OK` once all quotes, heredocs, and `if`/`fi`, `do`/`done`, `case`/`esac`, and `{`/`}` pairs are balanced.

## Platform notes
- **Linux and macOS:** Error messages are identical. Indenting heredocs with spaces fails on both platforms—only `<<-EOF` with literal tab characters allows indented closing delimiters.

## Prevent it
- Use an editor with Bash syntax highlighting (or run `shellcheck script.sh`) so unclosed quotes and blocks stand out immediately.
- Always save shell scripts with `LF` line endings and keep closing heredoc markers flush-left.

## See also
- [bash](/command/bash)
- [set](/command/set)
- [source](/command/source)
