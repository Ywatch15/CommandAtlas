---
slug: err-net-no-route-to-host
title: "No route to host"
tool: ip
category: networking
platforms: [unix]
difficulty: beginner
signatures:
- "No route to host"
- "connect: No route to host"
- "curl: (7) Failed to connect to <x> port <x>: No route to host"
alsoSeenAs:
- linux no route to host on local network
- firewalld blocking port reports no route to host
- ping destination host unreachable vs no route to host
- cannot reach lan server or raspberry pi no route to host
commands: [ip, route, ping, arp, firewall-cmd, iptables]
relatedTasks: [how-check-arp-table-and-mac-addresses-on-lan, how-check-ip-address-and-interfaces, how-check-local-and-public-ip-address]
relatedErrors: [err-net-network-is-unreachable, err-net-connection-refused, err-net-connection-timed-out]
status: draft
---

## What it means
Your OS has a route toward the target subnet, but either could not resolve the target's MAC address on your local LAN (ARP failed), or a router/host firewall actively replied with an ICMP `Host Unreachable` or `Admin Prohibited` rejection.

## Likely causes
1. The target machine is powered off, unplugged, or picked up a different DHCP IP address on your local network.
2. On RHEL, Fedora, or Rocky Linux targets, `firewalld` rejects blocked ports with ICMP `host-prohibited`, which clients report as `No route to host`.
3. Your host is on the wrong VLAN, Wi-Fi guest network (client isolation enabled), or disconnected from the VPN for that subnet.
4. A stale ARP entry or misconfigured subnet mask is routing the packet to the wrong neighbor.

## How to fix it

### 1. Check the exact outgoing route and interface selected
```bash
ip route get 192.168.1.50
```
> Shows which interface and gateway Linux uses to reach `192.168.1.50` (on macOS, run `route -n get 192.168.1.50`).

### 2. Test ICMP ping and check the ARP table
```bash
ping -c 3 192.168.1.50
ip neigh show 192.168.1.50
```
> If `ping` fails with `Destination Host Unreachable` and `ip neigh` shows `FAILED` or `INCOMPLETE`, the target is down or on a different IP. If `ping` succeeds while `curl`/`ssh` says `No route to host`, a firewall on the target is likely rejecting that port.

### 3. Inspect firewalld rules on RHEL/Fedora/Rocky targets
```bash
sudo firewall-cmd --list-services --list-ports
sudo firewall-cmd --add-port=8080/tcp --permanent && sudo firewall-cmd --reload
```
> Run on the target server to allow port `8080/tcp` cleanly (or check `sudo iptables -L -n -v` if the host uses raw `iptables`).

## Platform notes
- **macOS:** Use `arp -a` and `route -n get <ip>` instead of `ip neigh` and `ip route get`.
- **WSL 2:** WSL runs behind a virtual NAT switch; LAN devices with host firewalls or AP isolation can return `No route to host` even when reachable from Windows directly.

## Prevent it
- Assign static DHCP leases or local DNS names to LAN servers and VMs so IP changes do not break saved addresses.
- Document required inbound ports in your host firewall config (`firewalld` or `iptables`) when deploying new services.

## See also
- [ip](/command/ip)
- [route](/command/route)
- [ping](/command/ping)
- [arp](/command/arp)
- [firewall-cmd](/command/firewall-cmd)
- [iptables](/command/iptables)
