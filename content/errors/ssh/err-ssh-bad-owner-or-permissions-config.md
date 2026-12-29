---
slug: err-ssh-bad-owner-or-permissions-config
title: "Bad owner or permissions on <x>"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "Bad owner or permissions on <x>"
alsoSeenAs:
- ssh bad owner or permissions on .ssh/config
- ssh config permissions error on linux mac or windows
- ssh fails after copying .ssh config file
- git or scp says bad owner or permissions on ssh config
commands: [ssh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-unprotected-private-key-file, err-ssh-permission-denied-publickey]
status: draft
---

## What it means
OpenSSH refused to read your SSH client configuration file (usually `~/.ssh/config`) because it is writable by another user or group, or owned by someone other than your account (or `root`). Allowing others to edit your SSH config would let them redirect your connections or inject malicious `ProxyCommand` directives.

## Likely causes
1. `~/.ssh/config` has group-write or world-write permissions (such as `0664` or `0666`).
2. You created or edited `~/.ssh/config` with `sudo`, leaving it owned by `root` or another user instead of your own account.
3. On Windows, `%USERPROFILE%\.ssh\config` inherited write permissions for `Users` or `Everyone`.
4. In WSL, `~/.ssh/config` is symlinked to `/mnt/c/...`, where Windows mounts appear as `0777`.

## How to fix it

### 1. Check the current owner and permissions
```bash
ls -ld ~/.ssh ~/.ssh/config
```
> Look for group/other write bits (such as `-rw-rw-r--`) or the wrong owner username (such as `root` instead of your user).

### 2. Restrict permissions on ~/.ssh and ~/.ssh/config
```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/config
```
> Prints no output on success. Re-run `ls -ld ~/.ssh ~/.ssh/config` to confirm `drwx------` and `-rw-------`.

### 3. Fix ownership if the file is owned by root or another user
```bash
sudo chown "$USER":"$(id -gn)" ~/.ssh ~/.ssh/config
```
> Transfers ownership back to your user and primary group.

### 4. Verify ssh now parses the config cleanly
```bash
ssh -G example.com | head -n 5
```
> Prints resolved SSH settings without any `Bad owner or permissions` error.

## Platform notes
- **PowerShell and cmd:** OpenSSH on Windows checks NTFS ACLs instead of POSIX modes. Reset inheritance and grant access strictly to your user:
  `icacls "$env:USERPROFILE\.ssh\config" /inheritance:r /grant:r "$($env:USERNAME):(R,W)"` (in `cmd`, replace `$env:USERPROFILE` with `%USERPROFILE%` and `$($env:USERNAME)` with `%USERNAME%`).
- **WSL:** Copy your SSH config into your native Linux home (`~/.ssh/config`) instead of symlinking from `/mnt/c/Users/.../.ssh/config`, then apply `chmod 600 ~/.ssh/config`.

## Prevent it
- Never edit files inside your personal `~/.ssh/` directory with `sudo`.
- Create new `~/.ssh/config` files with `install -m 600 /dev/null ~/.ssh/config` or tighten them with `chmod 600` right after copying from another machine.

## See also
- [ssh](/command/ssh)
