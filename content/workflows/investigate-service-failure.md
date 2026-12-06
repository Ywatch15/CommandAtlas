---
slug: investigate-service-failure
title: Investigate a Failing systemd Service
category: linux
difficulty: intermediate
tags: [systemd, services, logs, troubleshooting]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: systemctl
    note: Check the service's unit state, exit code, and whether it is in a restart loop.
  - command: journalctl
    note: Read the service's structured logs around the failure window to find the root error.
  - command: dmesg
    note: Check the kernel ring buffer for OOM kills, AppArmor/SELinux denials, or hardware faults.
relatedWorkflows: [troubleshoot-slow-server, watch-live-logs, stop-a-runaway-process]
status: draft
---

## Overview
When a Linux daemon refuses to start or crashes repeatedly, restarting it blindly hides the cause and often makes crash loops worse. This workflow inspects the systemd unit state, reads its exact failure logs, and checks kernel-level kills so you fix the underlying issue before restarting. Targets systemd-based Linux distributions; requires `sudo` for full `journalctl` and `dmesg` access.

## Workflow Execution

### Step 1: Inspect unit status and exit code with `systemctl`
```bash
systemctl status nginx.service --no-pager -l
```
Prints whether the unit is `active`, `failed`, or `activating (auto-restart)`, the exact `Main PID` exit status (such as `status=1/FAILURE` or `signal=KILL`), the loaded unit file path, and the last 10 journal lines.

Starting with `systemctl status` gives you the exact failure mode in one screen. An exit status like `code=exited, status=1` usually points to a bad config file or missing dependency, whereas `code=killed, status=9/KILL` immediately points toward a kernel OOM kill or external signal.

### Step 2: Read full service logs with `journalctl`
```bash
sudo journalctl -u nginx.service -n 100 --no-pager
```
Displays the last 100 log entries recorded for `nginx.service` across stdout, stderr, and systemd lifecycle events (add `--since "1 hour ago"` or `-b` to limit to the current boot). Look for syntax errors, missing files, permission denials, or port-binding conflicts (`Address already in use`).

`systemctl status` truncates output to 10 lines, which frequently cuts off the stack trace or configuration error that occurred just before shutdown. `journalctl -u` shows the complete startup and crash sequence.

### Step 3: Check for kernel-level kills or errors with `dmesg`
```bash
sudo dmesg -T | grep -iE "oom|killed process|nginx|denied" | tail -n 30
```
Reads the kernel ring buffer with human-readable timestamps (`-T`) and filters for Out-Of-Memory killer messages, security module denials, or device errors. If the kernel terminated the service, you see lines such as `Out of memory: Killed process ...`.

Checking `dmesg` last catches silent kills that never appear in the application's own logs. When a process is terminated by the kernel OOM killer, the application has zero chance to log an error before dying, so `dmesg` is often the only place the true cause is recorded.

## References
- [systemctl command reference](/command/systemctl)
- [journalctl command reference](/command/journalctl)
- [dmesg command reference](/command/dmesg)
