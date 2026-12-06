---
slug: diagnose-no-internet
title: Diagnose "No Internet" Step by Step
category: networking
difficulty: beginner
tags: [networking, troubleshooting, dns, ping, routing]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: ip
    note: Verify your network interface is UP, has an IP address, and has a default gateway route.
  - command: ping
    note: Test reachability to your local gateway first, then to a public IP to isolate LAN vs WAN vs DNS.
  - command: nmcli
    note: Check NetworkManager connection state, Wi-Fi/Ethernet link, and configured DNS servers.
  - command: dig
    note: Test whether DNS resolution works against your local resolver and a public resolver.
  - command: traceroute
    note: Trace router hops outward to see exactly where packets stop when external traffic fails.
relatedWorkflows: [debug-a-dns-problem, trace-a-slow-connection, open-and-verify-a-firewall-port]
status: draft
---

## Overview
When a computer loses internet access, restarting routers or tweaking random config files wastes time because the failure could be a down interface, a missing default route, a broken ISP link, or a DNS outage. This workflow tests each network layer from bottom to top so you isolate the exact broken layer in minutes. Targets Linux shells; requires `nmcli` (NetworkManager) for Step 3 and `dnsutils`/`bind-utils` plus `traceroute` for Steps 4 and 5.

## Workflow Execution

### Step 1: Check interface state, IP, and default route with `ip`
```bash
ip -4 -br addr && ip route show default
```
Displays each network interface's link state (`UP` or `DOWN`) and IPv4 address, followed by your default gateway (for example, `default via 192.168.1.1 dev wlan0`).

Start at the local interface layer before testing external hosts. If your adapter shows `DOWN`, has no IPv4 address, or `ip route show default` prints nothing, no outbound packet can leave your computer until the local connection is restored.

### Step 2: Ping your gateway, then a public IP with `ping`
```bash
ping -c 3 192.168.1.1 && ping -c 3 1.1.1.1
```
Sends 3 ICMP packets to your default gateway (replace `192.168.1.1` with the gateway IP from Step 1) and then 3 packets to Cloudflare's public IP `1.1.1.1`.

This two-part test splits the problem cleanly: if the gateway fails, the issue is your local Wi-Fi, cable, or router; if the gateway replies but `1.1.1.1` fails, the issue is your ISP or upstream firewall; if `1.1.1.1` replies, your internet routing works and the failure is almost certainly DNS.

### Step 3: Check connection profiles and DNS settings with `nmcli`
```bash
nmcli general status && nmcli device show | grep -E "GENERAL.DEVICE|GENERAL.STATE|IP4.DNS"
```
Prints NetworkManager's overall connectivity state (`full`, `limited`, `none`) alongside each adapter's state and assigned DNS server IPs.

Checking `nmcli` reveals whether a stale VPN profile, captive portal, or misconfigured DHCP DNS entry is overriding your connection. If a Wi-Fi or Ethernet profile is disconnected, bring it back up with `nmcli connection up "<name>"`.

### Step 4: Test DNS resolution with `dig`
```bash
dig +short example.com A && dig @1.1.1.1 +short example.com A
```
Queries your system's default DNS resolver first, then queries `1.1.1.1` directly. If both return an IP address, DNS is healthy; if the first times out while `@1.1.1.1` succeeds, your local or ISP DNS server is broken.

Testing DNS only *after* proving `1.1.1.1` is reachable prevents chasing DNS settings when the underlying network link is actually down.

### Step 5: Locate where packets drop with `traceroute`
```bash
traceroute -n -m 15 1.1.1.1
```
Prints every router hop between your computer and `1.1.1.1` using numeric IPs (`-n`) up to 15 hops (`-m 15`). Look for the last responding hop before consecutive `* * *` rows begin.

When `ping 1.1.1.1` fails even though your gateway replies, `traceroute` shows whether packets stop inside your local network, at your ISP's first hop, or further upstream on the internet.

## References
- [ip command reference](/command/ip)
- [ping command reference](/command/ping)
- [nmcli command reference](/command/nmcli)
- [dig command reference](/command/dig)
- [traceroute command reference](/command/traceroute)
