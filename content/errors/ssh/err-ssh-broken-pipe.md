---
slug: err-ssh-broken-pipe
title: "client_loop: send disconnect: Broken pipe"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "client_loop: send disconnect: Broken pipe"
- "packet_write_wait: Connection to <x> port <x>: Broken pipe"
- "Write failed: Broken pipe"
alsoSeenAs:
- ssh freezes then says broken pipe
- ssh disconnects when left idle
- ssh session drops after a few minutes of inactivity
- ssh broken pipe on wifi or vpn
- ssh tunnel dies with broken pipe
commands: [ssh, autossh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-connection-closed-by-remote-host, err-ssh-connection-timed-out, err-ssh-kex-connection-reset-by-peer]
status: draft
---

## What it means
Your SSH client tried to send data to the remote server, but the underlying TCP connection was already closed or dropped by a router, firewall, or network change.

## Likely causes
1. A home router, corporate firewall, or cloud NAT gateway expired the idle TCP connection after several minutes with no traffic.
2. Your laptop switched Wi-Fi networks, went to sleep, or dropped its VPN tunnel.
3. The remote server rebooted, lost network connectivity, or closed idle sessions via `ClientAliveInterval`.

## How to fix it

### 1. Send periodic SSH keepalive packets from your client
```bash
ssh -o ServerAliveInterval=60 -o ServerAliveCountMax=3 user@host
```
> Connects normally and sends an encrypted keepalive packet every 60 seconds, preventing NAT routers and firewalls from closing idle sessions.

### 2. Make keepalives permanent in ~/.ssh/config
```bash
cat <<'EOF' >> ~/.ssh/config

Host *
  ServerAliveInterval 60
  ServerAliveCountMax 3
EOF
```
> Prints no output on success. Verify the active setting with `ssh -G host | grep -i serveralive`, which should print `serveraliveinterval 60` and `serveralivecountmax 3`.

### 3. Wrap long-lived SSH tunnels with autossh
```bash
autossh -M 0 -N -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -L 127.0.0.1:15432:127.0.0.1:5432 user@host
```
> Keeps the port-forwarding tunnel open and automatically reconnects whenever a brief network drop kills the session.

### 4. Check server-side idle timeout settings if disconnects persist
```bash
sudo sshd -T | grep -i clientalive
```
> Prints `clientaliveinterval` and `clientalivecountmax`. If the server enforces a short idle disconnect, keep long-running commands inside `tmux` on the server so work continues if you disconnect.

## Platform notes
- **Linux and macOS:** Older OpenSSH versions print `packet_write_wait: Connection to <x> port <x>: Broken pipe` or `Write failed: Broken pipe`; OpenSSH 8.2+ prints `client_loop: send disconnect: Broken pipe`.
- **PowerShell and cmd:** Put the same `Host *` `ServerAliveInterval 60` block in `%USERPROFILE%\.ssh\config`. Verify with `ssh -G host | Select-String serveralive`.

## Prevent it
- Set `ServerAliveInterval 60` and `ServerAliveCountMax 3` under `Host *` in `~/.ssh/config`.
- Run long builds, migrations, or backups inside `tmux` on the remote host so a broken pipe never kills the running process.

## See also
- [ssh](/command/ssh)
- [autossh](/command/autossh)
