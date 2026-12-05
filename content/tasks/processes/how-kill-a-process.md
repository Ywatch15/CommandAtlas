---
slug: how-kill-a-process
question: "How do I kill a running or unresponsive process?"
alsoAsked:
  - "force quit a frozen program"
  - "stop a hung program terminal"
  - "terminate process by pid or name"
  - "force quit frozen app linux"
  - "end background job unix"
  - "how to kill something on linux"
  - "kill process by name"
category: processes
difficulty: beginner
platforms: [ unix ]
commands: [ kill, pkill, ps ]
relatedTasks: [ how-check-which-process-uses-a-port ]
status: draft
---

## Short answer
Find the PID with `ps` or `pgrep`, send a graceful `SIGTERM` via `kill <PID>`, and use `kill -9 <PID>` only if the process ignores termination.

```bash
kill 12345
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Locate the process ID using `ps aux | grep <name>` (or find a port's owner via `lsof -i :PORT`).
2. Send a graceful shutdown signal first with `kill <PID>` (which sends `SIGTERM`, signal 15).
3. Verify it exited with `ps -p <PID>`; if it remains stuck, send `SIGKILL` with `kill -9 <PID>`.

#### Variations
Terminate processes matching a name without looking up PIDs manually:

```bash
pkill -f "node server.js"
```

Force-kill an unresponsive process after `SIGTERM` fails:

```bash
kill -9 12345
```

## How it works
`kill` sends a kernel signal to a target PID. By default (`SIGTERM` / `-15`), the application receives the signal and can flush buffers, close sockets, and remove lock files cleanly. `-9` (`SIGKILL`) cannot be caught or ignored — the kernel immediately reclaims the process.

## Common mistakes
- **Linux and macOS:** Reaching for `kill -9` first — bypassing `SIGTERM` prevents databases and build tools from cleaning up temp/lock files and flushing writes.
- **Linux and macOS:** Running `pkill -f` with an overly broad pattern that accidentally matches your own shell or unrelated scripts.
- **Linux and macOS:** Passing `kill` without `sudo` for system-owned daemons, failing with `Operation not permitted`.

## See also
- See `how-check-which-process-uses-a-port` when stopping a process blocking a network port.
