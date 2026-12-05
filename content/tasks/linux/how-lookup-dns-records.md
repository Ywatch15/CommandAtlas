---
slug: how-lookup-dns-records
question: How do I check A, CNAME, MX, or TXT DNS records for a domain and verify propagation?
alsoAsked:
  - check DNS records for a domain in linux terminal
  - dig command query A MX TXT CNAME records
  - check if DNS changes have propagated yet
  - query specific DNS server like 8.8.8.8 or 1.1.1.1
  - nslookup vs dig linux macos
  - reverse DNS lookup from IP address dig
  - check SPF or DKIM TXT record from command line
category: networking
difficulty: intermediate
platforms: [ unix ]
commands: [ dig, nslookup ]
relatedTasks: [ how-test-network-and-port-connectivity, how-check-ssl-certificate-expiry, how-inspect-socket-and-routing-path ]
status: draft
---

## Short answer
Run `dig +short <domain> <record-type>` for a clean answer, or query a public resolver directly with `dig @1.1.1.1 <domain> <record-type> +noall +answer` to check propagation and TTL.

```bash
dig @1.1.1.1 example.com MX +noall +answer
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Look up the IPv4 `A` record for a domain with concise output:
   ```bash
   dig +short example.com A
   ```
   > Prints only the resolved IPv4 address(es) (for example, `93.184.216.34`).

2. Query specific record types (`MX`, `TXT`, `CNAME`, or `AAAA`) together with their remaining TTL values:
   ```bash
   dig example.com TXT +noall +answer
   ```
   > Prints each matching record line showing domain name, TTL in seconds, class (`IN`), record type (`TXT`), and value.

3. Check propagation against external public resolvers (Cloudflare `1.1.1.1` and Google `8.8.8.8`) to bypass your local DNS cache:
   ```bash
   dig @1.1.1.1 example.com A +noall +answer && dig @8.8.8.8 example.com A +noall +answer
   ```
   > Shows the live answers returned by each public resolver so you can confirm whether new records have propagated globally.

4. Query the domain's authoritative nameserver directly to verify your DNS host published the change:
   ```bash
   dig +short example.com NS
   ```
   > Lists the domain's authoritative nameservers; pass one with `@<nameserver>` (for example, `dig @ns1.example-dns.com example.com A +noall +answer`) to inspect the source-of-truth record immediately.

#### Variations
- Use `nslookup` when `dig` is not installed (works on Linux, macOS, and Windows): `nslookup -type=MX example.com 8.8.8.8`
- Perform a reverse DNS (`PTR`) lookup from an IP address: `dig -x 8.8.8.8 +short`
- Trace full DNS delegation from root servers down to the authoritative nameserver: `dig +trace example.com A`
- Query a subdomain's `CNAME` chain clearly: `dig www.example.com CNAME +noall +answer`

## How it works
`dig` (Domain Information Groper) sends raw DNS queries over UDP (falling back to TCP for large responses) either to the resolvers listed in `/etc/resolv.conf` or to a custom server specified with `@<server>`. Comparing your authoritative nameserver against public recursive resolvers isolates whether a delay is due to unapplied DNS edits or stale TTL caching.

## Common mistakes
- **Linux and macOS:** Running `dig example.com ANY` expecting to see every record type for the domain; modern DNS providers (including Cloudflare) intentionally refuse or synthesize minimal `ANY` responses under RFC 8482, so query each needed type (`A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS`) explicitly.
- **Linux and macOS:** Checking propagation only with plain `dig example.com` without `@1.1.1.1` or `@8.8.8.8`, which only reads your local router or ISP cache and can hide an already-published record until the old TTL expires.
- **Linux and macOS:** Seeing `dig: command not found` on minimal Linux servers or containers; install `dnsutils` (Debian/Ubuntu) or `bind-utils` (RHEL/Fedora), or use `getent ahosts example.com` for basic OS hostname resolution.

## See also
- [dig](/command/dig)
- [nslookup](/command/nslookup)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [How do I inspect a website's TLS certificate and check when it expires from the command line?](/how/how-check-ssl-certificate-expiry)
