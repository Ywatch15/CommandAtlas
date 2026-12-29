---
slug: err-net-connection-refused
title: "curl: (7) Failed to connect to <x> port <x>: Connection refused"
tool: curl
category: networking
platforms: [any]
difficulty: beginner
signatures:
- "curl: (7) Failed to connect to <x> port <x>: Connection refused"
- "connect: Connection refused"
- "dial tcp <x>:<x>: connect: connection refused"
alsoSeenAs:
- curl failed to connect to localhost port connection refused
- curl 7 connection refused
- http api returns connection refused
- service is running but connection refused from remote machine
commands: [curl, ss, netstat, nc, ufw, firewall-cmd]
relatedTasks: [how-check-and-allow-ports-in-firewall, how-check-and-open-firewall-ports, how-check-open-ports]
relatedErrors: [err-address-already-in-use, err-net-connection-timed-out, err-net-empty-reply-from-server]
status: draft
---

## What it means
Your client reached the target IP address, and the target host actively replied with a TCP `RST` (reset) packet because nothing is listening on that IP and port—or a firewall rule is configured to reject connections immediately.

## Likely causes
1. The target server process or container is stopped, crashed, or failed to start.
2. You connected to the wrong port number (for example, `8080` instead of `3000`).
3. The service is bound strictly to `127.0.0.1` (loopback) instead of `0.0.0.0`, so local requests work while remote requests are refused.
4. A host firewall (`ufw`, `firewalld`, or `iptables`) is actively rejecting traffic to that port.

## How to fix it

### 1. Check whether anything is listening on the target port
```bash
sudo ss -tulpn 'sport = :8080'
```
> Shows the listening IP, port, and process name on Linux. If output is empty, the service is not running on port `8080` (if it shows `127.0.0.1:8080`, it only accepts local connections).

### 2. Test raw TCP reachability with netcat
```bash
nc -zv example.com 8080
```
> Prints `succeeded!` if the TCP port accepts connections, or `Connection refused` if closed/rejected.

### 3. Check host firewall rules on the target server
```bash
sudo ufw status verbose
```
> On Debian/Ubuntu (`ufw`), confirms whether port `8080` is allowed. On RHEL/Fedora/Rocky, check with `sudo firewall-cmd --list-ports --list-services`.

### 4. Confirm the service listens on the expected interface
```bash
curl -v http://127.0.0.1:8080/health
```
> If `127.0.0.1` succeeds while the server's public/LAN IP fails, update the app's bind address to `0.0.0.0` (or place a reverse proxy such as Nginx in front of it).

## Platform notes
- **macOS:** Use `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN` instead of `ss`.
- **PowerShell and cmd:** Check listening ports with `Get-NetTCPConnection -State Listen -LocalPort 8080` in PowerShell (or `netstat -ano | findstr :8080` in `cmd`), and test reachability with `Test-NetConnection -ComputerName example.com -Port 8080`.

## Prevent it
- Add systemd restart policies or container health checks so crashed services recover automatically.
- Explicitly verify both bind address (`127.0.0.1` vs `0.0.0.0`) and firewall rules when exposing a new port.

## See also
- [curl](/command/curl)
- [ss](/command/ss)
- [nc](/command/nc)
- [ufw](/command/ufw)
- [firewall-cmd](/command/firewall-cmd)
