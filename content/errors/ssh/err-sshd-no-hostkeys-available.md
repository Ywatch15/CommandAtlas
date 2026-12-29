---
slug: err-sshd-no-hostkeys-available
title: "sshd: no hostkeys available -- exiting."
tool: sshd
category: ssh
platforms: [unix]
difficulty: advanced
signatures:
- "sshd: no hostkeys available -- exiting."
alsoSeenAs:
- sshd fails no host keys available
- ssh daemon exits immediately no hostkeys
- missing /etc/ssh/ssh_host_* keys
- sshd -t no hostkeys available
- server sshd refuses to start
commands: [sshd, ssh-keygen]
relatedTasks: [how-fix-ssh-host-key-changed-warning, how-generate-and-copy-ssh-key, how-generate-ssh-key-pair]
relatedErrors: [err-ssh-connection-refused, err-ssh-no-matching-host-key-type]
status: draft
---

## What it means
The SSH daemon (`sshd`) refused to start because no valid host key files were found or readable at the paths configured in `sshd_config`.

## Likely causes
1. Host keys under `/etc/ssh/` (such as `ssh_host_ed25519_key` or `ssh_host_rsa_key`) were never generated or were deleted.
2. `HostKey` directives in `/etc/ssh/sshd_config` point to missing or unreadable files.
3. File permissions or ownership on `/etc/ssh/ssh_host_*_key` are too permissive or invalid.

## How to fix it

### 1. Generate missing SSH host keys and check config syntax
```bash
sudo ssh-keygen -A && sudo sshd -t
```
> Generates any missing default host keys (`-A`) and validates `/etc/ssh/sshd_config` with exit status `0` if valid.

### 2. Inspect configured HostKey entries
```bash
sudo sshd -T | grep -i '^hostkey '
```
> Prints the exact host key paths `sshd` expects so you can verify each file exists.

## Platform notes
- **GNU/Linux vs BSD/macOS:** `ssh-keygen -A` is standard on OpenSSH Linux distributions; on Windows Server OpenSSH, host keys are generated automatically on service start or via `ssh-keygen -A` in an Administrator shell.

## Prevent it
- Keep `/etc/ssh/ssh_host_*` files out of ad-hoc cleanup scripts and always run `sudo sshd -t` before restarting `sshd`.

## See also
- [sshd](/command/sshd)
- [ssh-keygen](/command/ssh-keygen)
- [err-ssh-connection-refused](/error/err-ssh-connection-refused)
- [err-ssh-no-matching-host-key-type](/error/err-ssh-no-matching-host-key-type)
