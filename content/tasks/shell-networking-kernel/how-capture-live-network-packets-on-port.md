---
slug: how-capture-live-network-packets-on-port
question: How do I capture and inspect live network packets on a specific interface and port to debug traffic?
alsoAsked:
- capture packets on specific port tcpdump
- tcpdump interface and port example
- sniff network traffic on linux macos
- save tcpdump capture to pcap file
- inspect tcp packets on port 8080
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [tcpdump]
relatedTasks: [how-see-all-active-network-connections-and-states, how-check-network-interface-speed-and-packet-drops, how-expose-local-dev-server-over-reverse-ssh-tunnel]
status: draft
---

## Short answer
Run `sudo tcpdump -i <interface> -nn port <port>` to capture packets on a specific interface and port without slow DNS/port name lookups.
- **Linux and macOS:** `sudo tcpdump -i eth0 -nn port 8080`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Capture live packets matching port `8080` on interface `eth0` (`en0` on macOS, or `any` on Linux):
   ```bash
   sudo tcpdump -i eth0 -nn port 8080
   ```
   > Prints timestamped packet summaries with numeric IPs and ports (`-nn`) until you press `Ctrl+C`.
2. Write raw packets to a `.pcap` file (`-w`) for offline analysis in Wireshark or `tcpdump -r`:
   ```bash
   sudo tcpdump -i eth0 -nn -c 100 -w capture.pcap port 8080
   ```
   > Captures 100 matching packets (`-c 100`) into `capture.pcap` and exits automatically.
#### Variations
- Print ASCII/UTF-8 payload text alongside headers for plaintext protocols: `sudo tcpdump -i lo -nn -A port 8080`
- Capture across all interfaces simultaneously on Linux: `sudo tcpdump -i any -nn port 443`
#### Gotchas
- Windows does not include `tcpdump` natively; packet captures on Windows use `pktmon` (built-in on modern Windows) or Wireshark/Npcap.

## How it works
`tcpdump` attaches a packet capture filter (`libpcap` / BPF) to the selected network interface, copies matching frames directly from the kernel network path, and either prints decoded headers or writes raw pcap frames to disk.

## Common mistakes
- **Linux and macOS:** Capturing on `eth0` when local service traffic actually traverses the loopback interface (`lo` on Linux, `lo0` on macOS), resulting in zero captured packets.
- **Linux and macOS:** Running unbounded `-w` captures on high-traffic interfaces without `-c` (packet count) or `-C` (file size rotation), filling up disk space.

## See also
- [tcpdump](/command/tcpdump)
- [How do I list all established, listening, and TIME_WAIT network sockets on my computer?](/how/how-see-all-active-network-connections-and-states)
- [My network feels flaky—how do I check link speed, duplex mode, and RX/TX packet errors or drops on an interface?](/how/how-check-network-interface-speed-and-packet-drops)
