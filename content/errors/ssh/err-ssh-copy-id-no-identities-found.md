---
slug: err-ssh-copy-id-no-identities-found
title: "ssh-copy-id: ERROR: No identities found"
tool: ssh-copy-id
category: ssh
platforms: [unix]
difficulty: beginner
signatures:
- "/usr/bin/ssh-copy-id: ERROR: No identities found"
alsoSeenAs:
- ssh-copy-id no identities found
- no public key found to copy with ssh-copy-id
- ssh-copy-id fails missing id_rsa or id_ed25519
- cannot copy ssh key no identities
- ssh-copy-id error before password prompt
commands: [ssh-copy-id, ssh-keygen]
relatedTasks: [how-generate-and-copy-ssh-key, how-fix-ssh-host-key-changed-warning, how-generate-ssh-key-pair]
relatedErrors: [err-ssh-identity-file-not-accessible, err-ssh-permission-denied-publickey, err-ssh-add-could-not-open-agent]
status: draft
---

## What it means
`ssh-copy-id` could not find any local public key (`*.pub`) in `~/.ssh` or loaded in `ssh-agent` to install on the remote server.

## Likely causes
1. You have not generated an SSH key pair yet on this machine.
2. Your key pair lives under a custom filename and was not passed with `-i`.
3. `ssh-agent` has no keys loaded and no default `~/.ssh/id_*.pub` file exists.

## How to fix it

### 1. Generate an Ed25519 SSH key pair
```bash
ssh-keygen -t ed25519 -C "user@example.com"
```
> Creates `~/.ssh/id_ed25519` and `~/.ssh/id_ed25519.pub` and prints the key fingerprint.

### 2. Copy the public key to the server
```bash
ssh-copy-id -i ~/.ssh/id_ed25519.pub user@host
```
> Appends your public key to `~/.ssh/authorized_keys` on `user@host` and reports the number of keys added.

## Platform notes
- **GNU/Linux vs BSD/macOS:** Both Linux and macOS support `ssh-copy-id` when installed; on Windows PowerShell/cmd without `ssh-copy-id`, append the `.pub` content via `ssh` into `~/.ssh/authorized_keys`.

## Prevent it
- Generate a key pair once per workstation and pass `-i <path-to-pub>` whenever using non-default key names.

## See also
- [ssh-copy-id](/command/ssh-copy-id)
- [ssh-keygen](/command/ssh-keygen)
- [err-ssh-identity-file-not-accessible](/error/err-ssh-identity-file-not-accessible)
- [err-ssh-permission-denied-publickey](/error/err-ssh-permission-denied-publickey)
