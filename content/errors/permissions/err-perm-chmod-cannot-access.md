---
slug: err-perm-chmod-cannot-access
title: "chmod: cannot access '<x>': No such file or directory"
tool: chmod
category: permissions
platforms: [unix]
difficulty: beginner
signatures:
- "chmod: cannot access '<x>': No such file or directory"
- "chmod: <x>: No such file or directory"
alsoSeenAs:
- chmod cannot access no such file or directory
- chmod +x script.sh fails file not found
- chmod wildcard matches nothing error
- chmod folder with spaces fails
commands: [chmod, chown, umask]
relatedTasks: [how-copy-permissions-from-another-file, how-allow-group-collaborate-in-shared-folder, how-change-file-owner-and-group]
relatedErrors: [err-fs-no-such-file-or-directory, err-perm-operation-not-permitted, err-perm-chmod-changing-permissions-operation-not-permitted]
status: draft
---

## What it means
`chmod` could not find a file or directory at the exact path you passed, so no permission changes were made.

## Likely causes
1. You are in a different working directory than where the file lives.
2. There is a typo or wrong capitalization in the filename (Linux filesystems are case-sensitive).
3. The filename contains spaces and was not wrapped in quotes (so `chmod +x my script.sh` looked for two separate files named `my` and `script.sh`).
4. A wildcard glob (such as `chmod +x *.sh`) matched zero files, so Bash passed the literal string `*.sh` to `chmod`.

## How to fix it

### 1. Check your current directory and exact filenames
```bash
pwd && ls -la
```
> Confirms which folder you are in and prints exact names, capitalization, and hidden dotfiles.

### 2. Quote paths that contain spaces
```bash
chmod +x "my script.sh"
```
> Keeps the filename intact as a single argument so `chmod` modifies the right file.

### 3. Verify the file exists before running chmod in scripts
```bash
if [ -e path/to/script.sh ]; then
  chmod +x path/to/script.sh
fi
```
> Avoids failing on optional paths or unmatched globs in automated scripts.

### 4. Verify the updated permissions took effect
```bash
ls -l "my script.sh"
```
> Shows `-rwxr-xr-x` (or `x` bits set) on the target file, confirming `chmod` succeeded.

## Platform notes
- **Linux vs macOS:** GNU `chmod` prints `chmod: cannot access '<x>': No such file or directory`; BSD/macOS `chmod` prints `chmod: <x>: No such file or directory`. The fix commands are identical.

## Prevent it
- Use `Tab` completion in your shell so filenames, spaces, and capitalization are filled accurately before running `chmod`.

## See also
- [chmod](/command/chmod)
- [chown](/command/chown)
- [umask](/command/umask)
