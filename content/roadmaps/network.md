---
title: Network Engineer
audience: professional
level: Intermediate
estimatedWeeks: 12
icon: network
summary: Routing, DNS, packet capture and connectivity debugging with CLI tools.
status: draft
outcomes:
  - You can inspect interfaces, IP addresses, ARP neighbors, and routing tables.
  - You can debug DNS resolution, latency, and packet loss across hops.
  - You can verify open TCP ports, TLS certificates, and HTTP responses.
  - You can configure host firewalls and capture live packets cleanly.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: ifaces
    title: Interfaces and IP addresses
    milestone: foundations
    minutes: 30
    requires: []
    summary: Inspect links, NIC state, and hostnames.
    why: Start network checks at the local interface.
    items:
      - type: command
        ref: ip
        title: ip
      - type: command
        ref: hostname
        title: hostname
      - type: command
        ref: ifconfig
        title: ifconfig
      - type: task
        ref: how-check-ip-address-and-interfaces
        title: check ip address and interfaces
  - id: dns-basics
    title: DNS lookups and records
    milestone: foundations
    minutes: 35
    requires: []
    summary: Query A, CNAME, MX, and authoritative servers.
    why: Half of all outages start with DNS.
    items:
      - type: command
        ref: dig
        title: dig
      - type: command
        ref: nslookup
        title: nslookup
      - type: command
        ref: host
        title: host
      - type: task
        ref: how-lookup-dns-records
        title: lookup dns records
      - type: workflow
        ref: diagnose-no-internet
        title: diagnose no internet
  - id: reachability
    title: Ping, routes and ARP
    milestone: foundations
    minutes: 35
    requires:
      - ifaces
    summary: Verify default gateways and local neighbors.
    why: Trace layer 2 and layer 3 before blaming apps.
    items:
      - type: command
        ref: ping
        title: ping
      - type: command
        ref: route
        title: route
      - type: command
        ref: arp
        title: arp
      - type: command
        ref: ethtool
        title: ethtool
  - id: hops-loss
    title: Traceroute and live MTR
    milestone: core
    minutes: 40
    requires:
      - reachability
    summary: Pinpoint which hop drops or delays packets.
    why: Latency spikes show clearly in hop-by-hop stats.
    items:
      - type: command
        ref: traceroute
        title: traceroute
      - type: command
        ref: mtr
        title: mtr
      - type: workflow
        ref: trace-a-slow-connection
        title: trace a slow connection
  - id: sockets
    title: Listening ports and sockets
    milestone: core
    minutes: 40
    requires:
      - ifaces
    summary: Find what owns every listening TCP/UDP port.
    why: Replace legacy netstat habits with modern ss.
    items:
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: netstat
        title: netstat
      - type: task
        ref: how-find-what-is-using-a-port
        title: find what is using a port
      - type: workflow
        ref: find-what-uses-a-port
        title: find what uses a port
  - id: tcp-probe
    title: Probe TCP ports directly
    milestone: core
    minutes: 35
    requires:
      - sockets
    summary: Test connectivity when ICMP ping is blocked.
    why: nc proves whether a service port actually accepts.
    items:
      - type: command
        ref: nc
        title: nc
      - type: command
        ref: nmap
        title: nmap
      - type: task
        ref: how-test-network-and-port-connectivity
        title: test network and port connectivity
  - id: http-debug
    title: HTTP requests and headers
    milestone: core
    minutes: 40
    requires:
      - dns-basics
    summary: Inspect status codes, redirects, and bodies.
    why: curl shows exact HTTP behavior without browser cache.
    items:
      - type: command
        ref: curl
        title: curl
      - type: command
        ref: wget
        title: wget
      - type: workflow
        ref: test-an-api-from-the-terminal
        title: test an api from the terminal
  - id: tls-certs
    title: TLS handshakes and certs
    milestone: practitioner
    minutes: 45
    requires:
      - http-debug
    summary: Verify SANs, issuers, and expiry dates.
    why: Expired or mismatched certs break APIs instantly.
    items:
      - type: command
        ref: openssl
        title: openssl
      - type: task
        ref: how-check-ssl-certificate-expiry
        title: check ssl certificate expiry
      - type: command
        ref: curl
        title: curl
  - id: wifi-nm
    title: NetworkManager and Wi-Fi
    milestone: practitioner
    minutes: 35
    requires:
      - ifaces
    summary: Inspect managed interfaces and wireless links.
    why: Headless servers rely on nmcli over desktop GUIs.
    items:
      - type: command
        ref: nmcli
        title: nmcli
      - type: command
        ref: iw
        title: iw
      - type: command
        ref: iwconfig
        title: iwconfig
  - id: fw-ufw
    title: Host firewalls with ufw
    milestone: practitioner
    minutes: 40
    requires:
      - sockets
    summary: Allow only required service ports cleanly.
    why: Default-deny firewalls reduce exposed surface.
    items:
      - type: command
        ref: ufw
        title: ufw
      - type: command
        ref: firewall-cmd
        title: firewall-cmd
      - type: task
        ref: how-check-and-open-firewall-ports
        title: check and open firewall ports
      - type: workflow
        ref: open-and-verify-a-firewall-port
        title: open and verify a firewall port
  - id: fw-iptables
    title: Low-level rules with iptables
    milestone: practitioner
    minutes: 50
    requires:
      - fw-ufw
    summary: Read NAT, filter chains, and packet counters.
    why: Higher-level firewalls compile down to netfilter.
    items:
      - type: command
        ref: iptables
        title: iptables
      - type: command
        ref: ufw
        title: ufw
      - type: command
        ref: ss
        title: ss
  - id: ssh-tunnels
    title: SSH port forwarding
    milestone: advanced
    minutes: 45
    requires:
      - tcp-probe
    summary: Tunnel private ports safely through bastions.
    why: Reach internal databases without public IPs.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: autossh
        title: autossh
      - type: task
        ref: how-create-ssh-port-forwarding-tunnel
        title: create ssh port forwarding tunnel
      - type: workflow
        ref: keep-an-ssh-tunnel-alive
        title: keep an ssh tunnel alive
  - id: pcap
    title: Capture traffic with tcpdump
    milestone: advanced
    minutes: 55
    requires:
      - hops-loss
    summary: Filter live packets by host and port.
    why: Packet captures settle protocol disputes fast.
    items:
      - type: command
        ref: tcpdump
        title: tcpdump
      - type: workflow
        ref: capture-and-inspect-traffic
        title: capture and inspect traffic
      - type: command
        ref: ss
        title: ss
  - id: whois-intel
    title: Domain registration lookups
    milestone: advanced
    minutes: 25
    requires:
      - dns-basics
    summary: Inspect ownership, registrars, and nameservers.
    why: Helpful when debugging delegated domain issues.
    items:
      - type: command
        ref: whois
        title: whois
      - type: command
        ref: dig
        title: dig
      - type: command
        ref: host
        title: host
---
