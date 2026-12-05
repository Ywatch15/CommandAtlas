---
slug: how-test-network-bandwidth-between-two-machines
question: How do I measure real TCP or UDP network throughput between two computers on a LAN or WAN?
alsoAsked:
- test network bandwidth between two servers iperf3
- measure lan speed between two computers
- iperf3 tcp and udp throughput test
- check gigabit network speed command line
- iperf3 server and client example
category: shell-networking-kernel
difficulty: advanced
platforms: [any]
commands: [iperf3]
relatedTasks: [how-check-network-interface-speed-and-packet-drops, how-check-and-allow-ports-in-firewall]
status: draft
---

## Short answer
Run `iperf3 -s` on one machine as the server, then run `iperf3 -c <server-ip>` from the second machine to measure TCP throughput (or add `-u -b 100M` for UDP jitter and packet loss).
- **Any shell:** `iperf3 -c 192.168.1.50` (after starting `iperf3 -s` on `192.168.1.50`)

## Platforms

### Any shell
#### Steps
1. Start `iperf3` in server mode on the receiving machine (listens on TCP/UDP port `5201` by default):
   ```bash
   iperf3 -s
   ```
   > Prints `Server listening on 5201` and waits for an incoming client benchmark.
2. Run a 10-second TCP throughput test from the client machine:
   ```bash
   iperf3 -c 192.168.1.50
   ```
   > Streams test data for 10 seconds and prints per-second intervals plus final `sender` and `receiver` bitrate (`Mbits/sec` or `Gbits/sec`) and TCP retransmissions (`Retr`).
3. Test reverse direction (server-to-client download) or UDP jitter and packet loss:
   ```bash
   iperf3 -c 192.168.1.50 -R
   ```
   > Measures download throughput from the server to the client (`-R`); for UDP jitter and loss, run `iperf3 -c 192.168.1.50 -u -b 100M`.
#### Variations
- Use multiple parallel TCP streams (`-P 4`) on high-speed links (10 Gbps+) where a single stream is CPU- or window-bound: `iperf3 -c 192.168.1.50 -P 4`.
- Specify a custom port (`-p 9000`) on both `iperf3 -s -p 9000` and `iperf3 -c <ip> -p 9000` when port `5201` is unavailable.
#### Shell differences
- `iperf3` uses identical flags across Linux, macOS, and Windows (PowerShell/cmd); ensure TCP/UDP port `5201` (or your `-p` port) is allowed through host firewalls on the server machine.

## How it works
`iperf3` generates memory-to-memory TCP or UDP streams between a client and server over a control and data socket, measuring achieved bitrate, TCP retransmissions, or UDP datagram jitter and loss without disk I/O overhead.

## Common mistakes
- **Any shell:** Leaving `iperf3 -s` running unfirewalled on a public IP without access restrictions, allowing external hosts to saturate your bandwidth.
- **Any shell:** Running a UDP test without `-b <target-rate>` and assuming the default `1 Mbit/sec` UDP rate represents maximum link capacity.

## See also
- [iperf3](/command/iperf3)
- [My network feels flaky—how do I check link speed, duplex mode, and RX/TX packet errors or drops on an interface?](/how/how-check-network-interface-speed-and-packet-drops)
- [A program works locally but is blocked from outside—how do I inspect active firewall rules and allow a port safely?](/how/how-check-and-allow-ports-in-firewall)
