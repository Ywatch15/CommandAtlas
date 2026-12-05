---
slug: how-test-network-and-port-connectivity
question: How do I check if a remote server is reachable and whether a specific TCP port is open?
alsoAsked:
  - test if TCP port is open on remote server linux
  - ping server and check port connectivity terminal
  - nc -zv test port connection timeout
  - check if database port 5432 or 3306 is reachable
  - why does ping time out even though website works
  - test port without telnet installed linux
  - curl check if remote service responds on port
category: networking
difficulty: intermediate
platforms: [ unix ]
commands: [ ping, nc, curl ]
relatedTasks: [ how-lookup-dns-records, how-check-and-open-firewall-ports, how-download-file-from-url, how-check-ssl-certificate-expiry ]
status: draft
---

## Short answer
Test basic ICMP reachability with `ping -c 4 <host>`, and verify whether a specific TCP port accepts connections using `nc -vz -w 3 <host> <port>`.

```bash
nc -vz -w 3 example.com 443
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check DNS resolution and basic ICMP round-trip latency (capped at 4 packets):
   ```bash
   ping -c 4 example.com
   ```
   > Sends 4 ICMP echo requests, prints round-trip times in milliseconds, and summarizes packet loss (even if ICMP is blocked by a firewall, continue to step 2).

2. Test whether a specific TCP port completes the 3-way handshake with a 3-second timeout:
   ```bash
   nc -vz -w 3 example.com 443
   ```
   > Prints `Connection to example.com 443 port [tcp/https] succeeded!` if open, `Connection refused` if reachable but nothing is listening, or times out if a firewall drops packets.

3. For HTTP/HTTPS services, verify both TCP/TLS handshake and HTTP response status:
   ```bash
   curl -v --connect-timeout 5 -I https://example.com
   ```
   > Displays the resolved IP, TCP connection status, TLS handshake details, and HTTP response headers.

#### Variations
- Test a range of TCP ports quickly (for example, ports 80 and 443): `nc -vz -w 3 example.com 80 443`
- Test a TCP port in pure Bash on Linux when `nc` is not installed: `timeout 3 bash -c '</dev/tcp/example.com/5432' && echo "Open" || echo "Closed/Blocked"`
- Test a non-HTTP TCP port using `curl` when `nc` is unavailable: `curl -v --connect-timeout 3 telnet://example.com:5432`
- Force IPv4 or IPv6 explicitly when debugging dual-stack connectivity: `ping -4 -c 4 example.com` (on macOS, use `ping -c 4` for IPv4 and `ping6 -c 4` for IPv6)

## How it works
`ping` sends ICMP Echo Request packets to verify Layer 3 reachability and latency. `nc` (netcat) with `-z` (zero-I/O scan mode) opens a raw TCP socket to the target host and port and closes immediately upon handshake completion, distinguishing between `open` (SYN-ACK), `refused` (RST—host reachable, service stopped), and `timed out` (packets dropped by firewall or routing issue).

## Common mistakes
- **Linux and macOS:** Assuming a server is down because `ping` returns `100% packet loss`; many cloud VMs, load balancers, and corporate firewalls intentionally drop ICMP packets while keeping TCP ports like `22`, `80`, and `443` open—always test the exact service port with `nc -vz` or `curl`.
- **Linux and macOS:** Running `ping example.com` on Linux without `-c 4` inside a script or check, causing it to run forever until interrupted with `Ctrl+C`.
- **Linux and macOS:** Testing a UDP port with `nc -vzu` and mistaking `succeeded` for confirmation that the service responded; because UDP is connectionless, `nc -z` cannot reliably confirm a listening UDP daemon unless you send an actual protocol payload.

## See also
- [ping](/command/ping)
- [nc](/command/nc)
- [curl](/command/curl)
- [How do I check A, CNAME, MX, or TXT DNS records for a domain and verify propagation?](/how/how-lookup-dns-records)
- [A service is listening locally but unreachable externally—how do I inspect active firewall rules and allow a port?](/how/how-check-and-open-firewall-ports)
