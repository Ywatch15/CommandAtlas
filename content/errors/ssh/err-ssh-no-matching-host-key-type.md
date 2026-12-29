---
slug: err-ssh-no-matching-host-key-type
title: "Unable to negotiate with <x> port <x>: no matching host key type found"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Unable to negotiate with <x> port <x>: no matching host key type found. Their offer: <x>"
alsoSeenAs:
- ssh no matching host key type found their offer ssh-rsa
- ssh fails with ssh-rsa or ssh-dss after os update
- cannot ssh to old server or git host after upgrading openssh
- ubuntu 22.04 or macos refuses ssh-rsa host key
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-no-matching-key-exchange-method, err-ssh-no-matching-cipher, err-ssh-host-key-verification-failed]
status: draft
---

## What it means
Your SSH client refused to accept any of the host key signature algorithms the remote server offered. Starting with OpenSSH 8.8, SHA-1 RSA signatures (`ssh-rsa`) were disabled by default because SHA-1 is cryptographically weak.

## Likely causes
1. The remote server or embedded appliance only offers `ssh-rsa` (SHA-1) or `ssh-dss` (DSA) host keys.
2. You upgraded your local client to OpenSSH 8.8+ (Ubuntu 22.04+, macOS Ventura+, recent Windows OpenSSH) while the target device still runs an older SSH daemon.
3. The server's `/etc/ssh/sshd_config` explicitly restricts `HostKey` or `HostKeyAlgorithms` to legacy RSA only.

## How to fix it

### 1. Check which host key algorithms your client supports
```bash
ssh -Q HostKeyAlgorithms
```
> Lists all host key algorithms your client can negotiate. Confirm the server's `Their offer:` value (commonly `ssh-rsa`) is listed.

### 2. Allow the legacy host key type for a single session
```bash
ssh -o HostKeyAlgorithms=+ssh-rsa -o PubkeyAcceptedAlgorithms=+ssh-rsa user@host
```
> Temporarily re-enables `ssh-rsa` for host verification (and user key auth if the legacy server also requires SHA-1 RSA user keys) so you can log in.

### 3. Restrict the workaround to one host in ~/.ssh/config
```bash
cat <<'EOF' >> ~/.ssh/config

Host legacy-box
  HostName 192.168.1.20
  User admin
  HostKeyAlgorithms +ssh-rsa
  PubkeyAcceptedAlgorithms +ssh-rsa
EOF
```
> Keeps SHA-1 disabled globally while allowing connections to `legacy-box`. Verify with `ssh -G legacy-box | grep -E '^(hostkeyalgorithms|pubkeyacceptedalgorithms) '`.

### 4. Add an Ed25519 host key on servers you control
```bash
sudo ssh-keygen -t ed25519 -f /etc/ssh/ssh_host_ed25519_key -N ""
sudo sshd -t && sudo systemctl reload ssh
```
> Generates a modern Ed25519 host key on the remote server and validates `sshd` configuration (use `systemctl reload sshd` on RHEL/Fedora/Rocky). After this, remove the `ssh-rsa` workaround from your local config.

## Platform notes
- **OpenSSH version note:** OpenSSH 8.5+ renamed `PubkeyAcceptedKeyTypes` to `PubkeyAcceptedAlgorithms` (both are accepted on newer builds, while older clients only recognize `PubkeyAcceptedKeyTypes`).
- **DSA (`ssh-dss`) removal:** OpenSSH 9.8+ completely removed DSA support at compile time on many platforms; devices offering only `ssh-dss` must have their firmware upgraded or accessed from a dedicated legacy jump host.
- **PowerShell and cmd:** The `-o HostKeyAlgorithms=+ssh-rsa` flag works identically in Windows OpenSSH.

## Prevent it
- Generate and enable `ed25519` host keys on all servers you manage and keep OpenSSH packages patched.
- Never add `HostKeyAlgorithms +ssh-rsa` under `Host *` in `~/.ssh/config`.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
