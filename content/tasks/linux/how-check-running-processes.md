---
slug: how-check-running-processes
question: How do I see what programs are currently running on my machine and find a specific one?
alsoAsked:
  - list all running processes in linux
  - find PID of a running program linux
  - ps aux grep process name
  - check if node or nginx is running linux
  - hide grep itself from ps aux output
  - see full command line of running process
  - show process tree parent and child processes linux
category: processes
difficulty: beginner
platforms: [ unix ]
commands: [ ps, grep ]
relatedTasks: [ how-stop-frozen-or-runaway-process, how-find-what-is-eating-cpu-or-ram, how-find-what-is-using-a-port, how-pause-and-background-running-command ]
status: draft
---

## Short answer
Run `ps aux | grep -i "[n]ode"` (wrapping the first letter in brackets) to list matching running processes along with their PIDs, CPU/memory usage, and full command lines without matching the `grep` command itself.

```bash
ps aux | grep -i "[n]ode"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all processes running for every user on the system:
   ```bash
   ps aux | head -n 20
   ```
   > Prints the header (`USER`, `PID`, `%CPU`, `%MEM`, `STAT`, `START`, `TIME`, `COMMAND`) followed by the first 20 running processes.

2. Search for a specific application without matching the `grep` process itself:
   ```bash
   ps aux | grep -i "[p]ython"
   ```
   > Prints only processes containing `python` (case-insensitive) along with their PID in column 2; `[p]ython` matches `python` in process arguments while failing to match the literal string `[p]ython`.

3. View the exact parent-child hierarchy of running processes on Linux:
   ```bash
   ps auxf | less
   ```
   > Displays an ASCII process forest showing which parent service spawned each worker process (`-f`/`f` forest view is GNU/Linux `ps` only; on macOS, inspect `PPID` with `ps -eo pid,ppid,user,comm`).

#### Variations
- List processes using standard POSIX syntax with parent PIDs (`PPID`) on both Linux and macOS: `ps -ef`
- Show only processes owned by your user: `ps -u "$USER" -o pid,ppid,%cpu,%mem,args`
- Look up PIDs and full command lines directly with `pgrep` (avoids `grep` matching itself): `pgrep -af python` on Linux (`pgrep -fl python` on macOS)
- Show custom columns without truncation on GNU/Linux: `ps -eo pid,user,%cpu,%mem,args --width 200`

## How it works
`ps` reads a point-in-time snapshot of active processes from the kernel (`/proc` on Linux, `sysctl` on macOS). In BSD-style `ps aux`, `a` includes processes from all users with a terminal, `u` formats user-oriented columns (`%CPU`, `%MEM`), and `x` includes background daemons with no attached terminal.

## Common mistakes
- **Linux and macOS:** Running `ps aux | grep nginx` and accidentally grabbing the PID of the `grep nginx` process itself; wrap the first character in brackets (`grep "[n]ginx"`) or use `pgrep`.
- **Linux and macOS:** Expecting `ps aux` to update continuously; `ps` prints a single static snapshot—use `top` or `watch -n 2 "ps aux | grep '[n]ginx'"` for live monitoring.
- **Linux and macOS:** Passing GNU-only flags like `ps --sort=-%mem` or `ps auxf` on macOS, where BSD `ps` rejects them; on macOS use `ps aux -m` (sort by memory) or `ps aux -r` (sort by CPU).

## See also
- [ps](/command/ps)
- [grep](/command/grep)
- [How do I stop a thing running forever or kill a frozen program safely before resorting to force-kill?](/how/how-stop-frozen-or-runaway-process)
- [My server is sluggish—how do I find which process is eating all my CPU or RAM right now?](/how/how-find-what-is-eating-cpu-or-ram)
- [My server says "address already in use"—how do I find what is using port 8080 and stop it?](/how/how-find-what-is-using-a-port)
