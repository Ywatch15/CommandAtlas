---
slug: how-override-domain-ip-locally-with-hosts-file
question: How do I point a domain name to a specific IP address locally for testing without changing real DNS?
alsoAsked:
- edit hosts file to map domain to ip
- point domain to localhost or test server locally
- /etc/hosts override dns linux macos
- edit windows hosts file powershell cmd
- local dns override without changing dns server
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ping]
relatedTasks: [how-flush-local-dns-cache, how-inspect-http-response-headers-and-redirects, how-check-arp-table-and-mac-addresses-on-lan]
status: draft
---

## Short answer
Add an `<ip-address> <hostname>` line to your OS `hosts` file and verify resolution with `ping`.
- **Linux and macOS:** `echo "127.0.0.1 staging.example.test" | sudo tee -a /etc/hosts`
- **PowerShell:** `Add-Content -Path "$env:SystemRoot\System32\drivers\etc\hosts" -Value "`n127.0.0.1 staging.example.test"` (run as Administrator)
- **Command Prompt:** `echo 127.0.0.1 staging.example.test>> %SystemRoot%\System32\drivers\etc\hosts` (run as Administrator)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Back up `/etc/hosts` and append the custom IP-to-domain mapping:
   ```bash
   sudo cp /etc/hosts /etc/hosts.bak && echo "127.0.0.1 staging.example.test" | sudo tee -a /etc/hosts
   ```
   > Creates `/etc/hosts.bak` and appends `127.0.0.1 staging.example.test` to `/etc/hosts`.
2. Verify that the domain now resolves to your overridden IP address:
   ```bash
   ping -c 1 staging.example.test
   ```
   > Sends 1 ICMP echo request and shows `PING staging.example.test (127.0.0.1)` in the output.
#### Variations
- Map multiple hostnames to the same IP on one line: `192.168.1.50 app.example.test api.example.test`
- Remove or comment out (`#`) the temporary line in `/etc/hosts` once testing finishes.
#### Gotchas
- `hosts` file entries map hostnames to IP addresses only—they cannot redirect ports or paths.

### Windows PowerShell
#### Steps
1. Back up the `hosts` file and append the override entry (run PowerShell as Administrator):
   ```powershell
   $hosts = "$env:SystemRoot\System32\drivers\etc\hosts"
   Copy-Item $hosts "$hosts.bak"
   Add-Content -Path $hosts -Value "`r`n127.0.0.1 staging.example.test"
   ```
   > Copies `hosts` to `hosts.bak` and appends `127.0.0.1 staging.example.test` on a new line.
2. Test resolution with `ping`:
   ```powershell
   ping -n 1 staging.example.test
   ```
   > Shows `Pinging staging.example.test [127.0.0.1]` to confirm the local override took effect.
#### Variations
- `pwsh` also runs on Linux and macOS, where the hosts file path is `/etc/hosts` instead of `$env:SystemRoot\System32\drivers\etc\hosts`.
- Inspect current non-comment lines in `hosts`: `Get-Content "$env:SystemRoot\System32\drivers\etc\hosts" | Where-Object { $_ -and $_ -notmatch '^\s*#' }`
#### Gotchas
- Editing `System32\drivers\etc\hosts` fails with an access denied error unless PowerShell is started as Administrator.

### Windows Command Prompt (cmd)
#### Steps
1. Back up the `hosts` file and append the mapping (run `cmd` as administrator):
   ```bat
   copy %SystemRoot%\System32\drivers\etc\hosts %SystemRoot%\System32\drivers\etc\hosts.bak && echo 127.0.0.1 staging.example.test>> %SystemRoot%\System32\drivers\etc\hosts
   ```
   > Backs up `hosts` and appends `127.0.0.1 staging.example.test` without a trailing space before `>>`.
2. Confirm resolution with `ping`:
   ```bat
   ping -n 1 staging.example.test
   ```
   > Displays `Pinging staging.example.test [127.0.0.1]`.
#### Variations
- Flush the resolver cache with `ipconfig /flushdns` if an application still uses an older cached lookup.
- View the active `hosts` file contents with `type %SystemRoot%\System32\drivers\etc\hosts`.
#### Gotchas
- Putting a space before `>>` in `cmd.exe` (`echo ... >> hosts`) writes a trailing space onto the hostname line, which can prevent exact hostname matching.

## How it works
System name resolution libraries (`nsswitch.conf` on Linux, Directory Services on macOS, and the Windows DNS Client service) check the local `hosts` file before querying external DNS servers, returning any matching IP address immediately.

## Common mistakes
- **Linux and macOS:** Forgetting to remove temporary `/etc/hosts` overrides after testing, causing confusion weeks later when production DNS changes are ignored locally.
- **Windows:** Using a proxy, VPN, or browser DNS-over-HTTPS (DoH) setting that bypasses the OS `hosts` file for browser traffic.

## See also
- [ping](/command/ping)
- [A website moved to a new IP but my computer still hits the old one—how do I clear my local DNS cache?](/how/how-flush-local-dns-cache)
- [How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?](/how/how-inspect-http-response-headers-and-redirects)
