---
slug: how-see-all-active-network-connections-and-states
question: How do I list all established, listening, and TIME_WAIT network sockets on my computer?
alsoAsked:
- list all open tcp udp connections and states
- ss -tulpan show listening and established sockets
- view time_wait and established sockets powershell
- netstat -ano active connections cmd
- check all active network sockets
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ss]
relatedTasks: [how-check-and-allow-ports-in-firewall, how-capture-live-network-packets-on-port, how-find-default-gateway-and-routing-table]
status: draft
---

## Short answer
List all active and listening sockets with numeric ports and protocol states.
- **Linux and macOS:** `ss -tunap` (Linux) or `netstat -an` (macOS)
- **PowerShell:** `Get-NetTCPConnection | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, State, OwningProcess`
- **Command Prompt:** `netstat -ano`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Show all TCP and UDP sockets (both listening and connected) with numeric addresses/ports and process info on Linux:
   ```bash
   ss -tunap
   ```
   > Prints socket `Netid`, `State` (`LISTEN`, `ESTAB`, `TIME-WAIT`, `UNCONN`), recv/send queues, local/peer addresses, and owning process details.
2. Filter to a specific TCP state such as `established` or `time-wait`:
   ```bash
   ss -tn state time-wait
   ```
   > Lists only TCP sockets currently in `TIME-WAIT`.
#### Variations
- Show summary socket counts by protocol and state: `ss -s`
- On macOS (where `ss` is not built in), use `netstat -an -p tcp` to view TCP socket states (`LISTEN`, `ESTABLISHED`, `TIME_WAIT`).
#### Gotchas
- Running `ss -p` without `sudo` omits process names/PIDs for sockets owned by other users or root.

### Windows PowerShell
#### Steps
1. List all TCP connections with local/remote endpoints, state, and `OwningProcess` PID:
   ```powershell
   Get-NetTCPConnection | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, State, OwningProcess
   ```
   > Displays a table of TCP sockets across `Listen`, `Established`, `TimeWait`, and other states.
2. Filter to a specific state such as `TimeWait` or `Established`:
   ```powershell
   Get-NetTCPConnection -State TimeWait | Measure-Object
   ```
   > Counts how many TCP sockets are currently in `TimeWait`.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetTCPConnection` is a Windows `NetTCPIP` cmdlet.
- Inspect bound UDP endpoints with `Get-NetUDPEndpoint | Select-Object LocalAddress, LocalPort, OwningProcess`.
#### Gotchas
- On busy machines, `Get-NetTCPConnection` without filters can return hundreds of rows; filter with `-State` or `-LocalPort`.

### Windows Command Prompt (cmd)
#### Steps
1. Display all active TCP/UDP connections and listening ports with numeric addresses and owning PIDs:
   ```bat
   netstat -ano
   ```
   > Prints `Proto`, `Local Address`, `Foreign Address`, `State` (`LISTENING`, `ESTABLISHED`, `TIME_WAIT`), and `PID`.
2. Filter to a specific state using `findstr`:
   ```bat
   netstat -ano | findstr TIME_WAIT
   ```
   > Displays only socket lines in `TIME_WAIT`.
#### Variations
- Show protocol statistics (segments, errors, retransmissions) with `netstat -s`.
- Run `cmd` as administrator when using `netstat -abno` to resolve executable names directly.
#### Gotchas
- Omitting `-n` causes `netstat` to perform reverse DNS lookups on every remote IP, making output very slow.

## How it works
Socket inspection tools query kernel TCP/IP protocol control blocks (`netlink` `inet_diag` on Linux via `ss`, sysctl/PCB tables on BSD/macOS, and IP Helper APIs on Windows) to report socket endpoints, connection state machines, and owning PIDs.

## Common mistakes
- **Linux and macOS:** Running `ss -t` without `-a` when you also want to see `LISTEN` sockets (`-t` alone omits listening sockets).
- **Command Prompt:** Running `netstat -a` without `-n` and waiting on reverse DNS timeouts for remote addresses.

## See also
- [ss](/command/ss)
- [A program works locally but is blocked from outside—how do I inspect active firewall rules and allow a port safely?](/how/how-check-and-allow-ports-in-firewall)
- [How do I capture and inspect live network packets on a specific interface and port to debug traffic?](/how/how-capture-live-network-packets-on-port)
