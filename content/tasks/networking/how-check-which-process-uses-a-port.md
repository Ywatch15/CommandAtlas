---
slug: how-check-which-process-uses-a-port
question: "How do I check which process is using a port?"
alsoAsked:
  - "find pid blocking port 3000"
  - "what is running on port 8080"
  - "find process listening on port 3000"
  - "address already in use find pid"
  - "which program owns port 5432"
  - "see pid holding a tcp port"
  - "what app is blocking port 80"
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ lsof, ss, netstat ]
relatedTasks: [ how-check-open-ports, how-kill-a-process ]
status: draft
---

## Short answer
Run `lsof -i :PORT` (or `ss -tulpn` on Linux) to print the process name and PID holding the port.

```bash
lsof -nP -i :8080
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Query the specific port with `lsof -nP -i :8080` (`-nP` skips slow DNS and service-name lookups).
2. On Linux systems without `lsof`, run `sudo ss -tulpn | grep :8080` to read socket ownership directly from the kernel.
3. Take the PID column from the output if you need to inspect (`ps -p <PID>`) or terminate (`kill <PID>`) the process.

#### Variations
Check a Linux port with `ss` using root permissions so process names appear:

```bash
sudo ss -tulpn 'sport = :3000'
```

Fallback on legacy servers where `ss` is absent:

```bash
sudo netstat -tulpn | grep :3000
```

## How it works
`lsof` inspects open kernel file descriptors (including network sockets) and maps socket inodes back to their owning process PID and executable. `ss` reads socket tables directly from netlink (`tcp_diag`), making it fast on busy Linux hosts.

## Common mistakes
- **Linux and macOS:** Running `ss -tulpn` or `lsof -i` without `sudo` when another user or root owns the daemon — the PID/process column appears blank.
- **Linux and macOS:** Omitting `-nP` in `lsof`, making the command stall for seconds waiting on reverse DNS lookups.
- **Linux and macOS:** Killing a process by name before verifying the listening PID inside a container or supervisor.

## See also
- Once you locate the PID, see `how-kill-a-process` to stop it gracefully before forcing termination.
