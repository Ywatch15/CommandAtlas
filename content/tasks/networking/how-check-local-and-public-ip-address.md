---
slug: how-check-local-and-public-ip-address
question: How do I find my computer's local IP address and its public internet IP address?
alsoAsked:
- find my local IP address in terminal
- check public WAN IP address from command line
- ip addr show linux local IP
- get local IP address in powershell
- check IP address in command prompt ipconfig
- what is my IP address on macos terminal
- difference between local IP and public IP
category: networking
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [ip, curl]
relatedTasks: [how-find-default-gateway-and-routing-table, how-test-if-website-or-server-is-reachable, how-download-file-or-test-api-with-curl]
status: draft
---

## Short answer
Inspect your network interface for your local LAN IP, and query an HTTPS echo endpoint with `curl` for your public internet IP.
- **Linux:** `ip -4 -br addr` and `curl -s https://ifconfig.me` (**macOS:** `ipconfig getifaddr en0`)
- **PowerShell:** `Get-NetIPAddress -AddressFamily IPv4` and `curl.exe -s https://ifconfig.me`
- **Command Prompt:** `ipconfig | findstr /i "IPv4"` and `curl -s https://ifconfig.me`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print your local IPv4 address(es) on Linux:
   ```bash
   ip -4 -br addr
   ```
   > Shows one compact line per interface such as `lo UNKNOWN 127.0.0.1/8` and `wlan0 UP 192.168.1.42/24`.
2. Print your active Wi-Fi or Ethernet local IPv4 address on macOS (macOS does not include Linux `ip`):
   ```bash
   ipconfig getifaddr en0
   ```
   > Prints the IPv4 address assigned to `en0` (try `en1` if using a secondary adapter, or run `ifconfig | grep "inet "`).
3. Check your public internet IP address as seen by external websites:
   ```bash
   curl -s https://ifconfig.me && echo
   ```
   > Prints your public IP address (add `-4` to force IPv4 if your ISP uses dual-stack IPv6).
#### Variations
- Show both IPv4 and IPv6 addresses with color on Linux: `ip -br -c addr`
- Alternative public IP endpoints (plain text): `curl -s4 https://icanhazip.com`
#### Gotchas
- `127.0.0.1` (`lo` loopback) always refers only to your own computer—use the `192.168.x.x`, `10.x.x.x` or `172.16.x.x` address on your active interface when connecting from another device on your LAN.

### Windows PowerShell
#### Steps
1. List your active non-loopback local IPv4 addresses:
   ```powershell
   Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -ne '127.0.0.1' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object InterfaceAlias, IPAddress, PrefixLength
   ```
   > Prints each active adapter name (`Wi-Fi`, `Ethernet`), its local IPv4 address and subnet prefix length.
2. Check your public internet IP address:
   ```powershell
   curl.exe -s https://ifconfig.me
   ```
   > Prints your public WAN IP address (or use `(Invoke-RestMethod https://api.ipify.org)`).
#### Gotchas
- In Windows PowerShell 5.1, plain `curl` is an alias for `Invoke-WebRequest`; call `curl.exe` explicitly when using standard `curl` flags.

### Windows Command Prompt (cmd)
#### Steps
1. Display local IPv4 addresses across all network adapters:
   ```bat
   ipconfig | findstr /i "adapter IPv4"
   ```
   > Lists each adapter header alongside its `IPv4 Address` line.
2. Check your public internet IP address:
   ```bat
   curl -s https://ifconfig.me
   ```
   > Outputs your public IP using Windows' built-in `curl.exe`.
#### Gotchas
- `ipconfig /all` adds MAC addresses, DHCP leases and DNS servers if you need full adapter details.

## How it works
Your computer's OS only knows the private IP addresses assigned directly to its local network interfaces (`ip`, `ipconfig`, `Get-NetIPAddress`). Because home routers and cloud VPCs translate outbound traffic through NAT, finding your public IP requires asking an external internet server what source IP your request arrived from.

## Common mistakes
- **Any platform:** Sharing `127.0.0.1` or `192.168.1.42` with someone outside your local network expecting them to connect; private LAN addresses are not routable over the public internet.
- **Linux and macOS:** Running `ip addr` on macOS and getting `command not found`; use `ipconfig getifaddr en0` or `ifconfig` on macOS.

## See also
- [ip](/command/ip)
- [curl](/command/curl)
- [Traffic is going to the wrong network—how do I inspect my default gateway and active routing table?](/how/how-find-default-gateway-and-routing-table)
- [How do I check if a website or remote computer is reachable and measure response time?](/how/how-test-if-website-or-server-is-reachable)
