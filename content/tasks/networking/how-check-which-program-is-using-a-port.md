---
slug: how-check-which-program-is-using-a-port
question: My app says "address already in use"—how do I find which program is listening on a specific port?
alsoAsked:
- find what is using port 8080 or 3000
- EADDRINUSE address already in use fix
- ss -tulpn find listening port and PID linux
- lsof check which process is listening on port macos
- find process using port in powershell Get-NetTCPConnection
- netstat -ano find port in command prompt cmd
- list all open listening ports and programs
category: networking
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [ss, lsof]
relatedTasks: [how-see-all-active-network-connections-and-states, how-check-and-allow-ports-in-firewall, how-test-if-specific-tcp-port-is-open]
status: draft
---

## Short answer
Query active listening sockets for the port number to get the owning PID, then inspect that PID before stopping it.
- **Linux:** `sudo ss -tulpn 'sport = :8080'` (**macOS:** `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN`)
- **PowerShell:** `Get-NetTCPConnection -LocalPort 8080 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess`
- **Command Prompt:** `netstat -ano | findstr :8080`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Find the process listening on port `8080` on Linux (`sudo` reveals processes owned by `root` or service users):
   ```bash
   sudo ss -tulpn 'sport = :8080'
   ```
   > Prints the bound address (`127.0.0.1:8080` or `*:8080`) and process details such as `users:(("node",pid=18422,fd=21))`.
2. Or use `lsof` (works identically on both macOS and Linux):
   ```bash
   sudo lsof -nP -iTCP:8080 -sTCP:LISTEN
   ```
   > Prints `COMMAND`, `PID`, `USER` and listening address without slow DNS or port-name lookups (`-nP`).
3. Inspect the exact command line of that PID before deciding whether to stop it:
   ```bash
   ps -fp 18422
   ```
   > Shows the full command and arguments for PID `18422`.
#### Variations
- List *all* listening TCP and UDP ports on Linux: `sudo ss -tulpn`
- Check a UDP port instead of TCP with `lsof`: `sudo lsof -nP -iUDP:5353`
#### Gotchas
- Running `ss -tulpn` or `lsof -i :8080` without `sudo` hides socket ownership for processes owned by `root` or other users, often showing blank output.

### Windows PowerShell
#### Steps
1. Find the listening socket on port `8080` and print its owning process name and PID together:
   ```powershell
   Get-NetTCPConnection -LocalPort 8080 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess, @{Name='Process';Expression={(Get-Process -Id $_.OwningProcess).ProcessName}}
   ```
   > Displays the bound IP, port `8080`, numeric `OwningProcess` PID and program name.
2. Check UDP port listeners if your app uses UDP instead of TCP:
   ```powershell
   Get-NetUDPEndpoint -LocalPort 5353 | Select-Object LocalAddress, LocalPort, OwningProcess
   ```
   > Lists any process bound to UDP port `5353`.
#### Gotchas
- `Get-NetTCPConnection` throws a non-terminating error (`No MSFT_NetTCPConnection objects found`) if nothing is listening on that port—that means the port is free.

### Windows Command Prompt (cmd)
#### Steps
1. Find all sockets mentioning port `8080` along with their owning PID in the rightmost column:
   ```bat
   netstat -ano | findstr :8080
   ```
   > Prints protocol (`TCP`/`UDP`), local address, foreign address, `LISTENING` state and the numeric `PID` at the end of the line.
2. Look up the program name for that PID (replace `18422` with the PID from step 1):
   ```bat
   tasklist /fi "pid eq 18422"
   ```
   > Displays the executable name (for example, `node.exe`) owning PID `18422`.
#### Gotchas
- `findstr :8080` also matches ports like `:80801` or remote ports; look specifically for `LISTENING` and `:8080 ` in the Local Address column.

## How it works
The OS kernel's TCP/IP stack binds each listening socket to an IP address, protocol, port number and owning process ID. `ss`, `lsof`, `Get-NetTCPConnection` and `netstat -ano` read that kernel socket table directly so you can trace `EADDRINUSE` back to the exact running program.

## Common mistakes
- **Linux and macOS:** Running `kill -9 $(lsof -t -i:8080)` blindly—**warning:** without `-sTCP:LISTEN`, `lsof -i:8080` also matches browsers or clients *connected to* port 8080 and force-kills them too! Always include `-sTCP:LISTEN` and inspect the PID before stopping it gracefully.
- **Any platform:** Stopping a PID managed by a background service (`systemd`, Windows Services, Docker) and watching it immediately grab the port again; stop the service or container itself cleanly instead.

## See also
- [ss](/command/ss)
- [lsof](/command/lsof)
- [How do I list all established, listening, and TIME_WAIT network sockets on my computer?](/how/how-see-all-active-network-connections-and-states)
- [A program works locally but is blocked from outside—how do I inspect active firewall rules and allow a port safely?](/how/how-check-and-allow-ports-in-firewall)
