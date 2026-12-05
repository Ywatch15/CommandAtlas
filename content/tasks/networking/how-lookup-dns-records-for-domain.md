---
slug: how-lookup-dns-records-for-domain
question: How do I look up A, CNAME, MX, or TXT DNS records for a domain and check if changes have propagated?
alsoAsked:
- check DNS records for domain from terminal
- dig command A MX TXT CNAME examples
- check if DNS propagation finished 8.8.8.8 1.1.1.1
- lookup DNS records in powershell Resolve-DnsName
- nslookup MX and TXT records in command prompt cmd
- reverse DNS lookup from IP address
- check SPF or DKIM TXT record terminal
category: networking
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [dig, nslookup]
relatedTasks: [how-flush-local-dns-cache, how-override-domain-ip-locally-with-hosts-file, how-test-if-website-or-server-is-reachable]
status: draft
---

## Short answer
Query the specific record type (`A`, `AAAA`, `CNAME`, `MX`, `TXT`) and target a public resolver like `1.1.1.1` or `8.8.8.8` to bypass your local DNS cache.
- **Linux and macOS:** `dig @1.1.1.1 example.com MX +noall +answer`
- **PowerShell:** `Resolve-DnsName -Name example.com -Type MX -Server 1.1.1.1`
- **Command Prompt:** `nslookup -type=MX example.com 1.1.1.1`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Look up a concise `A` record using `dig`:
   ```bash
   dig +short example.com A
   ```
   > Prints only the resolved IPv4 address(es) for `example.com`.
2. Query `MX`, `TXT` or `CNAME` records against a public resolver (`1.1.1.1` or `8.8.8.8`) to see live values and remaining TTL seconds:
   ```bash
   dig @1.1.1.1 example.com TXT +noall +answer
   ```
   > Shows the domain, TTL, record type (`TXT`) and record value returned by Cloudflare `1.1.1.1`.
3. Look up the domain's authoritative nameservers to verify your DNS provider published your edit immediately:
   ```bash
   dig +short example.com NS
   ```
   > Lists the authoritative nameservers; query one directly with `dig @<nameserver> example.com A +noall +answer`.
#### Variations
- Reverse DNS (`PTR`) lookup from an IP address: `dig -x 8.8.8.8 +short`
- Fallback when `dig` is not installed on minimal Linux systems: `nslookup -type=MX example.com 1.1.1.1`
#### Gotchas
- On minimal Linux installs without `dig`, install `dnsutils` (Debian/Ubuntu) or `bind-utils` (RHEL/Fedora), or use `nslookup`.

### Windows PowerShell
#### Steps
1. Query a specific DNS record type against a public resolver (`1.1.1.1`) using `Resolve-DnsName`:
   ```powershell
   Resolve-DnsName -Name example.com -Type MX -Server 1.1.1.1
   ```
   > Prints `Name`, `Type`, `TTL`, `Section`, `NameExchange` and `Preference` directly from `1.1.1.1`.
2. Query `TXT` records (such as SPF or verification records) cleanly:
   ```powershell
   Resolve-DnsName -Name example.com -Type TXT -Server 8.8.8.8 | Select-Object Name, TTL, Strings
   ```
   > Displays all `TXT` string values without truncating them.
#### Variations
- Perform a reverse DNS (`PTR`) lookup on an IP address: `Resolve-DnsName -Name 8.8.8.8 -Type PTR`
#### Gotchas
- Pass `-DnsOnly` if you want `Resolve-DnsName` to skip your local Windows `hosts` file and query DNS strictly.

### Windows Command Prompt (cmd)
#### Steps
1. Look up `A`, `CNAME`, `MX` or `TXT` records using built-in `nslookup`:
   ```bat
   nslookup -type=MX example.com 1.1.1.1
   ```
   > Queries `1.1.1.1` directly for `example.com`'s mail exchanger records and prints them cleanly.
2. Check `TXT` records against Google's public resolver (`8.8.8.8`):
   ```bat
   nslookup -type=TXT example.com 8.8.8.8
   ```
   > Displays all `TXT` records returned by `8.8.8.8`.
#### Gotchas
- `nslookup` prints `Non-authoritative answer:` whenever it queries a recursive resolver like `1.1.1.1` or `8.8.8.8`—that is normal and not an error.

## How it works
DNS lookup tools send UDP/TCP DNS queries directly to either your OS-configured recursive resolver or the specific server you name (`@1.1.1.1` / `-Server 1.1.1.1`). Comparing your domain's authoritative nameserver against public resolvers tells you whether a delay is due to unapplied edits or stale TTL caching.

## Common mistakes
- **Any platform:** Querying `ANY` (`dig example.com ANY` or `-Type ANY`) expecting all record types at once; modern DNS providers refuse or minimize `ANY` responses under RFC 8482—always query `A`, `AAAA`, `CNAME`, `MX`, `TXT` and `NS` explicitly.
- **Any platform:** Checking DNS propagation without specifying `@1.1.1.1` or `@8.8.8.8`, which only reads your local router or ISP cache.

## See also
- [dig](/command/dig)
- [nslookup](/command/nslookup)
- [A website moved to a new IP but my computer still hits the old one—how do I clear my local DNS cache?](/how/how-flush-local-dns-cache)
- [How do I point a domain name to a specific IP address locally for testing without changing real DNS?](/how/how-override-domain-ip-locally-with-hosts-file)
