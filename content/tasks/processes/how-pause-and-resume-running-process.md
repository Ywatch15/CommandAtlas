---
slug: how-pause-and-resume-running-process
question: How do I temporarily freeze a runaway or noisy program and resume it later without killing it?
alsoAsked:
- pause and resume running process in linux
- freeze process with SIGSTOP and SIGCONT
- suspend process temporarily kill -STOP
- resume paused process kill -CONT
- stop and continue process without killing
category: processes
difficulty: intermediate
platforms: [unix]
commands: [kill, ps]
relatedTasks: [how-reload-program-config-without-restarting, how-lower-priority-of-already-running-program, how-keep-program-running-after-closing-terminal]
status: draft
---

## Short answer
Send `SIGSTOP` (`kill -STOP <PID>`) to pause the process and `SIGCONT` (`kill -CONT <PID>`) to resume it later.
- **Linux and macOS:** `kill -STOP <PID>` to pause, then `kill -CONT <PID>` to resume

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check the process state and PID with `ps`:
   ```bash
   ps -o pid,state,comm -p <PID>
   ```
   > Prints `PID`, state code (such as `S` or `R`), and command name.
2. Freeze the process by sending `SIGSTOP`:
   ```bash
   kill -STOP <PID>
   ```
   > Suspends execution of `<PID>` immediately and exits with status `0`; `ps` will show state `T` (stopped).
3. Resume the frozen process later by sending `SIGCONT`:
   ```bash
   kill -CONT <PID>
   ```
   > Allows the kernel to schedule `<PID>` again so it continues from where it stopped.
#### Variations
- Check `ps -o pid,state,comm -p <PID>` after `kill -STOP` and `kill -CONT` to confirm state transitions.
- If a program is a multi-process pipeline or group, inspect related child PIDs with `ps` before stopping or resuming.
#### Gotchas
- Windows does not have a direct `kill -STOP` / `kill -CONT` equivalent in standard shells; freezing/resuming threads or processes on Windows typically relies on tools such as Sysinternals Process Explorer or debugging APIs.

## How it works
`SIGSTOP` is an uncatchable, unignorable signal that puts a process into a stopped state (`T`) so the scheduler stops running its threads until it receives `SIGCONT`, which returns it to runnable state.

## Common mistakes
- **Linux and macOS:** Leaving a critical background job or database/network client frozen with `SIGSTOP` indefinitely, which can cause timeouts or stalled connections.
- **Linux and macOS:** Confusing `SIGSTOP` (freeze/resume via `SIGCONT`) with `SIGTSTP` (terminal suspend key `Ctrl+Z`, which a program can catch or ignore).

## See also
- [kill](/command/kill)
- [ps](/command/ps)
- [How do I signal a running background service to reload its configuration without dropping active connections?](/how/how-reload-program-config-without-restarting)
- [How do I already started a heavy job and it is slowing everything down—how do I lower its CPU priority without restarting it?](/how/how-lower-priority-of-already-running-program)
