---
slug: err-ssh-could-not-resolve-hostname
title: "ssh: Could not resolve hostname <x>: Name or service not known"
tool: ssh
category: ssh
platforms: [unix]
difficulty: beginner
signatures:
- "ssh: Could not resolve hostname <x>: Name or service not known"
- "ssh: Could not resolve hostname <x>: Temporary failure in name resolution"
- "ssh: Could not resolve hostname <x>: nodename nor servname provided, or not known"
alsoSeenAs:
- ssh cannot find hostname on linux or mac
- ssh name or service not known
- ssh nodename nor servname provided
- ssh config alias not working
- ssh temporary failure in name resolution
commands: [ssh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-could-not-resolve-hostname-windows, err-ssh-connection-timed-out, err-ssh-no-route-to-host]
status: draft
---

## What it means
Your SSH client asked the operating system to translate the hostname you typed into an IP address, and DNS (plus `/etc/hosts` and `~/.ssh/config`) returned no match. No network connection to the server was attempted.

## Likely causes
1. There is a typo in the hostname, domain name, or `~/.ssh/config` `Host` alias.
2. A `~/.ssh/config` block defines `Host mybox` without a valid `HostName` IP or domain.
3. Your machine is offline, your DNS resolver is unreachable, or a required VPN for internal domains is disconnected.
4. You accidentally passed an extra argument or swapped flag order so `ssh` treated a flag value as the hostname.

## How to fix it

### 1. Check how ssh resolves the host from ~/.ssh/config
```bash
ssh -G myserver | grep -E '^(hostname|user|port) '
```
> Prints the exact `hostname` SSH tries to resolve. If `hostname` is still `myserver` instead of an IP or FQDN, your `~/.ssh/config` alias did not match or lacks a `HostName` line.

### 2. Test DNS lookup directly
```bash
getent hosts server.example.com || dig +short server.example.com A
```
> Prints the resolved IP address if DNS works. Empty output or a timeout means the DNS record does not exist, your VPN is disconnected, or your local DNS server is down.

### 3. Test connecting directly by IP address
```bash
ssh user@203.0.113.10
```
> If connecting by IP succeeds while the domain fails, your network works and the problem is strictly DNS or a typo in the domain name.

## Platform notes
- **Linux:** Prints `Name or service not known` when DNS returns NXDOMAIN, or `Temporary failure in name resolution` when no DNS server is reachable.
- **macOS:** Prints `nodename nor servname provided, or not known` for the same lookup failure.
- **Windows:** Prints `No such host is known.` (covered separately in `err-ssh-could-not-resolve-hostname-windows`).

## Prevent it
- Define frequently used servers in `~/.ssh/config` with explicit `Host` and `HostName` lines so you do not retype long FQDNs.
- Verify new DNS `A`/`AAAA` records with `dig` before scripting SSH deployments against them.

## See also
- [ssh](/command/ssh)
