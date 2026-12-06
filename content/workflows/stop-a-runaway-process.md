---
slug: stop-a-runaway-process
title: Find and Stop a Runaway Process
category: processes
difficulty: beginner
tags: [processes, cpu, kill, troubleshooting]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: top
    note: Spot the runaway process consuming excessive CPU or memory in real time.
  - command: ps
    note: Inspect the process's full command line, owner, and parent PID before touching it.
  - command: pgrep
    note: Check whether multiple instances or child workers of the same program are running.
  - command: kill
    note: Send a graceful SIGTERM first, then escalate to SIGKILL only if it refuses to exit.
relatedWorkflows: [troubleshoot-slow-server, investigate-service-failure, find-what-uses-a-port]
status: draft
---

## Overview
A stuck script or runaway worker can saturate CPU cores and make a machine unresponsive. This workflow identifies the exact process, verifies what it is doing so you do not stop the wrong service, and shuts it down gracefully before escalating to a force-kill. Targets Linux and macOS shells; requires `sudo` only if the target process belongs to another user or `root`.

## Workflow Execution

### Step 1: Identify the runaway process with `top`
```bash
top -b -n 1 -o %CPU | head -n 15
```
Prints a single snapshot sorted by CPU usage (`-o %CPU` on Linux; use `top -l 1 -o cpu -n 10` on macOS) showing each process's `PID`, `USER`, `%CPU`, `%MEM`, and short `COMMAND` name. Note the `PID` of the runaway entry at the top of the list.

Starting with `top` catches live spikes that lifetime-average tools miss. Never jump straight to killing a PID from `top` alone, because `top` truncates long command lines and can hide which script or service a generic `python` or `node` process actually belongs to.

### Step 2: Inspect the full command line and parent with `ps`
```bash
ps -fp 18422 -ww
```
Displays the owning user, `PID`, parent `PPID`, start time, and full untruncated command arguments (`-ww`) for PID `18422`. Confirm that it is the runaway job you expect rather than a database, SSH session, or critical system daemon.

Verifying with `ps` prevents accidental outages. Seeing the `PPID` also warns you if a supervisor like `systemd` will immediately respawn the process after you stop it, in which case you should stop the service unit instead.

### Step 3: Check for sibling instances with `pgrep`
```bash
pgrep -af "worker.py"
```
Lists every running process whose full command line matches `worker.py` on Linux (use `pgrep -fl "worker.py"` on macOS), printing each PID alongside its invocation. If one runaway job spawned five identical workers, you see all of them here.

Running `pgrep` before `kill` keeps you from stopping one worker while its siblings keep hammering the host. It also gives you a clean, read-only preview of every PID you may need to address.

### Step 4: Stop the process gracefully with `kill`
```bash
kill 18422 && sleep 5 && ps -p 18422
```
Sends the default `SIGTERM` signal (`15`), waits 5 seconds, and checks whether PID `18422` is still present. If `ps -p 18422` prints only the header row, the process flushed its buffers and exited cleanly.

**Warning:** Do not start with `kill -9` (`SIGKILL`). `SIGKILL` bypasses all shutdown handlers and can leave corrupted files or stale lock files behind. Escalate to `kill -9 18422` only if `ps -p 18422` confirms the process ignored `SIGTERM` and remains hung.

## References
- [top command reference](/command/top)
- [ps command reference](/command/ps)
- [pgrep command reference](/command/pgrep)
- [kill command reference](/command/kill)
