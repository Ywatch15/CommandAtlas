---
slug: err-ssh-no-matching-cipher
title: "Unable to negotiate with <x> port <x>: no matching cipher found"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Unable to negotiate with <x> port <x>: no matching cipher found. Their offer: <x>"
alsoSeenAs:
- ssh no matching cipher found
- cannot ssh into old cisco switch aes128-cbc or 3des-cbc
- ssh cipher mismatch with legacy server
- ssh fails with aes256-cbc not supported
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-no-matching-key-exchange-method, err-ssh-no-matching-host-key-type]
status: draft
---

## What it means
Your SSH client and the remote server could not agree on a symmetric encryption cipher to protect the session. Modern OpenSSH disabled older CBC-mode and `3des-cbc` ciphers by default, and the remote device offered no modern AEAD or CTR ciphers.

## Likely causes
1. You are connecting to legacy network hardware (switches, firewalls, routers, or old appliances) that only supports `aes128-cbc`, `aes256-cbc`, or `3des-cbc`.
2. The remote `/etc/ssh/sshd_config` pins a custom `Ciphers` list that excludes modern defaults (`chacha20-poly1305@openssh.com`, `aes256-gcm@openssh.com`, `aes128-ctr`).
3. Your local `~/.ssh/config` restricts `Ciphers` too tightly for the target host.

## How to fix it

### 1. List ciphers supported by your local client
```bash
ssh -Q cipher
```
> Prints all supported ciphers. Pick the strongest overlap with the server's `Their offer:` list (prefer `aes256-cbc` or `aes128-cbc` over `3des-cbc`).

### 2. Enable the strongest offered cipher for one session
```bash
ssh -o Ciphers=+aes128-cbc user@192.168.1.1
```
> Appends `aes128-cbc` for this connection only and proceeds with the SSH handshake.

### 3. Scope the legacy cipher to a single host in ~/.ssh/config
```bash
cat <<'EOF' >> ~/.ssh/config

Host legacy-router
  HostName 192.168.1.1
  User admin
  Ciphers +aes128-cbc
EOF
```
> Isolates the legacy cipher strictly to `legacy-router` so modern servers continue using authenticated encryption (`gcm` / `chacha20-poly1305`). Verify with `ssh -G legacy-router | grep ciphers`.

### 4. Inspect and modernize Ciphers on servers you manage
```bash
sudo sshd -T | grep -i ciphers
```
> Prints the server's active cipher list. Remove outdated manual `Ciphers` overrides in `/etc/ssh/sshd_config` (or add `aes256-gcm@openssh.com,chacha20-poly1305@openssh.com,aes256-ctr`), test with `sudo sshd -t`, and reload `sshd`.

## Platform notes
- **Linux, macOS, and Windows:** `-o Ciphers=+...` and `ssh -Q cipher` work identically across modern OpenSSH clients on all platforms.
- **Combined legacy errors:** Older appliances that fail on `Ciphers` frequently also need `-o KexAlgorithms=+...` and `-o HostKeyAlgorithms=+...` in the same `Host` block.

## Prevent it
- Upgrade firmware on legacy switches and appliances to enable `aes128-ctr` or `aes256-gcm@openssh.com`.
- Avoid hardcoding narrow `Ciphers` lines in `sshd_config` unless required by a compliance baseline, and review them before OS upgrades.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
