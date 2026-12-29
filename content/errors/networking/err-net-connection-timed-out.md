---
slug: err-net-connection-timed-out
title: "curl: (28) Connection timed out after <x> milliseconds"
tool: curl
category: networking
platforms: [any]
difficulty: beginner
signatures:
- "curl: (28) Connection timed out after <x> milliseconds"
- "curl: (28) Operation timed out after <x> milliseconds with 0 bytes received"
- "connect: Connection timed out"
alsoSeenAs:
- curl 28 connection timed out
- http request hangs then times out
- firewall dropping packets connection timed out
- aws security group blocking port connection timed out
commands: [curl, ping, traceroute, mtr, nc, ufw, firewall-cmd]
relatedTasks: [how-test-network-and-port-connectivity, how-test-if-specific-tcp-port-is-open, how-check-and-allow-ports-in-firewall]
relatedErrors: [err-net-connection-refused, err-net-no-route-to-host, err-net-network-is-unreachable]
status: draft
---

## What it means
Your client sent packets to the target host and port, but received **no reply at all** (neither a TCP handshake nor a `RST` refusal) before the timeout expired. Unlike `Connection refused`, silence usually means a firewall, security group, or routing hop is silently dropping the packets.

## Likely causes
1. A cloud security group, network ACL, or host firewall (`ufw`/`firewalld`) is silently dropping inbound traffic on that port.
2. You are targeting a private IP address without being connected to the required VPN or peering tunnel.
3. An intermediate router or NAT gateway is dropping packets or experiencing packet loss.
4. For `Operation timed out with 0 bytes received`, the TCP connection succeeded, but the backend server hung while processing the request.

## How to fix it

### 1. Isolate connection timeout vs slow server response with curl -v
```bash
curl -v --connect-timeout 5 https://example.com:8443/
```
> If it hangs at `Trying <ip>...`, the TCP handshake itself is being dropped. If it prints `Connected to example.com` and then hangs, the network path is open and the application server is stalling.

### 2. Trace where packets stop along the network path
```bash
traceroute -n example.com
```
> Prints each router hop up to the point where `* * *` appears (many firewalls drop ICMP/UDP probes, so focus on the last responding hop; use `mtr -r -c 10 example.com` to spot packet loss).

### 3. Test raw TCP port reachability
```bash
nc -zv -w 5 example.com 8443
```
> Confirms whether the TCP port times out even without HTTP/TLS overhead.

### 4. Check firewall rules and cloud security groups on the target
```bash
sudo ufw status verbose
```
> On the server, verify the port is allowed (use `sudo firewall-cmd --list-ports --list-services` on RHEL/Fedora/Rocky), and check your cloud provider's inbound Security Group / NSG rules for that TCP port and source IP.

## Platform notes
- **PowerShell and cmd:** Use `Test-NetConnection -ComputerName example.com -Port 8443` in PowerShell and `tracert -d example.com` in `cmd` instead of `nc` and `traceroute`.
- **macOS:** `traceroute` and `nc -zv -G 5` work out of the box (macOS `nc` uses `-G` for connect timeout).

## Prevent it
- Keep explicit inbound firewall rules documented alongside each service port and verify VPN connectivity before querying private subnets.

## See also
- [curl](/command/curl)
- [ping](/command/ping)
- [traceroute](/command/traceroute)
- [mtr](/command/mtr)
- [nc](/command/nc)
