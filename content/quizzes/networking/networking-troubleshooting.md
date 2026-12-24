---
title: Networking troubleshooting quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which modern Linux command replaces `netstat` for listing listening TCP and UDP sockets with owning process info?
    options: ["ss -tulpn", "ip addr", "ping -c 4", "whois"]
    answer: 0
    explain: "`ss -tulpn` lists listening TCP/UDP ports numerically with process names. `ip addr` displays network interfaces and IP addresses, not open sockets."
    commandRef: ss
  - id: q2
    type: mcq
    prompt: Which command inspects HTTP response headers without printing the full body?
    options: ["curl -I https://example.com", "curl -O https://example.com", "dig example.com", "arp -a"]
    answer: 0
    explain: "`curl -I` sends a HEAD request and prints headers only. `-O` downloads the response body to a file instead."
    commandRef: curl
  - id: q3
    type: mcq
    prompt: Which command queries DNS records and shows full answer/authority sections for troubleshooting?
    options: ["dig example.com", "ip route", "ping example.com", "ss -s"]
    answer: 0
    explain: "`dig` returns structured DNS query responses, TTLs, and queried server details. `ip route` prints local routing tables."
    commandRef: dig
  - id: q4
    type: mcq
    prompt: Which command checks whether a specific remote TCP port (`5432`) is reachable without using ICMP echo?
    options: ["nc -zv db.internal 5432", "ping -p 5432 db.internal", "arp db.internal", "hostname db.internal"]
    answer: 0
    explain: "`nc -zv` tests a TCP handshake to port `5432` and exits without sending payload data. `ping` tests ICMP reachability, not individual TCP ports."
    commandRef: nc
  - id: q5
    type: multi
    prompt: Which two commands show your local IP addresses and default gateway route on modern Linux?
    options:
      - "`ip addr show`"
      - "`ip route show`"
      - "`dig default`"
      - "`curl route`"
    answer: [0, 1]
    explain: "`ip addr` prints interface addresses and `ip route` prints the kernel routing table including the default gateway. `dig` queries DNS, not local routes."
    commandRef: ip
  - id: q6
    type: mcq
    prompt: Which command inspects a live remote server's TLS certificate chain and expiration dates?
    options: ["openssl s_client -connect example.com:443 -servername example.com", "ping -c 1 example.com", "whois example.com", "traceroute example.com"]
    answer: 0
    explain: "`openssl s_client` performs a TLS handshake with SNI and prints the certificate chain and verification code. `whois` shows domain registration info."
    commandRef: openssl
  - id: q7
    type: fix
    prompt: Which command is wrong when you want to send only 4 ICMP ping probes on Linux?
    options: ["ping -c 4 1.1.1.1", "ping -n 4 1.1.1.1", "ping -c4 1.1.1.1", "ping --count=4 1.1.1.1"]
    answer: 1
    explain: "On Linux, `-n` means numeric output only and does NOT stop after 4 packets (`-n 4` is Windows syntax). Use `-c 4` on Linux and macOS."
    commandRef: ping
  - id: q8
    type: mcq
    prompt: Which command combines `ping` and `traceroute` into a live per-hop latency and packet-loss report?
    options: ["mtr", "whois", "arp", "wget"]
    answer: 0
    explain: "`mtr` continuously probes every hop along the route to expose intermittent packet loss. `wget` downloads files over HTTP/HTTPS."
    commandRef: mtr
  - id: q9
    type: mcq
    prompt: Which command captures live packets passing through a network interface for inspection?
    options: ["tcpdump", "dig", "hostname", "route"]
    answer: 0
    explain: "`tcpdump` captures and decodes raw network packets in real time. `route` displays or modifies the kernel IP routing table."
    commandRef: tcpdump
  - id: q10
    type: mcq
    prompt: Which firewall command checks current allowed rules cleanly on Ubuntu systems?
    options: ["ufw status", "ss status", "nmcli status", "ping status"]
    answer: 0
    explain: "`ufw status` lists active Uncomplicated Firewall rules. `ss` shows sockets rather than firewall policy."
    commandRef: ufw
status: draft
---
