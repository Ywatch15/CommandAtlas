---
slug: how-find-default-gateway-and-routing-table
question: Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?
alsoAsked:
- check default gateway and routing table linux
- show ip route default gateway
- view routing table in powershell
- route print default gateway cmd
- wrong network traffic check routes
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ip]
relatedTasks: [how-trace-network-hops-to-find-where-traffic-stops, how-check-arp-table-and-mac-addresses-on-lan, how-check-network-interface-speed-and-packet-drops]
status: draft
---

## Short answer
Inspect the default gateway and active routing table using your platform's routing command.
- **Linux and macOS:** `ip route show` (or `ip route show default` on Linux; `netstat -rn` on macOS)
- **PowerShell:** `Get-NetRoute -DestinationPrefix "0.0.0.0/0"` (and `Get-NetRoute` for the full table)
- **Command Prompt:** `route print`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Show the active IPv4 routing table and default gateway on Linux:
   ```bash
   ip route show
   ```
   > Prints route entries including `default via <gateway-ip> dev <interface>` and subnet routes.
2. Show only the default route:
   ```bash
   ip route show default
   ```
   > Prints the default gateway IP and outgoing interface if configured.
#### Variations
- On macOS, inspect the routing table and default gateway with: `netstat -rn -f inet`
- Check which route/interface the kernel selects for a specific destination IP: `ip route get 1.1.1.1`
#### Gotchas
- `ip route` is standard on Linux (`iproute2`), whereas macOS uses BSD `netstat -rn` / `route -n get default`.

### Windows PowerShell
#### Steps
1. View default IPv4 routes and their next-hop gateways:
   ```powershell
   Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object InterfaceAlias, NextHop, RouteMetric
   ```
   > Prints the interface alias, gateway `NextHop`, and `RouteMetric` for default routes.
2. View the full routing table:
   ```powershell
   Get-NetRoute | Sort-Object RouteMetric | Format-Table InterfaceAlias, DestinationPrefix, NextHop, RouteMetric
   ```
   > Displays destination prefixes, next-hop addresses, and metrics across interfaces.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetRoute` is a Windows networking cmdlet.
- Filter routes for a specific interface alias: `Get-NetRoute -InterfaceAlias "Wi-Fi"`
#### Gotchas
- Lower `RouteMetric` values are preferred over higher ones when multiple default routes exist (such as Ethernet plus Wi-Fi or VPN).

### Windows Command Prompt (cmd)
#### Steps
1. Display the IPv4 routing table including default gateway (`0.0.0.0`):
   ```bat
   route print -4
   ```
   > Prints active interfaces, IPv4 route table entries (`Network Destination`, `Netmask`, `Gateway`, `Interface`, `Metric`), and persistent routes.
2. Filter lines containing the default route (`0.0.0.0`):
   ```bat
   route print -4 | findstr "0.0.0.0"
   ```
   > Shows default route lines with gateway IP and interface address.
#### Variations
- Run `cmd` as administrator if you plan to modify routes (`route add` / `route delete`), though read-only `route print` works for inspection.
- View both IPv4 and IPv6 tables with `route print`.
#### Gotchas
- Multiple active network adapters (such as VPN tunnels and local LAN) can create competing routes or metrics that steer traffic unexpectedly.

## How it works
The kernel routing table maps destination IP prefixes to a next-hop gateway address and outgoing network interface, choosing the longest matching prefix and lowest metric when forwarding packets.

## Common mistakes
- **Linux and macOS:** Having both Wi-Fi and Ethernet active with different route metrics and assuming traffic uses the interface you expect without checking `ip route get <dest>`.
- **Windows:** Overlooking VPN virtual adapters that insert specific or default routes with lower metrics.

## See also
- [ip](/command/ip)
- [A connection times out halfway—how do I trace every router hop along the path to see where packets drop?](/how/how-trace-network-hops-to-find-where-traffic-stops)
- [How do I see the IP-to-MAC address table (ARP cache) for devices on my local network?](/how/how-check-arp-table-and-mac-addresses-on-lan)
