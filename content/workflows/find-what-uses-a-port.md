---
slug: find-what-uses-a-port
title: Find What Is Using a Port
category: networking
difficulty: beginner
tags: [ports, sockets, troubleshooting, processes]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: ss
    note: Check which local address and process is listening on the conflicting port.
  - command: lsof
    note: Cross-check the listening socket, user, and open file descriptors (portable across Linux and macOS).
  - command: ps
    note: Inspect the owning PID's full command line and parent process before stopping it.
  - command: kill
    note: Stop the conflicting process gracefully with SIGTERM before restarting your app.
relatedWorkflows: [stop-a-runaway-process, open-and-verify-a-firewall-port, capture-and-inspect-traffic]
status: draft
---

## Overview
When an application crashes at startup with `Address already in use` (`EADDRINUSE`), another process or leftover dev server is already bound to that port. This workflow finds the exact listener, verifies what it is so you do not kill a critical service, and frees the port safely. Targets Linux and macOS shells (Step 1 `ss` is Linux-only; start at Step 2 `lsof` on macOS); requires `sudo` to see sockets owned by `root` or other users.

## Workflow Execution

### Step 1: Identify the listening socket with `ss`
```bash
sudo ss -tulpn 'sport = :8080'
```
Queries the Linux kernel socket table for TCP (`-t`) and UDP (`-u`) listeners (`-l`) on port `8080` with numeric ports (`-n`) and process ownership (`-p`). Output includes the bound address (`127.0.0.1:8080` or `*:8080`) and `users:(("node",pid=18422,fd=21))`.

Starting with `ss` is instantaneous on Linux even on busy servers with thousands of connections, and immediately tells you whether the port is bound locally (`127.0.0.1`) or on all interfaces (`*`).

### Step 2: Cross-check the listener with `lsof`
```bash
sudo lsof -nP -iTCP:8080 -sTCP:LISTEN
```
Lists only processes in `LISTEN` state on TCP port `8080` without slow DNS or service-name lookups (`-nP`), printing `COMMAND`, `PID`, `USER`, and the exact bound address. Works identically on both Linux and macOS.

Filtering strictly with `-sTCP:LISTEN` is essential: without it, `lsof -i :8080` also lists browsers or clients *connected to* port 8080, which could mislead you into stopping a client instead of the server.

### Step 3: Inspect the owning process with `ps`
```bash
ps -fp 18422 -ww
```
Prints the owning user, parent PID (`PPID`), start time, and full untruncated command line (`-ww`) for PID `18422`. Confirm whether it is a forgotten dev server or a managed daemon (like `nginx` or Docker).

Inspecting with `ps` before sending any signal prevents stopping a shared database or reverse proxy by mistake. If the process is managed by `systemd` or Docker, stop the service or container cleanly rather than killing the raw PID.

### Step 4: Free the port gracefully with `kill`
```bash
kill 18422 && sleep 2 && sudo ss -tulpn 'sport = :8080'
```
Sends a graceful `SIGTERM` to PID `18422`, waits 2 seconds, and rechecks port `8080` to confirm it is now empty.

**Warning:** Do not jump straight to `kill -9 18422` (`SIGKILL`)—give the program a chance to flush open files and close sockets cleanly first. Only escalate to `kill -9` if the process remains stuck in `ps -p 18422` after several seconds.

## References
- [ss command reference](/command/ss)
- [lsof command reference](/command/lsof)
- [ps command reference](/command/ps)
- [kill command reference](/command/kill)
