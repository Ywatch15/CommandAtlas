---
slug: err-bash-cd-no-such-file-or-directory
title: "bash: cd: <x>: No such file or directory"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: cd: <x>: No such file or directory"
- "<x>: line <x>: cd: <x>: No such file or directory"
- "bash: cd: too many arguments"
alsoSeenAs:
- bash cd no such file or directory even though folder exists
- bash cd folder with spaces fails
- cd path inside bash script fails
- wsl or linux cd case sensitive directory not found
commands: [cd, pwd, bash]
relatedTasks: [how-check-current-directory-and-move]
relatedErrors: [err-bash-ambiguous-redirect, err-bash-bad-interpreter]
status: draft
---

## What it means
`cd` could not find a directory at the path you gave relative to your current working directory (or at the absolute path starting with `/`).

## Likely causes
1. You are in a different working directory than you expected, so a relative path (`cd src/api`) does not exist from here.
2. There is a typo, wrong letter casing on a case-sensitive Linux filesystem (`Documents` vs `documents`), or a leading `/` that turned a relative path into an absolute path (`/src` vs `src`).
3. The directory name contains spaces and was not quoted (`cd My Projects` fails with `too many arguments`, or a variable has trailing `\r` from Windows CRLF in a script).
4. The path is a broken symlink pointing to a deleted target directory.

## How to fix it

### 1. Check your current working directory and list matching folders
```bash
pwd && ls -la
```
> Confirms exactly where you are and shows exact directory names, casing, and symlink targets (`-> ...`).

### 2. Quote paths containing spaces and use tab completion
```bash
cd "My Projects/api-server"
```
> Keeps spaces intact as a single directory path. Pressing `Tab` while typing lets Bash auto-escape spaces and verify spelling before you press Enter.

### 3. Resolve relative paths reliably inside scripts
```bash
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.." || exit 1
```
> Anchors `cd` to the script's own directory rather than whichever directory the caller ran the script from, and exits immediately if `cd` fails.

### 4. Check for hidden carriage returns if cd fails inside a script
```bash
file script.sh
```
> If the script has Windows `CRLF` line endings, `cd /opt/app\r` fails with `No such file or directory` even though `/opt/app` exists. Strip them with `sed -i 's/\r$//' script.sh`.

## Platform notes
- **Linux vs macOS:** Linux filesystems (ext4, XFS) are case-sensitive (`App` and `app` are different paths), whereas default macOS APFS is case-insensitive.
- **WSL:** Windows drives live under `/mnt/c/Users/...` (lowercase `/mnt/c`), not `C:\Users\...`.

## Prevent it
- Always guard `cd` in scripts with `cd "$dir" || exit 1` (or `set -e`) so subsequent commands—especially destructive ones like `rm`—never run in the wrong directory if `cd` fails.

## See also
- [cd](/command/cd)
- [pwd](/command/pwd)
- [bash](/command/bash)
