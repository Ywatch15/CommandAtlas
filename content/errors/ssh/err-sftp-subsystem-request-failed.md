---
slug: err-sftp-subsystem-request-failed
title: "subsystem request failed on channel"
tool: sftp
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "subsystem request failed on channel <x>"
alsoSeenAs:
- sftp subsystem request failed
- scp fails with subsystem request failed
- sshd sftp subsystem disabled
- cannot connect with sftp client
- sftp channel open error
commands: [sftp, sshd, ssh]
relatedTasks: [how-copy-files-between-servers, how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh]
relatedErrors: [err-scp-permission-denied, err-ssh-channel-open-failed-administratively-prohibited]
status: draft
---

## What it means
The SSH session established, but the server's `sshd` refused or could not start the `sftp` subsystem requested by `sftp` (or modern `scp`).

## Likely causes
1. `Subsystem sftp` is missing or commented out in the server's `/etc/ssh/sshd_config`.
2. A `ForceCommand` or restricted shell/chroot on the server blocks SFTP subsystem execution.
3. The configured `sftp-server` binary path is wrong or missing on the host.

## How to fix it

### 1. Test the SFTP connection with verbose logging
```bash
sftp -v user@host
```
> Shows SSH authentication succeeding followed by the `subsystem request failed` channel message.

### 2. Inspect effective sshd subsystem settings on the server
```bash
sudo sshd -T | grep -iE 'subsystem|forcecommand'
```
> Prints the active `Subsystem sftp` mapping (commonly `internal-sftp` or `/usr/lib/openssh/sftp-server`) and any `ForceCommand` override.

## Platform notes
- **PowerShell and cmd:** OpenSSH `sftp.exe` on Windows sends the same subsystem request; fixes must be applied in the remote server's `sshd_config` and reloaded cleanly.

## Prevent it
- Validate `sshd_config` edits with `sudo sshd -t` before reloading `sshd`.

## See also
- [sftp](/command/sftp)
- [sshd](/command/sshd)
- [ssh](/command/ssh)
- [err-ssh-channel-open-failed-administratively-prohibited](/error/err-ssh-channel-open-failed-administratively-prohibited)
