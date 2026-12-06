---
slug: keep-a-job-running-after-logout
title: Keep a Long Job Running After You Log Out
category: processes
difficulty: beginner
tags: [background-jobs, tmux, nohup, ssh]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: tmux
    note: Start a persistent terminal session you can detach from and reattach to later.
  - command: nohup
    note: Alternatively launch a non-interactive background job immune to hangup signals.
  - command: jobs
    note: Check background jobs tied to your current shell session.
  - command: ps
    note: Verify the detached job is still running cleanly after reconnecting.
relatedWorkflows: [stop-a-runaway-process, watch-live-logs, troubleshoot-slow-server]
status: draft
---

## Overview
When an SSH connection drops or you close your terminal window, the shell sends `SIGHUP` (hangup) and kills any running foreground commands. This workflow shows how to keep long builds, migrations, or transfers alive safely using `tmux` (best when you want to reattach and watch live output) or `nohup` (best for fire-and-forget scripts), and how to verify they survived disconnection. Targets Linux and macOS shells; requires `tmux` installed for Step 1.

## Workflow Execution

### Step 1: Start a detachable session with `tmux`
```bash
tmux new -s db-migration
```
Opens a named `tmux` session (`db-migration`). Run your long-running command inside it, then press `Ctrl+B` followed by `D` to detach cleanly (`[detached (from session db-migration)]`). After logging out and back in, reconnect with `tmux attach -t db-migration`.

Prefer `tmux` whenever you might need to answer a prompt, watch progress bars, or reattach to the live terminal later. Because the `tmux` server runs independently of your SSH session, network drops never kill processes inside it.

### Step 2: Run a fire-and-forget job with `nohup`
```bash
nohup ./export-data.sh > export.log 2>&1 </dev/null &
```
Starts `./export-data.sh` in the background (`&`), ignores `SIGHUP` signals (`nohup`), redirects both stdout and stderr to `export.log`, and closes stdin (`</dev/null`) so the process never stalls waiting for terminal input. The shell prints the job number and PID (for example, `[1] 24110`).

Use `nohup` when `tmux` is not installed or when you only need a log file rather than an interactive terminal. Explicitly redirecting `> export.log 2>&1 </dev/null` keeps SSH from hanging when you type `exit`.

### Step 3: Inspect active background jobs with `jobs`
```bash
jobs -l
```
Lists background jobs started in your current shell along with their job number (`[1]`), numeric PID (`24110`), status (`Running` or `Done`), and command line.

Checking `jobs -l` right after launching confirms the process did not immediately crash with a syntax error or stop waiting for terminal input (`Stopped (tty input)`). Note that `jobs` only tracks jobs from the *current* shell session—once you log out and back in, use `ps` instead.

### Step 4: Verify the job survived logout with `ps`
```bash
ps -fp 24110
```
After opening a new terminal or reconnecting over SSH, checks that PID `24110` is still alive and prints its uptime, CPU time, and full command (or run `ps -ef | grep "[e]xport-data.sh"` if you did not save the PID).

Confirming with `ps` in a fresh session proves the job truly detached from your old terminal and is still making progress.

## References
- [tmux command reference](/command/tmux)
- [nohup command reference](/command/nohup)
- [jobs command reference](/command/jobs)
- [ps command reference](/command/ps)
