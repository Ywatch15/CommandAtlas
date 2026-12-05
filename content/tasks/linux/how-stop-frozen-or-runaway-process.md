---
slug: how-stop-frozen-or-runaway-process
question: How do I stop a thing running forever or kill a frozen program safely before resorting to force-kill?
alsoAsked:
  - stop a running process in linux terminal
  - kill frozen program by PID or name
  - kill vs kill -9 explained
  - terminate runaway script linux
  - pkill command stop process by name safely
  - stop a thing running forever in background
  - process won't die after ctrl+c linux
category: processes
difficulty: beginner
platforms: [ unix ]
commands: [ kill, pkill, ps ]
relatedTasks: [ how-check-running-processes, how-find-what-is-using-a-port, how-find-what-is-eating-cpu-or-ram, how-pause-and-background-running-command ]
status: draft
---

## Short answer
First find the exact PID with `ps`, send a graceful `SIGTERM` using `kill <PID>`, and use `kill -9 <PID>` only if the process refuses to exit.

```bash
kill 12345
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find and verify the exact PID and full command line of the stuck process:
   ```bash
   ps aux | grep -i "[n]ode"
   ```
   > Displays the PID in column 2 along with the full command so you confirm you are stopping the right process.

2. Request a graceful shutdown by sending `SIGTERM` (signal 15, the default):
   ```bash
   kill 12345
   ```
   > Signals PID `12345` to flush files, close sockets, and exit cleanly; prints no output on success.

3. Wait a few seconds and check whether the process has exited:
   ```bash
   ps -p 12345
   ```
   > Prints only the header row (empty result) if the process terminated cleanly; if it is still listed and hung, escalate in step 4.

4. Escalate to `SIGKILL` (signal 9) only if the process ignores `SIGTERM`:
   ```bash
   kill -9 12345
   ```
   > Instructs the kernel to terminate PID `12345` immediately without running its shutdown handlers.

#### Variations
- Stop a runaway foreground command running in your current terminal window: press `Ctrl+C` (sends `SIGINT`)
- Preview matching processes before stopping by name with `pkill` (dry run using `pgrep`): `pgrep -af "worker.py"` on Linux (`pgrep -fl "worker.py"` on macOS), then `pkill -f "worker.py"`
- Stop processes matching an exact executable name only (safer than `-f`): `pkill -x firefox`
- Signal a process owned by another user or `root`: `sudo kill 12345`

## How it works
`kill` sends a POSIX signal to a process ID. Plain `kill <PID>` sends `SIGTERM` (15), which polite programs catch to save state, release lock files, and shut down child workers. `kill -9` sends `SIGKILL` (9), which cannot be caught or ignored by the process, terminating it instantly at the kernel level.

## Common mistakes
- **Linux and macOS:** Jumping straight to `kill -9` on databases, package managers, or editors—**warning:** `SIGKILL` prevents processes from flushing buffers, closing transactions, or removing lock files, which can corrupt data. Always try plain `kill <PID>` (`SIGTERM`) first and wait a few seconds.
- **Linux and macOS:** Running `pkill -f <broad-pattern>` without previewing matches first—**warning:** `-f` matches against the entire command line, so a short pattern like `pkill -f app` can kill unrelated shells, editors, or SSH sessions. Always preview exact targets first with `ps aux | grep` or `pgrep -af <pattern>` (`pgrep -fl` on macOS).
- **Linux and macOS:** Trying to `kill -9` a zombie (`Z`) or uninterruptible I/O (`D`) process and wondering why it stays listed in `ps`; zombies are already dead (their parent must reap them), and `D`-state processes only exit once the stuck kernel I/O call finishes or times out.

## See also
- [kill](/command/kill)
- [pkill](/command/pkill)
- [ps](/command/ps)
- [How do I see what programs are currently running on my machine and find a specific one?](/how/how-check-running-processes)
- [My server says "address already in use"—how do I find what is using port 8080 and stop it?](/how/how-find-what-is-using-a-port)
