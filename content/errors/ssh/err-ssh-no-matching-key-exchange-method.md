---
slug: err-ssh-no-matching-key-exchange-method
title: "Unable to negotiate with <x> port <x>: no matching key exchange method found"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Unable to negotiate with <x> port <x>: no matching key exchange method found. Their offer: <x>"
alsoSeenAs:
- ssh no matching key exchange method found
- cannot ssh into old switch router or legacy server
- diffie-hellman-group1-sha1 or group14-sha1 ssh error
- ssh stopped working after upgrading macos or ubuntu
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-no-matching-host-key-type, err-ssh-no-matching-cipher]
status: draft
---

## What it means
Your modern OpenSSH client and the remote SSH server could not agree on a shared key-exchange (`KexAlgorithms`) method. Modern OpenSSH disabled older SHA-1 and weak Diffie-Hellman algorithms by default, while the remote device only offered deprecated ones.

## Likely causes
1. You are connecting to an older network switch, router, NAS, IPMI/BMC console, or legacy Linux server running an outdated OpenSSH version.
2. You upgraded your local OS (for example, Ubuntu 22.04+, macOS Ventura+, or Windows 11), which removed legacy KEX algorithms from the default client list.
3. A hardened `/etc/ssh/sshd_config` on the server restricts `KexAlgorithms` to a list that does not overlap with your client's defaults.

## How to fix it

### 1. Check which key exchange methods your client supports
```bash
ssh -Q kex
```
> Lists every KEX algorithm compiled into your local `ssh` binary. Pick the strongest algorithm that also appears in the server's `Their offer:` list (prefer `diffie-hellman-group14-sha1` over `diffie-hellman-group1-sha1`).

### 2. Enable the offered algorithm for a single connection
```bash
ssh -o KexAlgorithms=+diffie-hellman-group14-sha1 user@192.168.1.1
```
> Appends (`+`) the legacy algorithm to your client's defaults for this one command only and proceeds to host-key and user authentication.

### 3. Scope the override strictly to that legacy host in ~/.ssh/config
```bash
cat <<'EOF' >> ~/.ssh/config

Host legacy-switch
  HostName 192.168.1.1
  User admin
  KexAlgorithms +diffie-hellman-group14-sha1
EOF
```
> Applies the weaker algorithm only when connecting to `legacy-switch`, keeping modern defaults enforced for every other server. Verify with `ssh -G legacy-switch | grep kexalgorithms`.

### 4. Upgrade OpenSSH or update KexAlgorithms on servers you manage
```bash
sudo sshd -T | grep -i kexalgorithms
```
> Run on the remote Linux server once connected to see if an outdated `KexAlgorithms` line in `/etc/ssh/sshd_config` is blocking modern methods like `sntrup761x25519-sha512@openssh.com` or `curve25519-sha256`.

## Platform notes
- **Linux, macOS, and Windows:** The `-o KexAlgorithms=+...` syntax and `ssh -Q kex` work identically across modern OpenSSH clients on all three platforms.
- **Older clients:** If you see a follow-up error about host key types or ciphers right after fixing KEX, combine the needed `-o` options (see `err-ssh-no-matching-host-key-type` and `err-ssh-no-matching-cipher`).

## Prevent it
- Keep remote Linux servers and network device firmware updated so they support modern `curve25519-sha256` key exchange.
- Never place `+diffie-hellman-group1-sha1` or `+diffie-hellman-group14-sha1` under `Host *` in `~/.ssh/config`; always scope legacy algorithms to a single `Host` entry.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
