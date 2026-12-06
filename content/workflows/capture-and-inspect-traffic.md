---
slug: capture-and-inspect-traffic
title: Capture and Inspect Network Traffic
category: networking
difficulty: advanced
tags: [tcpdump, packets, networking, debugging, sockets]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: ip
    note: Identify the exact active network interface name before starting a packet capture.
  - command: tcpdump
    note: Capture a narrow, packet-capped trace for the target port or save it to a .pcap file.
  - command: ss
    note: Correlate the captured IP addresses and ports back to the exact local process owning the socket.
relatedWorkflows: [find-what-uses-a-port, open-and-verify-a-firewall-port, trace-a-slow-connection]
status: draft
---

## Overview
When application logs say "connection reset" or "timeout" without explaining which side dropped the connection, inspecting actual packets on the wire settles the question immediately. This workflow identifies the right network interface, captures a tightly filtered packet trace without flooding disk or terminal, and maps captured sockets back to local processes. Targets Linux shells (Steps 2 uses `tcpdump` on macOS as well, with `ifconfig` instead of `ip`); requires `sudo` and `tcpdump`.

## Workflow Execution

### Step 1: Find the active network interface name with `ip`
```bash
ip -4 -br addr
```
Prints each interface name (`eth0`, `ens3`, `wlan0`, `lo`), link state, and IPv4 address. Note the exact interface carrying the traffic you want to inspect (use `lo` for `127.0.0.1` loopback traffic).

Identifying the interface first keeps `tcpdump` focused on one link instead of capturing noisy unrelated traffic across virtual bridges or Docker interfaces.

### Step 2: Capture filtered traffic with `tcpdump`
```bash
sudo tcpdump -i eth0 -nn -c 50 'tcp port 443 and host 203.0.113.10'
```
Captures at most 50 packets (`-c 50`) on `eth0` without slow DNS or port-name lookups (`-nn`), filtering strictly to TCP port `443` with host `203.0.113.10`. Watch TCP flags (`[S]` SYN, `[S.]` SYN-ACK, `[R]` RST, `[F.]` FIN) to see whether handshakes complete or get reset.

Passing `-c 50` and a narrow BPF filter prevents runaway output or accidentally capturing your own SSH session traffic (add `and not port 22` if filtering broadly). To save packets for offline analysis in Wireshark, add `-w /tmp/capture.pcap` and read it back later with `tcpdump -nn -r /tmp/capture.pcap`.

### Step 3: Map captured sockets to local processes with `ss`
```bash
sudo ss -tnp 'dport = :443 or sport = :443'
```
Lists active TCP connections involving port `443` with numeric addresses (`-n`) and owning process details (`-p`, showing process name and PID). Match the local ephemeral port shown in `tcpdump` (for example, `192.168.1.42.54312`) against `ss` to identify which exact local program opened the connection.

`tcpdump` operates at the packet layer and has no visibility into which PID sent a packet. Pairing it with `ss -tnp` bridges the gap between raw wire traffic and the specific application process responsible for it.

## References
- [ip command reference](/command/ip)
- [tcpdump command reference](/command/tcpdump)
- [ss command reference](/command/ss)
