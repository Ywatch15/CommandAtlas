---
slug: how-check-network-interface-speed-and-packet-drops
question: My network feels flaky—how do I check link speed, duplex mode, and RX/TX packet errors or drops on an interface?
alsoAsked:
- check ethernet link speed and duplex ethtool
- check rx tx packet drops errors ip -s link
- network interface speed and packet errors powershell
- debug flaky network interface packet loss
- ethtool interface link status linux
category: shell-networking-kernel
difficulty: advanced
platforms: [unix, powershell]
commands: [ip, ethtool]
relatedTasks: [how-find-default-gateway-and-routing-table, how-check-arp-table-and-mac-addresses-on-lan, how-capture-live-network-packets-on-port]
status: draft
---

## Short answer
Inspect interface error/drop counters and physical link speed/duplex settings using interface diagnostics.
- **Linux and macOS:** `ip -s link show eth0 && sudo ethtool eth0` (Linux)
- **PowerShell:** `Get-NetAdapter | Select-Object Name, Status, LinkSpeed, FullDuplex` and `Get-NetAdapterStatistics`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check RX/TX packet counts, errors, and drops with `ip -s link`:
   ```bash
   ip -s link show eth0
   ```
   > Displays interface state (`UP`), MTU, and `RX` / `TX` byte, packet, `errors`, `dropped`, and `overrun` counters.
2. Check negotiated link speed, duplex mode, and carrier status with `ethtool`:
   ```bash
   sudo ethtool eth0
   ```
   > Prints `Speed` (such as `1000Mb/s`), `Duplex` (`Full` or `Half`), `Auto-negotiation`, and `Link detected: yes`.
#### Variations
- View detailed NIC driver and hardware statistics with `sudo ethtool -S eth0`.
- On macOS, inspect interface counters with `netstat -I en0 -b` and link media/speed with `ifconfig en0`.
#### Gotchas
- `ethtool` targets wired Ethernet interfaces on Linux; Wi-Fi interfaces report link bitrates via `iw dev <iface> link` rather than `ethtool`.

### Windows PowerShell
#### Steps
1. Check link status, negotiated link speed, and duplex mode across network adapters:
   ```powershell
   Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed, FullDuplex
   ```
   > Prints each adapter's operational status, negotiated `LinkSpeed`, and `FullDuplex` boolean.
2. Inspect received/sent packet errors and discarded packet counters:
   ```powershell
   Get-NetAdapterStatistics | Select-Object Name, ReceivedBytes, SentBytes, ReceivedDiscardedPackets, ReceivedPacketErrors, OutboundDiscardedPackets, OutboundPacketErrors
   ```
   > Shows per-adapter packet error and discard counts to help identify physical or driver drops.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetAdapter` and `Get-NetAdapterStatistics` are Windows `NetAdapter` cmdlets.
- Filter to active adapters only: `Get-NetAdapter | Where-Object { $_.Status -eq "Up" }`
#### Gotchas
- Virtual adapters (such as Hyper-V, WSL, or VPN interfaces) report synthetic speeds and counters; verify which physical adapter carries your route.

## How it works
Network interface drivers expose link negotiation state (PHY speed/duplex) via `ethtool` ioctls on Linux or NDIS adapter properties on Windows, while kernel network device structures increment RX/TX error and drop counters whenever frames fail checksums, overflow ring buffers, or get discarded.

## Common mistakes
- **Linux and macOS:** Ignoring a link negotiated down to `100Mb/s` or `Half` duplex due to a damaged Ethernet cable or bad switch port.
- **PowerShell:** Inspecting a disconnected or virtual adapter instead of the active physical adapter carrying default-route traffic.

## See also
- [ip](/command/ip)
- [ethtool](/command/ethtool)
- [Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?](/how/how-find-default-gateway-and-routing-table)
- [How do I capture and inspect live network packets on a specific interface and port to debug traffic?](/how/how-capture-live-network-packets-on-port)
