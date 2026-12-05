---
slug: how-flush-local-dns-cache
question: A website moved to a new IP but my computer still hits the old one—how do I clear my local DNS cache?
alsoAsked:
- flush dns cache linux resolvectl
- clear dns cache windows ipconfig /flushdns
- clear dns cache powershell
- stale dns entry hitting old ip
- flush dns cache macos dscacheutil
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [resolvectl]
relatedTasks: [how-override-domain-ip-locally-with-hosts-file, how-check-arp-table-and-mac-addresses-on-lan]
status: draft
---

## Short answer
Flush the local DNS resolver cache on your platform so new lookups query updated DNS records.
- **Linux and macOS:** `resolvectl flush-caches` (on `systemd-resolved` Linux systems; `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder` on macOS)
- **PowerShell:** `Clear-DnsClientCache`
- **Command Prompt:** `ipconfig /flushdns`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Flush the `systemd-resolved` DNS cache on Linux:
   ```bash
   resolvectl flush-caches
   ```
   > Clears cached DNS records in `systemd-resolved` and exits with status `0` (may require `sudo` depending on policy/version).
2. View resolver statistics or verify lookup resolution:
   ```bash
   resolvectl statistics
   ```
   > Displays DNS cache hit/miss counts and resolver transaction statistics.
#### Variations
- On macOS, flush the DNS cache and restart `mDNSResponder`: `sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder`
- Note that systems using `dnsmasq`, `nscd`, or direct upstream resolvers without `systemd-resolved` may cache DNS at another layer.
#### Gotchas
- `resolvectl` applies to systems running `systemd-resolved`; distributions or containers without `systemd-resolved` will report that the service is not running.

### Windows PowerShell
#### Steps
1. Clear the Windows DNS client cache:
   ```powershell
   Clear-DnsClientCache
   ```
   > Flushes cached DNS entries from the Windows DNS Client resolver service.
2. Test name resolution to confirm the new address:
   ```powershell
   Resolve-DnsName -Name "example.com"
   ```
   > Queries and displays current DNS records for `example.com`.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Clear-DnsClientCache` and `Resolve-DnsName` are Windows `DnsClient` cmdlets.
- Inspect cached entries before flushing: `Get-DnsClientCache`
#### Gotchas
- Open browser tabs or keep-alive connections can hold existing connections or browser-level DNS caches even after clearing the OS DNS cache.

### Windows Command Prompt (cmd)
#### Steps
1. Flush the Windows DNS resolver cache:
   ```bat
   ipconfig /flushdns
   ```
   > Prints `Windows IP Configuration` and `Successfully flushed the DNS Resolver Cache.`
2. Verify current resolution with `nslookup` or `ping`:
   ```bat
   nslookup example.com
   ```
   > Queries DNS and prints the resolved IP address(es) for `example.com`.
#### Variations
- Run `cmd` as administrator if the DNS Client service is restricted or needs restart (`net stop dnscache` / `net start dnscache`).
- Check active network configuration details with `ipconfig /all`.
#### Gotchas
- Upstream recursive DNS servers or DNS TTLs can still return older records until their TTL expires or you query an authoritative/updated resolver.

## How it works
Operating systems and resolver daemons cache recent DNS answers up to each record's Time-To-Live (TTL) to reduce latency and network queries. Flushing the local cache discards stored records so subsequent lookups fetch fresh responses.

## Common mistakes
- **Linux and macOS:** Running `resolvectl` on a host that does not use `systemd-resolved` (such as a minimal container or `dnsmasq` setup).
- **Windows:** Forgetting that open browsers or persistent connections may reuse cached resolutions or existing sockets until reopened.

## See also
- [resolvectl](/command/resolvectl)
- [How do I point a domain name to a specific IP address locally for testing without changing real DNS?](/how/how-override-domain-ip-locally-with-hosts-file)
