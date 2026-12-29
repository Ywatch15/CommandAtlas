---
slug: err-ssh-identity-file-not-accessible
title: "Warning: Identity file not accessible: No such file or directory"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "Warning: Identity file <x> not accessible: No such file or directory."
alsoSeenAs:
- ssh identity file not found
- no such file or directory for ssh key
- wrong path in -i flag
- identityfile in ssh config points to missing key
- ssh cannot read private key
commands: [ssh, ssh-keygen]
relatedTasks: [how-fix-ssh-host-key-changed-warning, how-generate-and-copy-ssh-key, how-connect-through-jump-host-bastion-ssh]
relatedErrors: [err-ssh-load-key-invalid-format, err-ssh-permission-denied-publickey, err-ssh-bad-owner-or-permissions-config]
status: draft
---

## What it means
`ssh` tried to open a private key specified by `-i` or `IdentityFile` in `~/.ssh/config`, but the file does not exist or the path is wrong.

## Likely causes
1. A typo in the `-i` path or `IdentityFile` entry in `~/.ssh/config`.
2. The key was never generated or was stored under a different filename.
3. A relative path was resolved from a different working directory than expected.

## How to fix it

### 1. Check what keys exist in ~/.ssh
```bash
ls -la ~/.ssh
```
> Lists files in `~/.ssh` so you can confirm the exact private key filename.

### 2. Pass the verified path or generate a key
```bash
ssh -i ~/.ssh/id_ed25519 user@host
```
> Connects using the existing key if present; if missing, create one with `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519`.

### 3. Check IdentityFile lines in SSH config
```bash
grep -n "IdentityFile" ~/.ssh/config
```
> Shows configured key paths so you can fix typos or expand `~` properly.

## Platform notes
- **PowerShell and cmd:** Use `%USERPROFILE%\.ssh` (or `$env:USERPROFILE\.ssh`) instead of Unix paths when referencing Windows keys.

## Prevent it
- Verify key paths with `ls` before adding `IdentityFile` rules to `~/.ssh/config`.

## See also
- [ssh](/command/ssh)
- [ssh-keygen](/command/ssh-keygen)
- [err-ssh-load-key-invalid-format](/error/err-ssh-load-key-invalid-format)
