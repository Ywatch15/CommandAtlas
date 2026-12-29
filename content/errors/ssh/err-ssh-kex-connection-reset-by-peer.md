---
slug: err-ssh-kex-connection-reset-by-peer
title: "kex_exchange_identification: read: Connection reset by peer"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "kex_exchange_identification: read: Connection reset by peer"
- "kex_exchange_identification: Connection closed by remote host"
- "Connection reset by <x> port <x>"
alsoSeenAs:
- ssh kex_exchange_identification connection reset by peer
- ssh disconnects immediately during handshake
- fail2ban or firewall resetting ssh connection
- ssh works sometimes then resets connection
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-connection-closed-by-remote-host, err-ssh-connection-refused, err-ssh-broken-pipe]
status: draft
---

## What it means
The TCP connection to port `22` succeeded, but the remote server or a network middlebox abruptly closed or reset the socket before completing the initial SSH banner and key-exchange (`kex`) handshake.

## Likely causes
1. An intrusion-prevention tool on the server (such as `fail2ban`), TCP wrappers (`/etc/hosts.deny`), or an IP allowlist blocked your client IP immediately upon connect.
2. The server hit its `MaxStartups` unauthenticated-connection limit (common during brute-force floods or bursty parallel CI/Ansible runs).
3. A corporate firewall, VPN, or deep-packet inspection proxy terminated the SSH banner after seeing port `22` traffic.
4. `sshd` on the remote host crashed, ran out of memory/file descriptors, or is pointing at a non-SSH service on that port.

## How to fix it

### 1. Run verbose SSH to see whether the server sent its SSH banner
```bash
ssh -vvv user@host
```
> Look for `Local version string SSH-2.0-...` followed immediately by `kex_exchange_identification: read: Connection reset by peer` with no `Remote protocol version` line. That confirms the server or firewall cut the connection before even sending its SSH banner.

### 2. Check server sshd logs and fail2ban status (via console or alternate IP)
```bash
sudo journalctl -u ssh -n 50 --no-pager
sudo fail2ban-client status sshd
```
> Shows whether `sshd` logged `drop connection #... from ...` (`MaxStartups` exceeded) or if your IP appears under `Banned IP list:` in `fail2ban` (on RHEL/Fedora, use `-u sshd`).

### 3. Unban your IP or inspect MaxStartups if overloaded
```bash
sudo fail2ban-client set sshd unbanip 203.0.113.45
sudo sshd -T | grep -i maxstartups
```
> Unbans your IP immediately if `fail2ban` triggered on earlier failed logins, and prints the active `maxstartups` threshold (default `10:30:100`).

### 4. Throttle parallel SSH connections from automation tools
```bash
ssh -o ControlMaster=auto -o ControlPath=~/.ssh/cm-%r@%h:%p -o ControlPersist=60s user@host
```
> Reuses one authenticated SSH connection across rapid consecutive commands instead of opening dozens of simultaneous unauthenticated handshakes that trip `MaxStartups`.

## Platform notes
- **Linux:** Debian/Ubuntu log under `journalctl -u ssh` (or `/var/log/auth.log`); RHEL/Fedora/Rocky log under `journalctl -u sshd` (or `/var/log/secure`).
- **PowerShell and cmd:** `ssh -vvv` works identically on Windows OpenSSH; note that OpenSSH connection multiplexing (`ControlMaster`) is not supported on native Windows OpenSSH.

## Prevent it
- Whitelist trusted admin or CI IPs in `fail2ban` (`ignoreip`) and disable password authentication so brute-force bots do not exhaust `MaxStartups`.
- Use SSH multiplexing (`ControlMaster`) or cap Ansible forks when running many parallel SSH sessions against one host.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
