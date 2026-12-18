---
slug: err-address-already-in-use
title: "Address already in use (EADDRINUSE)"
tool: network
category: networking
platforms: [any]
difficulty: beginner
signatures:
  - "Error: listen EADDRINUSE: address already in use <x>"
  - "OSError: [Errno 98] Address already in use"
  - "bind() to <x> failed (98: Address already in use)"
  - "listen tcp <x>: bind: address already in use"
alsoSeenAs:
  - "port is already in use by another process"
  - "server fails to start because port 3000 or 8080 is busy"
  - "eaddrinuse when starting node python or nginx"
  - "only one usage of each socket address is normally permitted"
commands: [ss, lsof, kill, systemctl]
relatedTasks: [how-check-which-process-uses-a-port]
relatedErrors: [err-kubectl-connection-refused]
status: draft
---

## What it means
Another process (or a leftover instance of your own app) is already bound to the same IP address and TCP/UDP port (`EADDRINUSE` / `Errno 98`), so the kernel rejected your server's `bind()` call.

## Likely causes
1. A previous dev server instance is still running in the background or another terminal tab.
2. A system service (`nginx`, `apache2`, `postgresql`) or Docker container is already listening on that port.
3. A supervisor (`systemd` or `nodemon`) restarted the process while you tried to launch a second copy manually.

## How to fix it
1. Find the exact PID and program listening on the conflicting port (for example `8080`):
   ```bash
   sudo ss -tulpn 'sport = :8080'
   ```
   > Prints the listening socket row with `users:(("node",pid=18422,fd=21))`.
2. Inspect the process before stopping it so you do not kill a managed service:
   ```bash
   ps -fp 18422 -ww
   ```
   > Shows the full command line and parent PID (`PPID`).
3. Stop the standalone process gracefully with `SIGTERM` (or stop the systemd unit / Docker container if managed):
   ```bash
   kill 18422
   ```
   > Allows the process to close its socket cleanly and free port `8080`.

## Platform notes
- **macOS:** Use `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN` instead of `ss`.
- **Windows:** Find the owning PID with `netstat -ano | findstr :8080` and inspect/stop it with `Get-Process -Id <PID>` / `Stop-Process -Id <PID>`.

## See also
- [ss](/command/ss)
- [lsof](/command/lsof)
- [kill](/command/kill)
