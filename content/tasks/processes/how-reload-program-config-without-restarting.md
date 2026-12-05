---
slug: how-reload-program-config-without-restarting
question: How do I signal a running background service to reload its configuration without dropping active connections?
alsoAsked:
- reload config without restarting service linux
- send SIGHUP to process kill pkill
- graceful config reload kill -HUP
- find pid with pidof and reload config
- reload daemon configuration live
category: processes
difficulty: intermediate
platforms: [unix]
commands: [kill, pkill, pidof]
relatedTasks: [how-keep-program-running-after-closing-terminal, how-pause-and-resume-running-process]
status: draft
---

## Short answer
Send `SIGHUP` (`-HUP` or `-1`) to the service process using `kill` or `pkill` after checking its PID with `pidof` or `pgrep`.
- **Linux and macOS:** `kill -HUP <PID>` (or `pkill -HUP <process-name>`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Find the PID(s) of the running service with `pidof`:
   ```bash
   pidof <process-name>
   ```
   > Prints the numeric PID(s) of matching running processes, or exits non-zero if none are running.
2. Send `SIGHUP` (`-HUP`) to reload configuration:
   ```bash
   kill -HUP <PID>
   ```
   > Delivers signal `1` (`SIGHUP`) to `<PID>` and exits with status `0` if the signal was sent.
3. Or signal matching processes by name with `pkill -HUP`:
   ```bash
   pkill -HUP <process-name>
   ```
   > Sends `SIGHUP` to processes matching `<process-name>`; check service logs afterward to confirm reload succeeded.
#### Variations
- Check service logs (`journalctl` or application log files) after sending `-HUP` to confirm the new configuration loaded cleanly.
- Use `kill -l` to list available signal names and numbers on your system.
#### Gotchas
- Windows has no POSIX `SIGHUP` signal mechanism for arbitrary processes; service reloads on Windows typically use service control commands (`Restart-Service` / `sc`) or application-specific reload flags/signals.

## How it works
`kill` and `pkill` deliver POSIX signals to target processes. Many daemons and servers register a signal handler for `SIGHUP` to re-read configuration files while keeping listening sockets and active worker connections open, whereas programs without a `SIGHUP` handler may exit by default.

## Common mistakes
- **Linux and macOS:** Sending `SIGHUP` to an application that does not handle `SIGHUP` as a reload signal can terminate the process instead of reloading its config.
- **Linux and macOS:** Running `pkill` with a broad pattern without checking `pidof` or `pgrep` first can signal unintended processes.

## See also
- [kill](/command/kill)
- [pkill](/command/pkill)
- [pidof](/command/pidof)
- [How do I temporarily freeze a runaway or noisy program and resume it later without killing it?](/how/how-pause-and-resume-running-process)
