---
slug: how-inspect-socket-and-routing-path
question: Traffic to an internal IP is failing or taking the wrong interface—how do I check the Linux routing table and trace the path?
alsoAsked:
  - check linux routing table ip route show
  - see which network interface and gateway linux uses for an IP
  - trace network hops to destination linux traceroute
  - ip route get command explained
  - why is traffic going through the wrong NIC or VPN linux
  - traceroute shows stars asterisks how to use TCP traceroute
  - check routing path and MTU with tracepath linux
category: networking
difficulty: advanced
platforms: [ unix ]
commands: [ ip, traceroute ]
relatedTasks: [ how-check-ip-address-and-interfaces, how-test-network-and-port-connectivity, how-check-and-open-firewall-ports, how-lookup-dns-records ]
status: draft
---

## Short answer
Ask the Linux kernel directly which interface, source IP, and next-hop gateway it selects with `ip route get <target-ip>`, and trace hop-by-hop delivery with `traceroute -n <target-ip>`.

```bash
ip route get 10.24.0.15 && traceroute -n 10.24.0.15
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print the full Linux IPv4 routing table to see default gateways, VPN routes, and subnet masks:
   ```bash
   ip -c route show
   ```
   > Lists all active routes ordered by specificity, such as `default via 192.168.1.1 dev eth0` and `10.24.0.0/16 via 10.8.0.1 dev wg0`.

2. Ask the kernel for the exact routing decision it makes for your failing destination IP (eliminates manual subnet math):
   ```bash
   ip route get 10.24.0.15
   ```
   > Prints a single authoritative line such as `10.24.0.15 via 10.8.0.1 dev wg0 src 10.8.0.4 uid 1000`, immediately revealing if traffic is leaving the wrong interface or source IP.

3. Trace each router hop along the path without waiting on slow reverse-DNS lookups (`-n`):
   ```bash
   traceroute -n -w 2 10.24.0.15
   ```
   > Prints each intermediate router IP and round-trip latency up to the destination, pinpointing the exact hop where packets stop or loop.

4. If firewalls drop default UDP probes (showing rows of `* * *`), trace using TCP SYN packets on a port the server actually accepts (such as `443` or `22`):
   ```bash
   sudo traceroute -n -T -p 443 10.24.0.15
   ```
   > Sends TCP probes to port `443` so firewalls pass them through and intermediate hops respond accurately.

#### Variations
- Use `tracepath` when `traceroute` is not installed (ships with `iputils` on most Linux distros, requires no `sudo`, and also detects Path MTU bottlenecks): `tracepath -n 10.24.0.15`
- Check policy-based routing rules and custom routing tables (common with WireGuard, OpenVPN, or multi-NIC cloud VMs): `ip rule show && ip route show table all | head -n 30`
- Combine live ping and traceroute to catch intermittent packet loss per hop (install `mtr` if needed): `mtr -n -r -c 10 10.24.0.15`
- Check routing decisions on macOS (macOS does not include Linux `ip`): `route -n get 10.24.0.15 && traceroute -n 10.24.0.15`

## How it works
When Linux sends a packet, the kernel matches the destination IP against policy routing rules (`ip rule`) and routing tables (`ip route`) using longest-prefix match—more specific routes like `/24` override `/16` and `default`. `traceroute` then sends probes with incrementing IP Time-To-Live (`TTL=1, 2, 3...`) so each router along the path decrements TTL to `0` and replies with an ICMP `Time Exceeded` packet revealing its address.

## Common mistakes
- **Linux and macOS:** Assuming a row of `* * *` at an intermediate hop in `traceroute` means the network is broken; many corporate and cloud routers simply disable ICMP `Time Exceeded` replies while still forwarding traffic normally—only a failure at the *final* destination hop (or a repeating loop of two router IPs) confirms a routing failure.
- **Linux and macOS:** Checking only `ip route show` (the `main` table) on a host with VPNs or dual network interfaces and missing policy routes living in secondary tables; always test with `ip route get <ip>` and `ip rule show` so the kernel evaluates policy rules too.
- **Linux and macOS:** Running `traceroute <host>` without `-n`, causing 30+ seconds of stalls while `traceroute` waits for reverse DNS (`PTR`) timeouts on internal RFC 1918 router IPs.

## See also
- [ip](/command/ip)
- [traceroute](/command/traceroute)
- [How do I find my machine's local IP address, network interfaces, and default gateway?](/how/how-check-ip-address-and-interfaces)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [A service is listening locally but unreachable externally—how do I inspect active firewall rules and allow a port?](/how/how-check-and-open-firewall-ports)
