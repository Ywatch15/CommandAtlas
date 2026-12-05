---
slug: how-check-open-ports
question: "How do I list all open and listening ports on Linux?"
alsoAsked:
  - "see all open ports"
  - "list listening tcp and udp ports"
  - "show active network services on server"
  - "check what ports are open locally"
  - "view listening sockets terminal"
  - "which ports is my machine listening on"
category: networking
difficulty: beginner
platforms: [ unix ]
commands: [ ss, netstat, lsof ]
relatedTasks: [ how-check-which-process-uses-a-port ]
status: draft
---

## Short answer
Run `ss -tuln` to display every listening TCP and UDP socket with numeric port numbers.

```bash
ss -tuln
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Run `ss -tuln` (`t` = TCP, `u` = UDP, `l` = listening only, `n` = numeric ports).
2. Add `-p` with `sudo` (`sudo ss -tulpn`) to show which process PID and command bound each socket.
3. Inspect the `Local Address:Port` column (`127.0.0.1` means local-only; `0.0.0.0` or `[::]` means exposed on all interfaces).

#### Variations
Filter only established outbound/inbound TCP connections (excluding listening sockets):

```bash
ss -tun state established
```

macOS / BSD equivalent using `lsof`:

```bash
lsof -nP -iTCP -sTCP:LISTEN
```

## How it works
`ss` queries the Linux kernel's `inet_diag` netlink interface directly in kernel space rather than scanning `/proc/net/tcp` text files, returning socket bind addresses, states (`LISTEN`), and owning PIDs quickly.

## Common mistakes
- **Linux and macOS:** Confusing local socket binding (`0.0.0.0:5432`) with external firewall reachability — a port may be listening locally while blocked by `ufw` or cloud security groups.
- **Linux and macOS:** Using `ss -a` instead of `-l`, which floods the screen with thousands of `TIME-WAIT` and client sockets.
- **Linux and macOS:** Missing `[::]:80` IPv6 sockets when checking only IPv4 output.

## See also
- Narrow down a single colliding port with `how-check-which-process-uses-a-port`.
