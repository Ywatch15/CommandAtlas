---
slug: trace-a-slow-connection
title: Trace a Slow or Flaky Connection
category: networking
difficulty: intermediate
tags: [networking, latency, packet-loss, troubleshooting, mtr]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: ping
    note: Establish baseline round-trip latency, jitter, and packet loss to the target host.
  - command: mtr
    note: Combine ping and traceroute in a live report to pinpoint which hop drops packets or adds latency.
  - command: traceroute
    note: Inspect the exact hop-by-hop route using explicit TCP or ICMP probes if mtr hops filter UDP.
  - command: ethtool
    note: Check your local Ethernet link speed, duplex negotiation, and NIC hardware error counters.
relatedWorkflows: [diagnose-no-internet, capture-and-inspect-traffic, debug-a-dns-problem]
status: draft
---

## Overview
When video calls stutter, SSH typing lags, or file transfers stall intermittently, you need to tell whether the slowdown is your local cable, your ISP, or the remote server. This workflow measures baseline latency, isolates the exact hop introducing packet loss, and checks your local network interface for hardware errors. Targets Linux shells (Steps 1–3 also run on macOS, with `mtr` installed via Homebrew; Step 4 `ethtool` is Linux-only); requires `mtr`, `traceroute`, `ethtool`, and `sudo` for raw-socket probes or NIC queries.

## Workflow Execution

### Step 1: Measure baseline latency and packet loss with `ping`
```bash
ping -c 20 -i 0.5 203.0.113.10
```
Sends 20 ICMP packets spaced 0.5 seconds apart and prints per-packet round-trip times plus a summary line showing packet loss percentage and `min/avg/max/mdev` jitter. Compare this against pinging your local gateway (`ping -c 20 -i 0.5 192.168.1.1`) to see if jitter starts inside your LAN.

Establishing a baseline with `ping` first confirms whether the problem is steady high latency, sporadic jitter spikes, or genuine packet loss before you inspect intermediate routers.

### Step 2: Pinpoint the failing hop with `mtr`
```bash
mtr -r -c 30 -n 203.0.113.10
```
Runs 30 probe cycles (`-c 30`) in report mode (`-r`) with numeric IPs (`-n`) and prints a table of every hop's `Loss%`, `Avg`, `Best`, `Wrst`, and `StDev` latency. Look for a hop where `Loss%` or `Avg` jumps sharply and *stays* elevated across every subsequent hop all the way to the destination.

Running `mtr` before static `traceroute` exposes intermittent loss that a single 3-packet trace misses. Ignore isolated loss on a single middle hop when later hops show `0%` loss—that simply means that intermediate router rate-limits ICMP replies to itself while forwarding your traffic normally.

### Step 3: Verify the path with explicit protocol probes using `traceroute`
```bash
sudo traceroute -T -p 443 -n 203.0.113.10
```
Traces the route using TCP SYN packets to port `443` (`-T -p 443`) instead of default UDP probes, printing each responding router IP and three round-trip timings.

Many corporate firewalls and cloud gateways drop default UDP traceroute packets and show endless `* * *` rows. Switching to TCP port `443` follows the same path and firewall rules as real HTTPS traffic, giving you an accurate hop list.

### Step 4: Check local link speed and NIC errors with `ethtool`
```bash
sudo ethtool eth0 | grep -E "Speed|Duplex|Link detected" && sudo ethtool -S eth0 | grep -iE "err|drop|crc|miss|fail"
```
Displays the negotiated link speed (`1000Mb/s` vs a degraded `100Mb/s`), duplex mode (`Full` vs `Half`), and hardware-level receive/transmit error or CRC counters on `eth0` (replace `eth0` with your active Ethernet interface from `ip -br link`).

Checking `ethtool` catches bad cables, failing switch ports, and duplex mismatches that software-level tools cannot explain. Rising CRC or RX error counters prove the fault is physical and local rather than upstream at your ISP.

## References
- [ping command reference](/command/ping)
- [mtr command reference](/command/mtr)
- [traceroute command reference](/command/traceroute)
- [ethtool command reference](/command/ethtool)
