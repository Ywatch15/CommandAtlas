---
slug: err-ssh-no-route-to-host
title: "ssh: connect to host <x> port <x>: No route to host"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "ssh: connect to host <x> port <x>: No route to host"
alsoSeenAs:
- ssh no route to host on local network
- ssh says no route to host to vm or raspberry pi
- cannot ssh into server no route to host
- firewalld blocking ssh no route to host
commands: [ssh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-connection-refused, err-ssh-connection-timed-out, err-ssh-could-not-resolve-hostname]
status: draft
---

## What it means
Your operating system either has no routing table path to reach the target IP, could not resolve the target's MAC address on your local subnet (ARP failed), or received an ICMP `Host Unreachable` / `Admin Prohibited` rejection from a router or host firewall.

## Likely causes
1. The remote host is powered off, disconnected from Wi-Fi/Ethernet, or received a different DHCP IP address on your LAN.
2. On RHEL, Fedora, or Rocky Linux targets, `firewalld` is rejecting port `22` with ICMP `host-prohibited` (which clients report as `No route to host`).
3. You are on the wrong subnet, VLAN, or disconnected from the VPN that routes to that private network.
4. A VirtualBox, VMware, or KVM guest is attached to an isolated network adapter with no host-only or bridged route.

## How to fix it

### 1. Check which interface and gateway your OS selects
```bash
ip route get 192.168.1.50
```
> Prints the chosen outgoing interface and gateway, or prints `RTNETLINK answers: Network is unreachable` if no route exists for that subnet (on macOS, run `route -n get 192.168.1.50`).

### 2. Test whether the host replies on the network at all
```bash
ping -c 3 192.168.1.50
```
> If `ping` fails with `Destination Host Unreachable`, the target is down, on a different IP, or unreachable over your current Wi-Fi/VPN. If `ping` succeeds while `ssh` prints `No route to host`, a firewall (`firewalld`) is actively rejecting port `22`.

### 3. Allow SSH in firewalld on RHEL/Fedora/Rocky servers
```bash
sudo firewall-cmd --list-services
sudo firewall-cmd --add-service=ssh --permanent && sudo firewall-cmd --reload
```
> Run on the target server (via local console) if `ssh` is missing from `--list-services`. Prints `success` and immediately stops rejecting port `22`.

## Platform notes
- **macOS:** Use `route -n get <ip>` instead of Linux `ip route get <ip>`.
- **PowerShell and cmd:** Check the route with `Find-NetRoute -RemoteIPAddress 192.168.1.50` in PowerShell (or `route print -4` in `cmd`). On Windows, `ssh` may report `Connection timed out` where Linux reports `No route to host` for dead LAN IPs.

## Prevent it
- Assign static DHCP leases or local DNS names to servers and VMs so their LAN IPs do not change after reboots.
- Verify VPN connection status before connecting to private `10.x.x.x` or `172.16.x.x` subnets.

## See also
- [ssh](/command/ssh)
