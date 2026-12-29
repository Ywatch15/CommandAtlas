---
slug: err-scp-no-such-file-or-directory
title: "scp: No such file or directory"
tool: scp
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "scp: <x>: No such file or directory"
alsoSeenAs:
- scp file or directory not found
- no such file or directory when copying with scp
- remote destination folder does not exist scp
- scp path typo error
- cannot find file to scp
commands: [scp, ssh]
relatedTasks: [how-copy-files-between-servers, how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh]
relatedErrors: [err-scp-not-a-regular-file, err-scp-permission-denied, err-ssh-identity-file-not-accessible]
status: draft
---

## What it means
`scp` could not find a source file or a parent directory in the destination path on either the local machine or the remote server.

## Likely causes
1. A typo in the local source path or remote destination path.
2. The destination directory does not exist yet on the remote server.
3. A relative remote path resolved relative to the home directory instead of the expected directory.

## How to fix it

### 1. Confirm the local file and remote destination directory exist
```bash
ls -la ./build.zip && ssh user@host 'mkdir -p /opt/releases && ls -ld /opt/releases'
```
> Verifies `./build.zip` exists locally and ensures `/opt/releases` exists on the remote host before copying.

### 2. Retry the transfer with explicit paths
```bash
scp ./build.zip user@host:/opt/releases/build.zip
```
> Copies `./build.zip` into `/opt/releases/build.zip` and exits with status `0`.

## Platform notes
- **PowerShell and cmd:** Quote Windows paths with spaces and verify drive/slash escaping when combining local paths with `user@host:/path`.

## Prevent it
- Create target directories (`mkdir -p`) and verify source paths with `ls` before scripting `scp` transfers.

## See also
- [scp](/command/scp)
- [ssh](/command/ssh)
- [err-scp-not-a-regular-file](/error/err-scp-not-a-regular-file)
- [err-scp-permission-denied](/error/err-scp-permission-denied)
