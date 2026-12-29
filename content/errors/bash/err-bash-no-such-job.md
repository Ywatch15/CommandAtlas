---
slug: err-bash-no-such-job
title: "bash: fg: <x>: no such job"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: fg: <x>: no such job"
- "bash: fg: current: no such job"
- "bash: bg: <x>: no such job"
- "bash: bg: current: no such job"
- "bash: kill: %<x>: no such job"
alsoSeenAs:
- bash fg current no such job
- cannot bring background process back with fg
- bash bg no such job
- suspended vim or command disappeared from jobs
commands: [jobs, fg, bg, bash]
relatedTasks: [how-pause-and-background-running-command]
relatedErrors: [err-command-not-found]
status: draft
---

## What it means
You tried to resume or signal a shell job (`fg`, `bg`, or `kill %1`), but your current interactive shell has no job matching that job ID (or no active background/stopped jobs at all).

## Likely causes
1. The background job already finished and exited before you ran `fg`.
2. You switched to a different terminal tab, tmux pane, or SSH session—shell jobs belong strictly to the single shell process that started them.
3. You passed a system PID (like `fg 14820`) instead of a shell job number (`fg %1`).
4. You detached the job earlier with `disown` or started it inside a subshell.

## How to fix it

### 1. List all jobs owned by your current shell session
```bash
jobs -l
```
> Prints each active job number (`[1]`, `[2]`), its PID, status (`Stopped` or `Running`), and command. Empty output confirms no jobs exist in this terminal.

### 2. Resume a listed job using its %job-number
```bash
fg %1
```
> Brings job `[1]` back to the foreground (or run `bg %1` to continue a `Stopped` job in the background).

### 3. Locate a detached or other-terminal process by PID if jobs is empty
```bash
ps -ef | grep '[v]im'
```
> Finds the process even if it was started in another terminal or disowned. Note that a process owned by a different shell cannot be pulled into this terminal with `fg`; switch back to its original terminal or manage it by PID (`kill -TERM <pid>`).

## Platform notes
- **Linux and macOS:** Job control (`jobs`, `fg`, `bg`, `Ctrl+Z`) behaves identically in Bash across both platforms. Non-interactive scripts disable job control by default unless `set -m` is enabled.

## Prevent it
- Run `jobs -l` before `fg` or `bg` when juggling multiple suspended editors or dev servers.
- Use `tmux` for long-running sessions you want to detach from and reattach to across different terminals or SSH connections.

## See also
- [jobs](/command/jobs)
- [fg](/command/fg)
- [bg](/command/bg)
- [bash](/command/bash)
