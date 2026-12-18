---
slug: err-ssh-permission-denied-publickey
title: "Permission denied (publickey)"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
  - "<x>@<x>: Permission denied (publickey)."
  - "Permission denied (publickey)."
  - "Permission denied (publickey,gssapi-keyex,gssapi-with-mic)."
  - "No more authentication methods to try."
alsoSeenAs:
  - "ssh rejects my private key"
  - "ssh fails to log in with publickey error"
  - "remote server refuses ssh key authentication"
  - "ssh asks for nothing and immediately denies access"
commands: [ssh, ssh-add, ssh-keygen]
relatedTasks: [how-debug-ssh-permission-denied-publickey, how-set-up-passwordless-ssh-login]
relatedErrors: [err-permission-denied]
status: draft
---

## What it means
The remote OpenSSH server (`sshd`) rejected every public key your SSH client offered—or your client had no usable key to offer—and password authentication is disabled on the server.

## Likely causes
1. Connecting with the wrong remote username (for example `root` instead of `ubuntu` or `ec2-user`).
2. Your private key is not loaded in `ssh-agent` and is not at a default path (`~/.ssh/id_ed25519` or `~/.ssh/id_rsa`).
3. Your public key (`.pub`) is missing from `~/.ssh/authorized_keys` on the remote user's home directory.
4. Permissions on `~/.ssh` (`700`) or `~/.ssh/authorized_keys` (`600`) on the server—or on your local private key—are too permissive.
5. `ssh-agent` offered 6+ other keys first and hit the server's `MaxAuthTries` limit before reaching the right key.

## How to fix it
1. Trace the handshake with `-vvv` and `-o IdentitiesOnly=yes` to see which user and key SSH actually sends:
   ```bash
   ssh -vvv -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes alex@203.0.113.10
   ```
   > Prints `Offering public key: ...` followed by `Server accepts key` (if accepted) or `Authentications that can continue: publickey` (if rejected).
2. Verify your key is loaded in `ssh-agent` and check its fingerprint:
   ```bash
   ssh-add -l && ssh-keygen -lf ~/.ssh/id_ed25519.pub
   ```
   > Lists loaded agent identities and prints the SHA-256 fingerprint to compare against the server's `authorized_keys`.
3. Lock down local private key permissions so OpenSSH does not silently skip it:
   ```bash
   chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519
   ```
   > Restricts `~/.ssh` to owner-only access and the private key to owner read/write.

## Platform notes
- **Windows:** OpenSSH on Windows ignores `chmod`; use `icacls "$env:USERPROFILE\.ssh\id_ed25519" /inheritance:r /grant:r "$env:USERNAME:(R)"` if key permissions are too open.

## Prevent it
- Define explicit `Host`, `User`, `IdentityFile`, and `IdentitiesOnly yes` entries in `~/.ssh/config`.

## See also
- [ssh](/command/ssh)
- [ssh-add](/command/ssh-add)
- [Debug SSH Permission Denied](/how/how-debug-ssh-permission-denied-publickey)
