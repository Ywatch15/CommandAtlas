---
slug: err-ssh-remote-host-identification-has-changed
title: "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!"
- "Offending <x> key in <x>:<x>"
- "Host key for <x> has changed and you have requested strict checking."
alsoSeenAs:
- ssh big warning remote host identification has changed
- ssh says someone could be eavesdropping man in the middle
- cannot ssh after reinstalling or rebuilding vm
- offending ed25519 or rsa key in known_hosts
- ssh fails after server IP was reused
commands: [ssh, ssh-keygen]
relatedTasks: [how-fix-ssh-host-key-changed-warning, how-generate-and-copy-ssh-key, how-connect-through-jump-host-bastion-ssh]
relatedErrors: [err-ssh-host-key-verification-failed, err-ssh-permission-denied-publickey]
status: draft
---

## What it means
The server presented a cryptographic host key that does not match the key previously saved for that hostname or IP address in `~/.ssh/known_hosts`. OpenSSH aborted the connection to protect you from a man-in-the-middle (MITM) attack.

## Likely causes
1. The remote server, container, or cloud VM was rebuilt or reinstalled, generating new `/etc/ssh/ssh_host_*` keys.
2. A dynamic IP address (on your LAN or a cloud provider) was reassigned to a different machine.
3. You connected to a different host behind a local port forward (such as `localhost:2222`).
4. A man-in-the-middle attack or DNS/ARP spoofing is intercepting your SSH connection.

## How to fix it

### 1. Inspect the conflicting entry in known_hosts
```bash
ssh-keygen -F host.example.com
```
> Prints the exact line number and stored public key in `~/.ssh/known_hosts`. Confirm whether you expected this host to be rebuilt or reassigned.

### 2. Verify the server's real host key fingerprint out of band
```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```
> Run this on the server's cloud serial console or local display to read its genuine `SHA256:...` fingerprint before trusting any change.

### 3. Remove only the stale entry from known_hosts
```bash
ssh-keygen -R host.example.com
```
> **Warning:** Removing a host key disables MITM protection for that host until you verify the replacement fingerprint. Only run `ssh-keygen -R` after Step 2 confirms the change is legitimate. Prints `Updated.` and saves a backup to `~/.ssh/known_hosts.old`.

### 4. Reconnect and confirm the new fingerprint
```bash
ssh user@host.example.com
```
> Displays the new `SHA256:...` fingerprint and prompts `Are you sure you want to continue connecting (yes/no/[fingerprint])?`. Match it against Step 2 before typing `yes`.

## Platform notes
- **Custom ports:** If the host uses a non-default port (such as `2222`), wrap the host and port in brackets: `ssh-keygen -R "[host.example.com]:2222"`.
- **PowerShell and cmd:** `ssh-keygen -F` and `ssh-keygen -R` work identically in Windows OpenSSH against `%USERPROFILE%\.ssh\known_hosts`.

## Prevent it
- Back up and restore `/etc/ssh/ssh_host_*` keys when migrating a long-lived server to keep its identity consistent.
- For disposable local VMs or tunnels on `localhost:2222`, isolate their host keys with `-o UserKnownHostsFile=/dev/null` only on trusted loopback addresses, never for production servers.

## See also
- [ssh](/command/ssh)
- [ssh-keygen](/command/ssh-keygen)
