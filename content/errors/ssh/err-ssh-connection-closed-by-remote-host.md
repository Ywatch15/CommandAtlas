---
slug: err-ssh-connection-closed-by-remote-host
title: "Connection closed by <x> port <x>"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Connection closed by <x> port <x>"
- "Connection closed by authenticating user <x> <x> port <x>"
- "Connection closed by remote host"
alsoSeenAs:
- ssh connection closed by remote host right after login
- ssh disconnects right after authentication
- ssh closed immediately by server
- ssh login grace time expired connection closed
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-kex-connection-reset-by-peer, err-ssh-too-many-authentication-failures, err-ssh-broken-pipe]
status: draft
---

## What it means
The remote SSH server cleanly closed your connection during authentication or right after login—unlike a network drop, `sshd` itself decided to terminate the session.

## Likely causes
1. Your account is blocked by `AllowUsers`, `AllowGroups`, `DenyUsers`, or `PermitRootLogin no` in `/etc/ssh/sshd_config`.
2. You took longer than `LoginGraceTime` (default 2 minutes) to finish authenticating, or failed PAM/account checks (expired password or locked account).
3. The user's login shell is set to `/usr/sbin/nologin` or `/bin/false`, or a broken command in `~/.bashrc` / `~/.profile` calls `exit` immediately.
4. `sshd` enforces `ClientAliveInterval` / `ClientAliveCountMax` and closed an idle session.

## How to fix it

### 1. See the exact stage where the server closed the connection
```bash
ssh -vvv user@host
```
> Check whether the close happens *before* `Authentication succeeded` (policy/PAM/auth rejection) or *after* `Authentication succeeded` (login shell or rc script exited immediately).

### 2. Bypass broken shell startup scripts if auth succeeded
```bash
ssh -t user@host /bin/sh --noprofile --norc
```
> Opens a minimal shell skipping `~/.bashrc` and `~/.profile`. If this stays open, fix the syntax error or stray `exit` line in your remote shell startup file.

### 3. Inspect sshd logs and effective access rules on the server
```bash
sudo journalctl -u ssh -n 50 --no-pager
sudo sshd -T | grep -iE '^(permitrootlogin|allowusers|allowgroups|denyusers|logingracetime) '
```
> Prints the exact rejection reason (such as `User alex from ... not allowed because not listed in AllowUsers` or `Account expired`) alongside active `sshd` access directives.

### 4. Check the target user's login shell and lock status
```bash
getent passwd alex && sudo passwd -S alex
```
> Confirms the user has a real interactive shell (such as `/bin/bash`, not `/usr/sbin/nologin`) and that the account status is not `L` (locked).

## Platform notes
- **Linux:** Use `journalctl -u sshd` on RHEL, Fedora, and Rocky Linux instead of `journalctl -u ssh`.
- **PowerShell and cmd:** `ssh -vvv` works identically on Windows clients. When connecting to a Windows OpenSSH server, check `Event Viewer` under `Applications and Services Logs > OpenSSH > Operational` for server-side close reasons.

## Prevent it
- Always test edits to `/etc/ssh/sshd_config` (especially `AllowUsers`, `AllowGroups`, and `ForceCommand`) in a second terminal while keeping an active admin session open.
- Validate remote `~/.bashrc` changes with `bash -n ~/.bashrc` before logging out.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
