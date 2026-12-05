---
slug: how-test-if-specific-tcp-port-is-open
question: Ping is blocked or succeeds, but my app cannot connect—how do I test if a specific TCP port is open?
alsoAsked:
- check if TCP port is open on remote server
- nc -zv test port connectivity linux macos
- test port without telnet installed
- check if port 5432 or 443 is open in powershell
- Test-NetConnection port check powershell
- curl test TCP port connectivity
- difference between connection refused and connection timed out
category: networking
difficulty: beginner
platforms: [unix, powershell]
commands: [nc, curl]
relatedTasks: [how-test-if-website-or-server-is-reachable, how-check-and-allow-ports-in-firewall, how-download-file-or-test-api-with-curl, how-lookup-dns-records-for-domain]
status: draft
---

## Short answer
Open a quick TCP handshake probe to the exact host and port with a short timeout to distinguish between open, refused (nothing listening) and timed out (blocked by firewall).
- **Linux and macOS:** `nc -vz -w 3 <host> <port>`
- **PowerShell:** `Test-NetConnection -ComputerName <host> -Port <port>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Probe a remote TCP port with a 3-second timeout using `nc` (netcat):
   ```bash
   nc -vz -w 3 example.com 443
   ```
   > Prints `succeeded!` if the TCP handshake completes, `Connection refused` if the host is reachable but nothing is listening, or times out if a firewall drops packets.
2. Test a non-HTTP TCP port with `curl` when `nc` is not installed:
   ```bash
   curl -v --connect-timeout 3 telnet://example.com:443 </dev/null
   ```
   > Prints `* Connected to example.com (...) port 443` on a successful TCP handshake, or a clear refusal/timeout error.
3. For HTTP/HTTPS endpoints, test both TCP and TLS/HTTP response together:
   ```bash
   curl -v --connect-timeout 5 -I https://example.com
   ```
   > Shows DNS resolution, TCP connect, TLS handshake and HTTP status headers.
#### Variations
- Test multiple ports at once with `nc`: `nc -vz -w 3 example.com 80 443`
- Pure Bash TCP test on Linux when neither `nc` nor `curl` is installed: `timeout 3 bash -c '</dev/tcp/example.com/443' && echo "Open" || echo "Closed/Blocked"`
#### Gotchas
- On minimal Linux containers where `nc` is missing, use `curl -v --connect-timeout 3 telnet://host:port` or the Bash `/dev/tcp` fallback.

### Windows PowerShell
#### Steps
1. Test TCP connectivity to a specific host and port using built-in `Test-NetConnection`:
   ```powershell
   Test-NetConnection -ComputerName example.com -Port 443
   ```
   > Displays `RemoteAddress`, `RemotePort`, `InterfaceAlias`, `SourceAddress` and `TcpTestSucceeded : True` (or `False`).
2. Return only a clean `True`/`False` boolean for scripts:
   ```powershell
   Test-NetConnection -ComputerName example.com -Port 443 -InformationLevel Quiet
   ```
   > Outputs `True` if port `443` accepts TCP connections, or `False` otherwise.
#### Variations
- Use built-in `curl.exe` when you want a shorter custom timeout than `Test-NetConnection`: `curl.exe -v --connect-timeout 3 telnet://example.com:443`
#### Gotchas
- Command Prompt has no built-in TCP port-testing command (Windows `telnet.exe` is an optional feature not installed by default); use PowerShell's `Test-NetConnection` or `curl.exe` instead.

## How it works
A TCP port test initiates the standard TCP 3-way handshake (`SYN` -> `SYN-ACK`). Receiving `SYN-ACK` proves the path, firewall and listening daemon all work; receiving `RST` (`Connection refused`) proves the host is reachable but no service is listening on that port; getting no reply (`timed out`) usually means a firewall dropped the packets.

## Common mistakes
- **Any platform:** Testing a UDP port with `nc -vzu` and treating `succeeded` as proof a service is listening; UDP is connectionless, so `nc -z` cannot verify a listening UDP daemon unless you send an actual protocol packet.
- **Any platform:** Assuming `ping` failing means the TCP port is blocked, or `ping` succeeding means the TCP port is open; ICMP (`ping`) and TCP ports are filtered independently by firewalls.

## See also
- [nc](/command/nc)
- [curl](/command/curl)
- [How do I check if a website or remote computer is reachable and measure response time?](/how/how-test-if-website-or-server-is-reachable)
- [A program works locally but is blocked from outside—how do I inspect active firewall rules and allow a port safely?](/how/how-check-and-allow-ports-in-firewall)
