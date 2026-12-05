---
slug: how-check-arp-table-and-mac-addresses-on-lan
question: How do I see the IP-to-MAC address table (ARP cache) for devices on my local network?
alsoAsked:
- view arp table ip to mac address
- ip neigh show linux arp cache
- check arp cache in powershell
- arp -a command prompt lan devices
- find mac address of ip on local network
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ip, arp]
relatedTasks: [how-find-default-gateway-and-routing-table, how-check-network-interface-speed-and-packet-drops, how-override-domain-ip-locally-with-hosts-file]
status: draft
---

## Short answer
Inspect your local neighbor/ARP cache to map LAN IPv4 addresses to hardware MAC addresses.
- **Linux and macOS:** `ip neigh show` (Linux) or `arp -an` (macOS)
- **PowerShell:** `Get-NetNeighbor -AddressFamily IPv4`
- **Command Prompt:** `arp -a`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Display the kernel neighbor (ARP/NDP) table on Linux:
   ```bash
   ip neigh show
   ```
   > Prints local IP addresses, network interfaces (`dev`), MAC addresses (`lladdr`), and neighbor states (`REACHABLE`, `STALE`, `DELAY`).
2. Or list the ARP table in numeric format (`arp -an`):
   ```bash
   arp -an
   ```
   > Lists IPv4 addresses and corresponding MAC addresses without slow reverse DNS lookups.
#### Variations
- Filter neighbor entries to a specific interface on Linux: `ip neigh show dev eth0`
- Ping a LAN IP first (`ping -c 1 192.168.1.10`) if it is not yet populated in the ARP cache.
#### Gotchas
- On modern Linux distributions, `ip neigh` is installed by default via `iproute2`, whereas legacy `arp` (`net-tools`) may not be preinstalled; on macOS, `arp -an` is built in.

### Windows PowerShell
#### Steps
1. List IPv4 neighbor cache entries with IP addresses, MAC (`LinkLayerAddress`), and state:
   ```powershell
   Get-NetNeighbor -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, LinkLayerAddress, State
   ```
   > Prints each cached LAN IPv4 address alongside its MAC address and reachability state.
2. Filter out multicast/broadcast entries (`Permanent` / `Unreachable`) to see active hosts:
   ```powershell
   Get-NetNeighbor -AddressFamily IPv4 | Where-Object { $_.State -in @("Reachable", "Stale", "Delay") }
   ```
   > Shows active unicast neighbors discovered on local subnets.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetNeighbor` is a Windows `NetTCPIP` cmdlet.
- Inspect IPv6 neighbor discovery entries with `Get-NetNeighbor -AddressFamily IPv6`.
#### Gotchas
- Entries only exist for hosts on the same Layer 2 broadcast domain/subnet that your machine has recently communicated with.

### Windows Command Prompt (cmd)
#### Steps
1. Display the ARP cache across all interfaces:
   ```bat
   arp -a
   ```
   > Prints grouped interface tables showing `Internet Address`, `Physical Address` (MAC), and `Type` (`dynamic` or `static`).
2. Filter `arp -a` output for a specific IP address:
   ```bat
   arp -a | findstr 192.168.1.1
   ```
   > Prints matching ARP entries containing `192.168.1.1`.
#### Variations
- Restrict output to a specific interface IP: `arp -a -N 192.168.1.100`
- Flushing the ARP cache (`arp -d *`) requires an administrator prompt.
#### Gotchas
- Devices behind a router on another subnet never appear in your local ARP table—only your default gateway's MAC address appears for off-subnet traffic.

## How it works
Address Resolution Protocol (ARP) maps 32-bit IPv4 addresses to 48-bit Ethernet MAC addresses on the local subnet and caches results in kernel neighbor tables so frames can be addressed directly at Layer 2 without broadcasting an ARP request for every packet.

## Common mistakes
- **Linux and macOS:** Expecting remote internet IPs to appear in `ip neigh` or `arp -a` instead of only local-subnet devices and routers.
- **Windows:** Forgetting that idle ARP entries expire after a short timeout unless refreshed by recent traffic.

## See also
- [ip](/command/ip)
- [arp](/command/arp)
- [Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?](/how/how-find-default-gateway-and-routing-table)
- [My network feels flaky—how do I check link speed, duplex mode, and RX/TX packet errors or drops on an interface?](/how/how-check-network-interface-speed-and-packet-drops)
