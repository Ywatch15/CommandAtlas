---
slug: how-find-what-is-using-a-network-port
question: My app says a port is already in use—how do I find which process is holding that port?
alsoAsked:
- port already in use find process
- check what is running on port 8080
- find pid using a network port
- netstat findstr port cmd
- check port usage powershell
category: processes
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [fuser, ps]
relatedTasks: [how-check-which-program-uses-a-file-or-folder, how-filter-processes-by-user]
status: draft
---

## Short answer
Find the owning process ID for the port, then inspect that PID to see which program is using it.
- **Linux and macOS:** `fuser -v 8080/tcp` (Linux)
- **PowerShell:** `Get-NetTCPConnection -LocalPort 8080 | Select-Object LocalAddress, LocalPort, State, OwningProcess`
- **Command Prompt:** `netstat -ano | findstr :8080`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check which process is using TCP port `8080` with `fuser`:
   ```bash
   fuser -v 8080/tcp
   ```
   > Prints the PID(s) and process info bound to port `8080/tcp`.
2. Inspect the full command for the matching PID with `ps`:
   ```bash
   ps -fp <PID>
   ```
   > Shows the executable and arguments of the process holding the port.
#### Variations
- Check a UDP port instead of TCP: `fuser -v 5353/udp`
- On macOS, `lsof -iTCP:8080 -sTCP:LISTEN` is commonly used when `fuser` is not installed.
#### Gotchas
- You may need elevated privileges (`sudo`) to see PIDs or details for processes owned by other users or root.

### Windows PowerShell
#### Steps
1. Find the `OwningProcess` PID listening or bound on the port:
   ```powershell
   Get-NetTCPConnection -LocalPort 8080 | Select-Object LocalAddress, LocalPort, State, OwningProcess
   ```
   > Displays matching TCP connections and the numeric `OwningProcess` ID for each entry.
2. Look up the process name for that `OwningProcess` PID:
   ```powershell
   Get-Process -Id <OwningProcess>
   ```
   > Prints the process name, ID, CPU, and memory usage for the owning process.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetTCPConnection` is part of Windows networking cmdlets.
- Filter only listening sockets: `Get-NetTCPConnection -LocalPort 8080 -State Listen`
#### Gotchas
- A port can appear occupied if a previous connection is in `TIME_WAIT` even after the server process exits.

### Windows Command Prompt (cmd)
#### Steps
1. Search active connections for the port number and read the PID in the last column:
   ```bat
   netstat -ano | findstr :8080
   ```
   > Prints matching connection lines showing local/foreign addresses, state, and the owning PID.
2. Resolve the PID to a process name with `tasklist`:
   ```bat
   tasklist /FI "PID eq <PID>"
   ```
   > Displays the image name, PID, session, and memory usage for `<PID>`.
#### Variations
- Run `cmd` as administrator if you need fuller socket/process visibility across system-owned services.
- List all listening connections first and filter manually: `netstat -ano | findstr LISTENING`
#### Gotchas
- `findstr :8080` can also match port `8080` if it appears in a foreign address or another field; inspect the `Local Address` column carefully.

## How it works
Network sockets are associated with processes by the operating system kernel. Querying socket tables (`netstat` / `Get-NetTCPConnection`) or socket-to-process mappings (`fuser`) surfaces the owning PID so you can map it back to an executable.

## Common mistakes
- **Linux and macOS:** Assuming `fuser` works identically across every Unix-like system without checking `ps` or `lsof`.
- **Command Prompt:** Killing a PID found in `netstat` (`taskkill /F /PID <PID>`) without checking if it is a shared or system service first.

## See also
- [fuser](/command/fuser)
- [ps](/command/ps)
- [My computer says a file or drive is in use—how do I find which program has it open?](/how/how-check-which-program-uses-a-file-or-folder)
- [How do I list only the programs running under my own user account (or another specific user)?](/how/how-filter-processes-by-user)
