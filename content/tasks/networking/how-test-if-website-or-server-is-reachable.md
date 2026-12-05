---
slug: how-test-if-website-or-server-is-reachable
question: How do I check if a website or remote computer is reachable and measure response time?
alsoAsked:
- ping website or IP address to check connection
- measure network latency and packet loss with ping
- stop ping after 4 packets linux macos
- test network connection in powershell Test-Connection
- ping in command prompt cmd count flag
- why does ping time out when website loads in browser
- ping IPv4 vs IPv6 address
category: networking
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [ping]
relatedTasks: [how-test-if-specific-tcp-port-is-open, how-trace-network-hops-to-find-where-traffic-stops, how-lookup-dns-records-for-domain]
status: draft
---

## Short answer
Send a small batch of ICMP echo packets to check DNS resolution, round-trip latency and packet loss.
- **Linux and macOS:** `ping -c 4 <host>`
- **PowerShell:** `Test-Connection -ComputerName <host> -Count 4`
- **Command Prompt:** `ping -n 4 <host>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Send 4 ICMP echo requests to a domain or IP address:
   ```bash
   ping -c 4 example.com
   ```
   > Prints the resolved IP address, per-packet round-trip time (`time=... ms`), packet loss percentage and min/avg/max latency summary.
2. Force IPv4 explicitly if dual-stack IPv6 routing is failing:
   ```bash
   ping -4 -c 4 example.com
   ```
   > Tests IPv4 reachability on Linux (on macOS, `ping -c 4` is IPv4 by default and `ping6 -c 4` tests IPv6).
#### Variations
- Send packets continuously to monitor an intermittent drop (press `Ctrl+C` to stop and view summary): `ping example.com`
#### Gotchas
- On Linux and macOS, `ping` runs indefinitely until you press `Ctrl+C` unless you pass `-c <count>`.

### Windows PowerShell
#### Steps
1. Send 4 ICMP echo requests using `Test-Connection`:
   ```powershell
   Test-Connection -ComputerName example.com -Count 4
   ```
   > Displays Source, Destination, IPv4/IPv6 Address, BufferSize and ResponseTime (ms) for each ping.
2. Return a simple `True` or `False` boolean for scripts:
   ```powershell
   Test-Connection -ComputerName example.com -Count 2 -Quiet
   ```
   > Outputs `True` if at least one reply arrives, or `False` otherwise.
#### Gotchas
- PowerShell 7+ changed `Test-Connection` output formatting slightly compared to Windows PowerShell 5.1, though `-ComputerName`, `-Count` and `-Quiet` work on both.

### Windows Command Prompt (cmd)
#### Steps
1. Send 4 ICMP echo requests (Windows `ping` defaults to 4 packets, or set an explicit count with `-n`):
   ```bat
   ping -n 4 example.com
   ```
   > Prints each reply's `time=..ms` and `TTL`, followed by packet loss and min/max/avg latency.
2. Run a continuous ping while troubleshooting a flaky Wi-Fi or router link (`Ctrl+C` stops and prints stats):
   ```bat
   ping -t example.com
   ```
   > Keeps pinging until interrupted.
#### Variations
- Force IPv4 or IPv6 in Command Prompt: `ping -4 example.com` or `ping -6 example.com`
#### Gotchas
- Windows `ping` uses `-n` for packet count, not Unix `-c`.

## How it works
`ping` resolves the hostname via DNS (if given a domain), sends ICMP Echo Request packets to the target IP, and measures the time until each ICMP Echo Reply returns. Lost replies indicate packet drops, routing failures or a firewall filtering ICMP.

## Common mistakes
- **Any platform:** Concluding a server or website is offline because `ping` shows `100% packet loss`; many cloud VMs, load balancers and firewalls block ICMP while keeping TCP ports (`80`, `443`, `22`) open—always test the actual service port with `nc`, `curl` or `Test-NetConnection`.
- **Linux and macOS:** Forgetting `-c 4` inside a script, causing `ping` to hang forever.

## See also
- [ping](/command/ping)
- [Ping is blocked or succeeds, but my app cannot connect—how do I test if a specific TCP port is open?](/how/how-test-if-specific-tcp-port-is-open)
- [A connection times out halfway—how do I trace every router hop along the path to see where packets drop?](/how/how-trace-network-hops-to-find-where-traffic-stops)
- [How do I look up A, CNAME, MX, or TXT DNS records for a domain and check if changes have propagated?](/how/how-lookup-dns-records-for-domain)
