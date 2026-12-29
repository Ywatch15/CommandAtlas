---
slug: err-scp-permission-denied
title: "scp: Permission denied"
tool: scp
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "scp: <x>: Permission denied"
alsoSeenAs:
- scp cannot write to remote folder
- permission denied copying file over scp
- scp upload failed permission denied
- scp read error permission denied
- cannot save file with scp
commands: [scp, ssh]
relatedTasks: [how-copy-files-between-servers, how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh]
relatedErrors: [err-scp-not-a-regular-file, err-scp-no-such-file-or-directory, err-ssh-permission-denied-publickey]
status: draft
---

## What it means
`scp` authenticated or connected, but the operating system rejected reading the local source file or writing/creating the destination file on the target host.

## Likely causes
1. The remote user lacks write/execute permissions on the target directory or owns an existing file as read-only.
2. The local source file is unreadable by your current user.
3. A read-only filesystem, immutable attribute, or quota blocks creation at the destination.

## How to fix it

### 1. Check local read access and remote directory permissions
```bash
ls -la ./artifact.tar.gz && ssh user@host 'ls -ld /remote/target'
```
> Confirms whether `./artifact.tar.gz` is readable locally and shows the owner, group, and mode of `/remote/target`.

### 2. Copy to a writable staging directory first, then move if needed
```bash
scp ./artifact.tar.gz user@host:/tmp/artifact.tar.gz
```
> Uploads the file to a user-writable path; if the target directory is owned by another account, adjust permissions or move it with elevated privileges on the server.

## Platform notes
- **PowerShell and cmd:** Check local read access with `Get-Acl` or `icacls` if a Windows file is locked or restricted.

## Prevent it
- Verify destination directory ownership and free space before starting multi-gigabyte transfers.

## See also
- [scp](/command/scp)
- [ssh](/command/ssh)
- [err-scp-not-a-regular-file](/error/err-scp-not-a-regular-file)
- [err-ssh-permission-denied-publickey](/error/err-ssh-permission-denied-publickey)
