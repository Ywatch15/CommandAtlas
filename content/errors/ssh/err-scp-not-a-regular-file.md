---
slug: err-scp-not-a-regular-file
title: "scp: not a regular file"
tool: scp
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "scp: <x>: not a regular file"
alsoSeenAs:
- scp fails on directory
- cannot copy folder with scp
- scp says not a regular file
- scp fifo or socket error
- scp recursive flag missing
commands: [scp]
relatedTasks: [how-copy-files-between-servers, how-copy-files-over-ssh, how-copy-files-over-ssh-with-scp]
relatedErrors: [err-scp-no-such-file-or-directory, err-scp-permission-denied]
status: draft
---

## What it means
`scp` encountered a source path that is not a regular file—most often a directory without `-r`, or a special file such as a FIFO, socket, or device node.

## Likely causes
1. Copying a directory without passing `-r` (`--recursive`).
2. Targeting a special filesystem entry (named pipe, socket, or device) that `scp` cannot transfer as a regular file.
3. A symlink pointing to a directory or non-regular target depending on client flags.

## How to fix it

### 1. Check the file type of the source path
```bash
ls -ld ./my-folder
```
> Look at the first character of the mode string: `d` indicates a directory, `p` is a FIFO, `s` is a socket, and `-` is a regular file.

### 2. Copy directories recursively with -r
```bash
scp -r ./my-folder user@host:/remote/path/
```
> Transfers the directory and its contents; exits with status `0` on completion.

## Platform notes
- **PowerShell and cmd:** OpenSSH `scp.exe` accepts `-r` identically, though quoting Windows paths with spaces is required.

## Prevent it
- Default to `scp -r` when transferring folders, or use `rsync -av` for large or incremental directory syncs.

## See also
- [scp](/command/scp)
- [err-scp-no-such-file-or-directory](/error/err-scp-no-such-file-or-directory)
- [err-scp-permission-denied](/error/err-scp-permission-denied)
