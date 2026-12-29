---
slug: err-ssh-host-key-verification-failed
title: "Host key verification failed."
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "Host key verification failed."
alsoSeenAs:
- ssh host key verification failed
- git clone or git push host key verification failed
- scp or sftp fails with host key verification failed
- ssh refuses to connect after server rebuild
- ci pipeline ssh host key verification failed
commands: [ssh, ssh-keygen]
relatedTasks: [how-fix-ssh-host-key-changed-warning, how-generate-and-copy-ssh-key, how-connect-through-jump-host-bastion-ssh]
relatedErrors: [err-ssh-remote-host-identification-has-changed, err-ssh-permission-denied-publickey]
status: draft
---

## What it means
OpenSSH refused to connect because it could not verify the remote server's cryptographic host key against `~/.ssh/known_hosts`—either the stored key conflicts with what the server sent, or the host is unknown and non-interactive mode prevented accepting it.

## Likely causes
1. The server was rebuilt, reinstalled, or assigned a recycled IP address, generating a new host key that conflicts with `~/.ssh/known_hosts`.
2. A script, CI job, or Git command connected to a brand-new host non-interactively without the host key pre-populated in `known_hosts`.
3. You answered `no` at the first-time `Are you sure you want to continue connecting?` prompt.
4. A man-in-the-middle (MITM) attack or DNS hijack is redirecting your SSH traffic to an untrusted machine.

## How to fix it

### 1. Inspect the existing stored entry in known_hosts
```bash
ssh-keygen -F host.example.com
```
> Prints the line number and stored host key if an entry already exists, or prints nothing if the host has never been trusted yet.

### 2. Verify the server's real fingerprint out of band
```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```
> Run this on the server's cloud console or check your hosting provider's published fingerprints (for example, GitHub's documented SSH key fingerprints). Never skip verification on untrusted networks.

### 3. Remove the stale known_hosts entry after confirming the change
```bash
ssh-keygen -R host.example.com
```
> **Warning:** Removing a host key disables protection against a man-in-the-middle attack for that host until you verify the new key. Only run `ssh-keygen -R` after Step 2 confirms the server was legitimately rebuilt or replaced. Prints `Updated.` and saves a backup at `~/.ssh/known_hosts.old`.

### 4. Reconnect and verify the new fingerprint
```bash
ssh user@host.example.com
```
> Prompts with the new server's SHA256 fingerprint. Confirm it matches Step 2 before typing `yes`.

## Platform notes
- **PowerShell and cmd:** `ssh-keygen -F` and `ssh-keygen -R` work identically in Windows OpenSSH against `%USERPROFILE%\.ssh\known_hosts`.
- **CI / automation:** Never use `-o StrictHostKeyChecking=no` in production pipelines; instead, pre-populate a verified `known_hosts` file or use `-o StrictHostKeyChecking=accept-new` only when first-connect trust is acceptable.

## Prevent it
- Use `ssh-keygen -R <host>` instead of deleting the entire `~/.ssh/known_hosts` file whenever you rebuild a known VM.
- In CI/CD pipelines, pin verified host keys in a checked-in `known_hosts` file and pass `-o UserKnownHostsFile=./known_hosts`.

## See also
- [ssh](/command/ssh)
- [ssh-keygen](/command/ssh-keygen)
