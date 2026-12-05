---
slug: how-trace-why-program-fails-silently
question: A binary exits immediately with no useful error—how do I trace which files or syscalls are failing?
alsoAsked:
  - trace system calls of a crashing program linux strace
  - binary exits silently find missing config file or permission error
  - strace filter only file opens and failed syscalls
  - attach strace to an already running hung process
  - strace show summary of slowest syscalls
  - debug program failing with no logs linux
  - strace -e trace=file explained
category: linux
difficulty: advanced
platforms: [ unix ]
commands: [ strace ]
relatedTasks: [ how-fix-too-many-open-files-error, how-diagnose-oom-killer-and-kernel-errors, how-read-systemd-service-logs, how-check-which-process-keeps-file-open ]
status: draft
---

## Short answer
Run `strace -f -e trace=file <command>` to trace every file path the program (and its child processes) tries to open or stat, immediately exposing missing configs (`ENOENT`) or permission failures (`EACCES`).

```bash
strace -f -e trace=file ./my-app
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Trace all file-related syscalls (`openat`, `stat`, `access`, `unlink`) across the program and any child processes it spawns:
   ```bash
   strace -f -e trace=file ./my-app
   ```
   > Prints each file lookup and return value—look near the bottom for `= -1 ENOENT (No such file or directory)` or `= -1 EACCES (Permission denied)` right before `exited with ...`.

2. Filter down to *only* failed syscalls if the full trace is too noisy (Linux `strace` 5.2+):
   ```bash
   strace -f -e status=failed -e trace=file,network ./my-app
   ```
   > Displays exclusively failing file and network calls so the root cause stands out immediately.

3. Save a verbose trace with timestamps and full string payloads (up to 200 bytes) to a log file for inspection:
   ```bash
   strace -f -tt -s 200 -o trace.log ./my-app
   ```
   > Writes microsecond-timestamped syscalls into `trace.log` without mixing them into the program's own stdout/stderr.

#### Variations
- Attach to an already-running hung process to see what syscall it is blocked on (press `Ctrl+C` to detach safely without killing the process): `sudo strace -f -p 18422`
- Trace only network connections (`socket`, `connect`, `sendto`, `recvfrom`) to debug silent connection failures: `strace -f -e trace=network -s 128 ./my-app`
- Print a statistical summary table of syscall counts, error counts, and total time spent: `strace -f -c ./my-app`
- On macOS (where `strace` does not exist), inspect syscalls with `sudo dtruss ./my-app` (requires disabling SIP for protected binaries) or `fs_usage` for file access.

## How it works
Every interaction a Linux program has with the outside world—reading config files, opening sockets, allocating memory, spawning processes—must cross the Linux kernel boundary through a system call. `strace` attaches via `ptrace(2)` to intercept every syscall entry and exit, printing its arguments and exact kernel error code (`ENOENT`, `EACCES`, `ECONNREFUSED`, `EMFILE`) even when the binary has no debug symbols or logging.

## Common mistakes
- **Linux and macOS:** Running `strace` on a high-traffic production database or web server without caution—**warning:** `ptrace` pauses the process twice on every single syscall, which can slow a busy process down by 10x–50x or trigger health-check timeouts. Keep production traces brief, filter with `-e`, and detach promptly with `Ctrl+C`.
- **Linux and macOS:** Sharing raw `strace -s 200` output publicly without sanitizing it—**warning:** `read()` and `write()` traces capture plaintext passwords, API keys, and `.env` secrets read by the program. Prefer `-e trace=file` when only paths are needed, and redact secrets before sharing logs.
- **Linux and macOS:** Forgetting `-f` (`--follow-forks`) on wrapper scripts, Python/Node launchers, or multi-process daemons; without `-f`, `strace` only traces the outer launcher and misses the crashing child worker completely.

## See also
- [strace](/command/strace)
- [My process vanished suddenly—how do I check kernel logs to see if the OOM killer or a hardware error killed it?](/how/how-diagnose-oom-killer-and-kernel-errors)
- [My app crashed with "Too many open files"—how do I inspect current file descriptor limits and open handles?](/how/how-fix-too-many-open-files-error)
- [A service crashed or refused to start—how do I inspect its recent logs and follow new errors?](/how/how-read-systemd-service-logs)
