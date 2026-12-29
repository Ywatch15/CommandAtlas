---
slug: err-net-temporary-failure-in-name-resolution
title: "Temporary failure in name resolution"
tool: ping
category: networking
platforms: [unix]
difficulty: beginner
signatures:
- "Temporary failure in name resolution"
- "ping: <x>: Temporary failure in name resolution"
- "getaddrinfo() thread failed to start"
alsoSeenAs:
- linux ping temporary failure in name resolution
- ubuntu wsl temporary failure in name resolution
- apt update temporary failure in name resolution
- dns stopped working after reboot linux
commands: [dig, nslookup, ping, nmcli, ip]
relatedTasks: [how-lookup-dns-records, how-lookup-dns-records-for-domain, how-check-arp-table-and-mac-addresses-on-lan]
relatedErrors: [err-net-could-not-resolve-host, err-net-network-is-unreachable, err-net-dns-nxdomain]
status: draft
---

## What it means
Your Linux DNS resolver returned a temporary failure (`EAI_AGAIN`)—meaning the system could not reach any configured DNS server or received a `SERVFAIL` response instead of a definitive answer.

## Likely causes
1. The system has no working internet route or the Wi-Fi/Ethernet interface lost its DHCP lease.
2. `/etc/resolv.conf` is empty, corrupted, or points to an unreachable DNS server (common on WSL 2 after VPN changes or Docker restarts).
3. `systemd-resolved` is stopped or misconfigured on Ubuntu/Debian/Fedora systems.
4. A firewall is blocking outbound UDP/TCP port `53` to your DNS resolver.

## How to fix it

### 1. Test raw IP connectivity first (bypassing DNS)
```bash
ping -c 3 1.1.1.1
```
> If `ping 1.1.1.1` succeeds while domain names fail, the problem is strictly DNS. If `1.1.1.1` fails too, fix your network interface or default gateway first (`ip route`).

### 2. Inspect /etc/resolv.conf and systemd-resolved status
```bash
cat /etc/resolv.conf
resolvectl status
```
> Confirms which nameservers are configured and whether `systemd-resolved` is active (on non-systemd distros, inspect `nmcli dev show | grep 'IP4.DNS'`).

### 3. Test querying a known public DNS server directly
```bash
dig +short @1.1.1.1 example.com
```
> If `@1.1.1.1` returns an IP while plain `dig example.com` fails, your default local nameserver is broken or unreachable.

### 4. Restart systemd-resolved (or NetworkManager)
```bash
sudo systemctl restart systemd-resolved
```
> Refreshes the local stub resolver cleanly (re-verify with `dig +short example.com`). On NetworkManager systems without `systemd-resolved`, use `sudo systemctl restart NetworkManager`.

## Platform notes
- **WSL 2:** If `/etc/resolv.conf` keeps breaking across VPN reconnects, disable auto-generation in `/etc/wsl.conf` (`[network]\ngenerateResolvConf = false`) and set a reliable `nameserver 1.1.1.1` in `/etc/resolv.conf` after removing the symlink.

## Prevent it
- Configure a secondary fallback DNS server alongside your primary resolver so a single DNS outage does not stall name resolution.

## See also
- [dig](/command/dig)
- [nslookup](/command/nslookup)
- [ping](/command/ping)
- [nmcli](/command/nmcli)
- [ip](/command/ip)
