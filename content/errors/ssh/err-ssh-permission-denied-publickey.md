---
slug: err-ssh-permission-denied-publickey
title: "Permission denied (publickey)"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "Permission denied (publickey)"
- "<x>@<x>: Permission denied (publickey)."
- "Permission denied (publickey,gssapi-keyex,gssapi-with-mic)."
- "Permission denied (publickey,keyboard-interactive)."
- "No more authentication methods to try."
alsoSeenAs:
- ssh asks for a password then says denied
- server refused my ssh key
- cannot log in to server over ssh
- github says permission denied publickey
- ec2 or ubuntu server rejected my pem key
- ssh key login stopped working
- ssh fails to log in with publickey error
- remote server refuses ssh key authentication
commands: [ssh, ssh-keygen, ssh-copy-id, ssh-agent, ssh-add]
relatedTasks: [how-set-up-passwordless-ssh-login]
relatedErrors: [err-ssh-unprotected-private-key-file, err-ssh-too-many-authentication-failures, err-ssh-identity-file-not-accessible, err-ssh-host-key-verification-failed]
status: draft
---

## What it means
The SSH server accepted your network connection, requires public-key authentication, and rejected every key your client offered. Authentication failed before a shell could open.

## Likely causes
1. Your public key is not in `~/.ssh/authorized_keys` for the target user on the server.
2. You are connecting with the wrong username (for example, `root` instead of `ubuntu`, `ec2-user`, or `git`).
3. Your SSH client is offering the wrong key or not loading your key into `ssh-agent`.
4. Permissions on `~/.ssh` or `~/.ssh/authorized_keys` on the server are writable by group or others, so `sshd` ignores them.

## How to fix it

### 1. See which user and key your client offers
```bash
ssh -vvv -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519 user@host
```
> Look for `Offering public key: ...` followed by either `Server accepts key` (key matched) or `Authentications that can continue: publickey` (server rejected that key).

### 2. Load the right private key into ssh-agent
```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519 && ssh-add -l
```
> `ssh-add -l` prints the SHA256 fingerprint of your loaded key. Confirm it matches the `.pub` key installed on the server.

### 3. Verify the public key and permissions on the server
```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys && ssh-keygen -lf ~/.ssh/authorized_keys
```
> Prints the SHA256 fingerprints installed on the server. If your key is missing, append your `.pub` line (or use `ssh-copy-id` if password login is still enabled).

## Platform notes
- **macOS:** Add keys to the Apple Keychain with `ssh-add --apple-use-keychain ~/.ssh/id_ed25519` so they persist across reboots.
- **PowerShell and cmd:** Key files live in `%USERPROFILE%\.ssh`. Check and tighten permissions with `icacls` instead of `chmod`, and start the built-in `ssh-agent` Windows service before running `ssh-add`.

## Prevent it
- Install keys with `ssh-copy-id -i ~/.ssh/id_ed25519.pub user@host` so remote permissions are set automatically.
- Pin `User`, `IdentityFile`, and `IdentitiesOnly yes` per host inside `~/.ssh/config`.

## See also
- [ssh](/command/ssh)
- [ssh-copy-id](/command/ssh-copy-id)
- [ssh-add](/command/ssh-add)
- [ssh-agent](/command/ssh-agent)
- [How do I set up passwordless SSH login?](/how/how-set-up-passwordless-ssh-login)
