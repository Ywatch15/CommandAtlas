---
slug: err-ssh-too-many-authentication-failures
title: "Received disconnect from <x> port <x>:2: Too many authentication failures"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Received disconnect from <x> port <x>:2: Too many authentication failures"
- "Received disconnect from <x> port <x>:2: Too many authentication failures for <x>"
- "Disconnected from <x> port <x>"
alsoSeenAs:
- ssh too many authentication failures before password prompt
- ssh disconnects immediately when I have many keys in ssh-agent
- too many authentication failures even with -i flag
- ssh-agent offering wrong keys to server
commands: [ssh, ssh-add, ssh-agent]
relatedTasks: [how-set-up-passwordless-ssh-login]
relatedErrors: [err-ssh-permission-denied-publickey, err-ssh-connection-closed-by-remote-host]
status: draft
---

## What it means
Your SSH client tried more authentication attempts than the server's `MaxAuthTries` limit (default `6`), so `sshd` disconnected before reaching your valid key or password prompt.

## Likely causes
1. `ssh-agent` has many keys loaded and offers all of them automatically before trying the key you passed with `-i`.
2. `~/.ssh/config` lists multiple global `IdentityFile` entries without `IdentitiesOnly yes`.
3. The server is hardened with a low `MaxAuthTries` value (such as `2` or `3`), leaving no room for unrelated keys.

## How to fix it

### 1. Inspect how many keys ssh-agent is offering
```bash
ssh-add -l
```
> Lists every key currently loaded in `ssh-agent`. If you see 5 or more keys, SSH offers each one on every connection by default.

### 2. Force SSH to offer only the exact key you specify
```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519_prod user@host
```
> Connects using strictly `~/.ssh/id_ed25519_prod`, skipping all other keys in `ssh-agent`.

### 3. Bypass public keys completely if you need password login
```bash
ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password user@host
```
> Skips all SSH keys and goes straight to the server's password prompt.

### 4. Clear stale keys from ssh-agent if needed
```bash
ssh-add -D && ssh-add ~/.ssh/id_ed25519_prod
```
> Removes all cached identities from `ssh-agent` (`All identities removed.`) and reloads only the key you need.

## Platform notes
- **PowerShell and cmd:** `ssh -o IdentitiesOnly=yes -i ...` and `ssh-add -l` / `ssh-add -D` work identically in Windows OpenSSH.
- **macOS:** If keys reappear in `ssh-agent` automatically, check `AddKeysToAgent` in `~/.ssh/config` and pin `IdentitiesOnly yes` per `Host` block.

## Prevent it
- Add `IdentitiesOnly yes` alongside `IdentityFile` inside each `Host` block in `~/.ssh/config` so each server only receives its matching key.

## See also
- [ssh](/command/ssh)
- [ssh-add](/command/ssh-add)
- [ssh-agent](/command/ssh-agent)
- [How do I set up passwordless SSH login?](/how/how-set-up-passwordless-ssh-login)
