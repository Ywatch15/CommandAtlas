---
slug: err-net-could-not-resolve-host
title: "curl: (6) Could not resolve host: <x>"
tool: curl
category: networking
platforms: [any]
difficulty: beginner
signatures:
- "curl: (6) Could not resolve host: <x>"
- "Could not resolve host: <x>"
alsoSeenAs:
- curl 6 could not resolve host
- curl cannot resolve domain name
- docker or script curl could not resolve host
- typo or dns failure in curl request
commands: [curl, dig, nslookup, host, ping, nmcli]
relatedTasks: [how-lookup-dns-records, how-lookup-dns-records-for-domain, how-test-network-and-port-connectivity]
relatedErrors: [err-net-temporary-failure-in-name-resolution, err-net-dns-nxdomain]
status: draft
---

## What it means
DNS failed to translate the hostname into an IP address before `curl` could even open a TCP connection. Either the domain name is misspelled, lacks a DNS record, or your machine/container cannot reach a working DNS resolver.

## Likely causes
1. There is a typo in the hostname or URL (for example, missing a slash after `https:` or passing `http://my api.com` with an unencoded space).
2. Your machine is offline, disconnected from the corporate VPN that resolves internal domains, or has a broken DNS server configured.
3. The domain is newly created or has no `A`/`AAAA` record yet.
4. Inside a Docker container or WSL 2, `/etc/resolv.conf` points to an unreachable nameserver.

## How to fix it

### 1. Query the domain directly with dig or nslookup
```bash
dig +short example.com
```
> Prints the resolved IP address if DNS works, or empty output if no record exists. Test against a public resolver too (`dig +short @1.1.1.1 example.com`) to tell a local DNS failure apart from a missing domain record.

### 2. Inspect which DNS servers your system is using
```bash
nmcli dev show | grep 'IP4.DNS'
```
> Prints your active DNS servers on NetworkManager-based Linux systems (or inspect `cat /etc/resolv.conf`).

### 3. Test the hostname explicitly in curl if URL syntax is tricky
```bash
curl -v https://example.com/
```
> Shows the exact parsed host line (`Trying ...` vs `Could not resolve host: ...`) so stray spaces or typos stand out immediately.

### 4. Reconnect VPN or fix DNS configuration
```bash
nslookup internal.company.local 1.1.1.1
```
> Private corporate domains fail on public DNS (`1.1.1.1`) and succeed only when connected to your office network or VPN.

## Platform notes
- **PowerShell and cmd:** Use `Resolve-DnsName example.com` in PowerShell (or `nslookup example.com` in `cmd`) and check active DNS servers with `Get-DnsClientServerAddress`.
- **macOS:** Check configured resolvers with `scutil --dns | grep 'nameserver\['` and flush DNS cache if stale with `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`.

## Prevent it
- Always quote URLs containing query parameters or special characters in shell commands and scripts.
- Verify internal DNS domains are added to split-DNS/VPN configurations before automating requests against them.

## See also
- [curl](/command/curl)
- [dig](/command/dig)
- [nslookup](/command/nslookup)
- [host](/command/host)
- [nmcli](/command/nmcli)
