---
slug: err-net-network-is-unreachable
title: "connect: Network is unreachable"
tool: ping
category: networking
platforms: [unix]
difficulty: beginner
signatures:
- "connect: Network is unreachable"
- "ping: connect: Network is unreachable"
- "RTNETLINK answers: Network is unreachable"
alsoSeenAs:
- linux ping network is unreachable
- curl or ssh connect network is unreachable
- vm or container has no default gateway network unreachable
- wifi connected but network is unreachable
commands: [ip, route, ping, nmcli, ifconfig]
relatedTasks: [how-check-arp-table-and-mac-addresses-on-lan, how-check-ip-address-and-interfaces, how-check-local-and-public-ip-address]
relatedErrors: [err-net-no-route-to-host, err-net-temporary-failure-in-name-resolution, err-net-connection-timed-out]
status: draft
---

## What it means
Your operating system has no routing table entry to send packets toward the destination IP address. Usually the network interface is down, no default gateway is configured, or you are trying to reach an IPv6 address on a host with only IPv4 routing.

## Likely causes
1. The network interface (Ethernet or Wi-Fi) is `DOWN` or does not have an assigned IP address.
2. There is no default route (`default via ...`) in your routing table because DHCP failed or a VPN disconnected mid-route.
3. You tried to reach an IPv6 address on a machine or container with IPv6 disabled or unrouted.
4. A Docker container or VM is attached to an isolated internal network with no external gateway.

## How to fix it

### 1. Check interface state and assigned IP addresses
```bash
ip addr show
```
> Look for an active interface marked `UP` with an `inet` address (not just `lo` on `127.0.0.1`). If your Ethernet/Wi-Fi adapter says `state DOWN`, bring it up via NetworkManager (`nmcli`).

### 2. Inspect the routing table for a default gateway
```bash
ip route show
```
> Confirm a `default via <gateway-ip> dev <iface>` line exists. If it is missing, DHCP or your static network config did not assign a gateway (on macOS, run `netstat -rn -f inet`).

### 3. Reconnect the interface with NetworkManager
```bash
nmcli device status
sudo nmcli device connect eth0
```
> Replaces `eth0` with the interface name shown by `nmcli device status` and requests a fresh IP address and default route via DHCP.

### 4. Test IPv4 explicitly if the error comes from IPv6
```bash
ping -4 -c 3 1.1.1.1
```
> Forces IPv4 so you can tell whether IPv4 routing works and only IPv6 lacks a default route.

## Platform notes
- **macOS:** Use `ifconfig` and `route -n get default` instead of Linux `ip addr` / `ip route`.
- **Linux servers without NetworkManager:** Check `networkctl status` (systemd-networkd) or `/etc/netplan/*.yaml` on Ubuntu Server.

## Prevent it
- Verify DHCP reservations and default gateway fields whenever configuring static IPs on VMs or servers.
- Ensure containers that need outbound internet access are not placed on `--internal` Docker networks.

## See also
- [ip](/command/ip)
- [route](/command/route)
- [ping](/command/ping)
- [nmcli](/command/nmcli)
- [ifconfig](/command/ifconfig)
