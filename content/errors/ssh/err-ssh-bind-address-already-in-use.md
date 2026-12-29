---
slug: err-ssh-bind-address-already-in-use
title: "bind: Address already in use"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "bind [<x>]:<x>: Address already in use"
alsoSeenAs:
- ssh local port forwarding address already in use
- ssh -L port already bound
- autossh bind address already in use
- cannot bind local port for ssh tunnel
- port conflict on ssh tunnel
commands: [ssh, autossh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-channel-open-failed-administratively-prohibited]
status: draft
---

## What it means
OpenSSH could not bind the local listening socket for port forwarding (`-L` or `-D`) because another process or an earlier tunnel already occupies that address and port.

## Likely causes
1. A previous `ssh` or `autossh` tunnel is still holding the local port open.
2. Another local service (such as a dev server, proxy, or container) is already listening on that port.
3. A lingering `TIME_WAIT` or dual-stack (`IPv4`/`IPv6`) bind conflict is blocking the port.

## How to fix it

### 1. Pick a free local port for the tunnel
```bash
ssh -N -L 18080:localhost:8080 user@host
```
> Binds `18080` locally instead of the busy port so you can verify the tunnel immediately.

### 2. Identify the process holding the local port (Linux)
```bash
ss -tulpn | grep ':8080 '
```
> Lists the socket state and owning process if one is visible; stop the conflicting service or stale tunnel before retrying.

## Platform notes
- **PowerShell and cmd:** Check local listeners with `Get-NetTCPConnection -LocalPort 8080` in PowerShell or `netstat -ano | findstr :8080` in `cmd`.
- **GNU/Linux vs BSD/macOS:** `ss` is Linux-specific; on macOS, use `lsof -iTCP:8080 -sTCP:LISTEN` to find the owning PID.

## Prevent it
- Track background SSH tunnel PIDs or use SSH `ControlMaster` / dedicated ports per environment so stale tunnels do not collide.

## See also
- [ssh](/command/ssh)
- [autossh](/command/autossh)
- [err-ssh-remote-port-forwarding-failed](/error/err-ssh-remote-port-forwarding-failed)
- [err-ssh-channel-open-failed-administratively-prohibited](/error/err-ssh-channel-open-failed-administratively-prohibited)
