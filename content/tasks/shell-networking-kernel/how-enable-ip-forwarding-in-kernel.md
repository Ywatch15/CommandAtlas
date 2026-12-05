---
slug: how-enable-ip-forwarding-in-kernel
question: How do I check and enable IPv4/IPv6 packet forwarding in the kernel for a router, VPN, or container host?
alsoAsked:
- enable ip forwarding in linux kernel sysctl
- turn on net.ipv4.ip_forward permanently
- check ipv4 and ipv6 forwarding status
- enable packet forwarding for vpn or router
- sysctl net.ipv4.ip_forward=1
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [sysctl]
relatedTasks: [how-inspect-kernel-parameters-with-sysctl, how-change-kernel-parameter-temporarily-and-permanently, how-find-default-gateway-and-routing-table]
status: draft
---

## Short answer
Check `net.ipv4.ip_forward` and `net.ipv6.conf.all.forwarding` with `sysctl`, enable them live with `sudo sysctl -w`, and persist them in `/etc/sysctl.d/99-ip-forward.conf`.
- **Linux and macOS:** `sudo sysctl -w net.ipv4.ip_forward=1 net.ipv6.conf.all.forwarding=1`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check current IPv4 and IPv6 packet forwarding states:
   ```bash
   sysctl net.ipv4.ip_forward net.ipv6.conf.all.forwarding
   ```
   > Prints `0` (disabled) or `1` (enabled) for IPv4 and IPv6 forwarding.
2. Enable IPv4 and IPv6 packet forwarding immediately in memory:
   ```bash
   sudo sysctl -w net.ipv4.ip_forward=1 net.ipv6.conf.all.forwarding=1
   ```
   > Activates kernel routing between network interfaces immediately.
3. Persist both settings across reboots in `/etc/sysctl.d/`:
   ```bash
   printf 'net.ipv4.ip_forward=1\nnet.ipv6.conf.all.forwarding=1\n' | sudo tee /etc/sysctl.d/99-ip-forward.conf && sudo sysctl --system
   ```
   > Saves the forwarding configuration and reloads all `sysctl` configuration files.
#### Variations
- Enable IPv4 forwarding only when IPv6 routing is not used: `sudo sysctl -w net.ipv4.ip_forward=1`
- On macOS, enable packet forwarding with `sudo sysctl -w net.inet.ip.forwarding=1` and `sudo sysctl -w net.inet6.ip6.forwarding=1`.
#### Gotchas
- Windows has no `sysctl`; Windows IP forwarding is toggled per interface via `Set-NetIPInterface -Forwarding Enabled` in an elevated PowerShell session.

## How it works
By default, Linux hosts drop packets whose destination IP does not belong to a local interface. Setting `net.ipv4.ip_forward=1` and `net.ipv6.conf.all.forwarding=1` instructs the kernel network stack to look up next hops in the routing table and forward transit packets across interfaces.

## Common mistakes
- **Linux and macOS:** Enabling kernel IP forwarding without checking firewall `FORWARD` chain rules (`iptables`/`nftables` or `ufw`), which may still drop forwarded packets.
- **Linux and macOS:** Enabling IPv6 forwarding (`net.ipv6.conf.all.forwarding=1`) on a host relying on SLAAC router advertisements without checking `accept_ra` settings (`accept_ra=2`), which can drop the default IPv6 route.

## See also
- [sysctl](/command/sysctl)
- [How do I tune a live kernel parameter with sysctl and persist it across reboots safely?](/how/how-change-kernel-parameter-temporarily-and-permanently)
- [Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?](/how/how-find-default-gateway-and-routing-table)
