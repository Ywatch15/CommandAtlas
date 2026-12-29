---
slug: err-net-dns-nxdomain
title: "server can't find <x>: NXDOMAIN"
tool: nslookup
category: networking
platforms: [any]
difficulty: beginner
signatures:
- "server can't find <x>: NXDOMAIN"
- "** server can't find <x>: NXDOMAIN"
- "Host <x> not found: 3(NXDOMAIN)"
alsoSeenAs:
- nslookup server cant find nxdomain
- dig status nxdomain non-existent domain
- host not found 3 nxdomain
- domain does not exist dns nxdomain
commands: [nslookup, dig, host, whois]
relatedTasks: [how-lookup-dns-records, how-lookup-dns-records-for-domain, how-flush-local-dns-cache]
relatedErrors: [err-net-could-not-resolve-host, err-net-temporary-failure-in-name-resolution, err-net-ssl-cert-name-mismatch]
status: draft
---

## What it means
The DNS server responded definitively with `NXDOMAIN` ("Non-Existent Domain"), meaning the domain name or subdomain you queried does not exist in the DNS zone it searched.

## Likely causes
1. There is a typo in the domain name, subdomain, or top-level domain (`.com` vs `.co`).
2. The required `A`, `AAAA`, or `CNAME` record has not been created yet, or was deleted in your DNS provider.
3. You queried a private internal domain (such as `app.internal`) against a public DNS resolver (`8.8.8.8` or `1.1.1.1`) instead of your corporate/VPN DNS server.
4. The domain registration expired, or negative DNS caching is still holding an old `NXDOMAIN` result right after you created the record.

## How to fix it

### 1. Query with dig to confirm status, authority, and TTL
```bash
dig example.com
```
> Check the `status:` field (`NXDOMAIN`), the `ANSWER SECTION`, and the `AUTHORITY SECTION` (which shows the SOA record and negative-cache TTL).

### 2. Cross-check against a public DNS resolver
```bash
dig @1.1.1.1 example.com +short
```
> Rules out a stale local DNS cache or misconfigured router resolver. If `@1.1.1.1` still returns `NXDOMAIN`, the record is missing at the authoritative DNS server (or the domain is internal-only).

### 3. Verify domain registration and nameservers with whois
```bash
whois example.com | grep -iE 'Name Server|Status|Expiry'
```
> Confirms the domain is registered, not expired/`clientHold`, and delegated to the nameservers where you created your DNS records.

### 4. Check record spelling and wait for negative-cache TTL if newly added
```bash
host example.com
```
> Once the `A`/`CNAME` record exists at the authoritative nameserver and any prior negative-cache TTL expires, `host` prints `<domain> has address <ip>`.

## Platform notes
- **PowerShell and cmd:** Use `Resolve-DnsName example.com` in PowerShell (or `nslookup example.com 1.1.1.1` in `cmd`). Flush a stale Windows DNS cache with `ipconfig /flushdns`.
- **macOS:** Flush negative DNS cache entries with `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`.

## Prevent it
- Verify newly created DNS records directly against the authoritative nameserver before announcing or deploying services to them, so you do not trigger negative caching prematurely.

## See also
- [nslookup](/command/nslookup)
- [dig](/command/dig)
- [host](/command/host)
- [whois](/command/whois)
