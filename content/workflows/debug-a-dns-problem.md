---
slug: debug-a-dns-problem
title: Debug a DNS Problem
category: networking
difficulty: intermediate
tags: [dns, dig, troubleshooting, networking, domains]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: dig
    note: Query the exact record type against both your local resolver and a public resolver to check TTLs and propagation.
  - command: nslookup
    note: Cross-check specific record types against an alternate resolver or verify basic resolution cleanly.
  - command: host
    note: Inspect the domain's authoritative nameservers and mail records in compact form.
  - command: whois
    note: Verify domain registration status, expiration date, and delegated nameservers at the registrar level.
relatedWorkflows: [diagnose-no-internet, test-an-api-from-the-terminal, trace-a-slow-connection]
status: draft
---

## Overview
When a website fails to resolve, points to an old IP after a migration, or stops receiving email, the break could sit in your local cache, your DNS provider's zone file, or an expired registrar delegation. This workflow compares local and public answers, checks authoritative records, and verifies domain registration status to pinpoint the exact layer. Targets Linux and macOS shells; requires `dnsutils`/`bind-utils` and `whois` packages on minimal Linux installs.

## Workflow Execution

### Step 1: Compare local and public DNS answers with `dig`
```bash
dig +noall +answer example.com A && dig @1.1.1.1 +noall +answer example.com A
```
Prints the resolved `A` record and remaining `TTL` seconds from your local resolver first, then directly from Cloudflare (`1.1.1.1`). Replace `A` with `AAAA`, `CNAME`, `MX`, or `TXT` for other record types.

Comparing both resolvers immediately tells you whether the problem is local caching (your resolver shows the old IP while `1.1.1.1` shows the new one) or upstream DNS (both show the wrong answer or `NXDOMAIN`). The `TTL` number also tells you how many seconds remain before stale caches expire.

### Step 2: Cross-check records with `nslookup`
```bash
nslookup -type=MX example.com 8.8.8.8
```
Queries Google Public DNS (`8.8.8.8`) for `example.com`'s mail exchanger records (or `-type=TXT` for SPF/DKIM verification records) and prints the server used alongside the returned records.

Checking a second independent public resolver (`8.8.8.8`) confirms whether a DNS update has propagated globally or is returning inconsistent answers across recursive providers.

### Step 3: Inspect authoritative nameservers with `host`
```bash
host -t NS example.com && host example.com a.iana-servers.net
```
Lists the domain's authoritative `NS` records first, then queries one of those authoritative nameservers directly (replace `a.iana-servers.net` with one returned for your domain).

Querying an authoritative nameserver bypasses *all* recursive caches. If the authoritative server still returns the old IP, the change was never published at your DNS provider; if it returns the new IP, you simply need to wait for the old TTL to expire.

### Step 4: Check registrar delegation and expiry with `whois`
```bash
whois example.com | grep -iE "Name Server|Expiry|Expiration|Status"
```
Displays the registrar-level `Name Server` delegation, domain expiration date, and EPP status codes (such as `clientHold` or `serverHold`, which suspend DNS resolution completely).

Checking `whois` last catches issues that DNS queries alone cannot explain—such as an expired domain, a registrar lock (`clientHold`), or mismatched nameservers pointing to an old DNS host.

## References
- [dig command reference](/command/dig)
- [nslookup command reference](/command/nslookup)
- [host command reference](/command/host)
- [whois command reference](/command/whois)
