---
slug: how-trace-network-hops-to-find-where-traffic-stops
question: A connection times out halfway—how do I trace every router hop along the path to see where packets drop?
alsoAsked:
- trace route hops to destination
- traceroute connection timeout where packets drop
- tracert command in cmd and powershell
- test-netconnection trace route powershell
- trace network path hop by hop
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [traceroute]
relatedTasks: [how-find-default-gateway-and-routing-table, how-inspect-http-response-headers-and-redirects, how-check-and-allow-ports-in-firewall]
status: draft
---

## Short answer
Trace intermediate router hops from your host to the target destination.
- **Linux and macOS:** `traceroute example.com`
- **PowerShell:** `Test-NetConnection example.com -TraceRoute`
- **Command Prompt:** `tracert example.com`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Trace hops to the target host or IP:
   ```bash
   traceroute example.com
   ```
   > Prints numbered hops (`1`, `2`, ...) with router IP/hostname and round-trip times (RTT), or `* * *` when a hop does not reply.
2. Use ICMP echo probes (`-I`) if UDP probes are filtered along the path:
   ```bash
   traceroute -I example.com
   ```
   > Sends ICMP echo packets with incrementing TTLs instead of UDP probes.
#### Variations
- Limit maximum hops (default is typically 30): `traceroute -m 15 example.com`
- Use TCP SYN probes to a specific port when ICMP/UDP are blocked: `traceroute -T -p 443 example.com` (requires privileges/support).
#### Gotchas
- `* * *` on a hop can mean ICMP/UDP TTL-expired responses are rate-limited or blocked by a firewall rather than a dead link—check whether later hops still respond.

### Windows PowerShell
#### Steps
1. Trace the route to a destination using `Test-NetConnection`:
   ```powershell
   Test-NetConnection -ComputerName "example.com" -TraceRoute
   ```
   > Tests connectivity and outputs `TraceRoute` hop addresses along the path.
2. Test a specific TCP port along with route tracing:
   ```powershell
   Test-NetConnection -ComputerName "example.com" -Port 443 -TraceRoute
   ```
   > Checks TCP port reachability and prints the traced hop list.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Test-NetConnection` is a Windows `NetTCPIP` cmdlet.
- Run without `-TraceRoute` first (`Test-NetConnection example.com -Port 443`) for a quick reachability and port check.
#### Gotchas
- Route tracing can take several seconds per unreachable or non-responding hop before timing out.

### Windows Command Prompt (cmd)
#### Steps
1. Run `tracert` to see hops toward the target host:
   ```bat
   tracert example.com
   ```
   > Prints each hop number, three round-trip times in `ms`, and the router hostname or IP address, ending with `Trace complete.` when reached.
2. Trace a specific IP address directly without reverse DNS lookups (`-d`):
   ```bat
   tracert -d 1.1.1.1
   ```
   > Skips DNS name resolution per hop for faster output.
#### Variations
- Set maximum hop count with `-h`: `tracert -h 20 example.com`
- Force IPv4 or IPv6 with `-4` or `-6`: `tracert -4 example.com`
#### Gotchas
- High latency or `*` on a single middle router sometimes reflects low-priority ICMP generation on that router rather than end-to-end packet loss.

## How it works
Route tracing sends packets with Time-To-Live (TTL) starting at `1` and incrementing by `1` per hop. Each router decrements TTL and, when it reaches `0`, discards the packet and returns an ICMP "Time Exceeded" message revealing that hop's address until the destination replies or the hop limit is reached.

## Common mistakes
- **Linux and macOS:** Assuming `* * *` at one hop means traffic stops there permanently when subsequent hops respond or when a firewall drops ICMP responses.
- **Command Prompt:** Forgetting `-d` when reverse DNS lookups slow down tracing across many hops.

## See also
- [traceroute](/command/traceroute)
- [Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?](/how/how-find-default-gateway-and-routing-table)
- [How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?](/how/how-inspect-http-response-headers-and-redirects)
