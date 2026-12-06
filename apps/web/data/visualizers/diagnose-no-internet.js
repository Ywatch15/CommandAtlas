export const diagnoseNoInternet = {
  engine: 'decision-tree',
  slug: 'diagnose-no-internet',
  title: 'Diagnose "No Internet" Step by Step',
  subtitle: 'Walk bottom-up from NIC link to gateway, WAN routing, and DNS resolution.',
  category: 'networking',
  nodes: [
    {
      id: 'ip-check',
      level: 0,
      label: 'Check Link, IP & Default Route',
      sublabel: 'ip -4 -br addr && ip route',
      risk: 'safe',
      command: 'ip -4 -br addr && ip route show default',
      output:
        'lo               UNKNOWN        127.0.0.1/8\neth0             DOWN\nwlan0            UP             192.168.1.42/24\ndefault via 192.168.1.1 dev wlan0 proto dhcp src 192.168.1.42 metric 600',
      explanation:
        'Verify your interface is UP, holds a valid LAN IPv4 address (not 169.254.x.x link-local), and has a default gateway route before testing external hosts.',
      whatToLookFor:
        'Adapter state must be UP with an RFC1918 IP (192.168/10/172.16) and a "default via <gateway>" line. Missing default route = zero outbound internet.',
    },
    {
      id: 'ping-gateway',
      level: 1,
      parentId: 'ip-check',
      branchCondition: 'Adapter UP & Route Present',
      label: 'Ping Local Gateway',
      sublabel: 'ping -c 3 192.168.1.1',
      risk: 'safe',
      command: 'ping -c 3 192.168.1.1',
      output:
        'PING 192.168.1.1 (192.168.1.1) 56(84) bytes of data.\n64 bytes from 192.168.1.1: icmp_seq=1 ttl=64 time=1.21 ms\n64 bytes from 192.168.1.1: icmp_seq=2 ttl=64 time=1.84 ms\n64 bytes from 192.168.1.1: icmp_seq=3 ttl=64 time=1.52 ms\n--- 192.168.1.1 ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss',
      explanation:
        'Tests Layer 2/3 reachability to your router. If the gateway fails to reply, the fault is strictly local (Wi-Fi association, Ethernet cable, DHCP, or router).',
      whatToLookFor:
        '0% packet loss and sub-5ms latency confirms your local LAN link is healthy; "Destination Host Unreachable" points to a broken local link or ARP failure.',
    },
    {
      id: 'nmcli-fix',
      level: 1,
      parentId: 'ip-check',
      branchCondition: 'Interface DOWN / No IP',
      label: 'Inspect NetworkManager State',
      sublabel: 'nmcli general status',
      risk: 'caution',
      command: 'nmcli general status && nmcli device status',
      output:
        'STATE         CONNECTIVITY  WIFI-HW  WIFI     WWAN-HW  WWAN\ndisconnected  none          enabled  enabled  missing  enabled\nDEVICE  TYPE      STATE         CONNECTION\nwlan0   wifi      disconnected  --\neth0    ethernet  unavailable   --',
      explanation:
        'Check whether Wi-Fi is soft-blocked, a stale VPN profile is hijacking routes, or a connection profile needs nmcli connection up.',
      whatToLookFor:
        'WIFI = disabled means run nmcli radio wifi on; STATE = disconnected means activate a profile with nmcli connection up "<name>".',
    },
    {
      id: 'ping-wan',
      level: 2,
      parentId: 'ping-gateway',
      branchCondition: 'Gateway Replies',
      label: 'Ping Public IP (Bypass DNS)',
      sublabel: 'ping -c 3 1.1.1.1',
      risk: 'safe',
      command: 'ping -c 3 1.1.1.1',
      output:
        'PING 1.1.1.1 (1.1.1.1) 56(84) bytes of data.\n64 bytes from 1.1.1.1: icmp_seq=1 ttl=57 time=14.1 ms\n64 bytes from 1.1.1.1: icmp_seq=2 ttl=57 time=15.3 ms\n64 bytes from 1.1.1.1: icmp_seq=3 ttl=57 time=14.8 ms\n--- 1.1.1.1 ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss',
      explanation:
        'Pinging a raw public IP bypasses DNS entirely. Reaching 1.1.1.1 proves your router, NAT, and ISP routing are working.',
      whatToLookFor:
        '0% packet loss to 1.1.1.1 while browser URLs fail narrows the fault 100% to DNS resolution (or a local HTTP proxy).',
    },
    {
      id: 'dig-dns',
      level: 2,
      parentId: 'ping-gateway',
      branchCondition: '1.1.1.1 OK, Domains Fail',
      label: 'Compare Local vs Public DNS',
      sublabel: 'dig example.com vs @1.1.1.1',
      risk: 'safe',
      command: 'dig +short example.com A && dig @1.1.1.1 +short example.com A',
      output:
        ';; communications error to 127.0.0.53#53: timed out\n;; no servers could be reached\n93.184.215.14',
      explanation:
        'Queries your system resolver first, then Cloudflare 1.1.1.1 directly to confirm whether your configured DNS server is down.',
      whatToLookFor:
        'Timeout on the first query + valid IP (93.184.215.14) on @1.1.1.1 proves your local/ISP DNS server is broken—switch DNS to 1.1.1.1 or 8.8.8.8.',
    },
    {
      id: 'traceroute-drop',
      level: 2,
      parentId: 'nmcli-fix',
      branchCondition: 'Gateway OK, 1.1.1.1 Fails',
      label: 'Locate Upstream Drop Hop',
      sublabel: 'traceroute -n -m 15 1.1.1.1',
      risk: 'safe',
      command: 'traceroute -n -m 15 1.1.1.1',
      output:
        'traceroute to 1.1.1.1 (1.1.1.1), 15 hops max, 60 byte packets\n 1  192.168.1.1   1.421 ms  1.380 ms  1.512 ms\n 2  100.64.0.1    8.910 ms  9.144 ms  8.812 ms\n 3  * * *\n 4  * * *',
      explanation:
        'Maps each router hop outward using numeric IPs (-n) to show whether traffic stops at your router, your ISP CGNAT hop, or upstream.',
      whatToLookFor:
        'Stops right after hop 1 (192.168.1.1) = router WAN/modem down; stops after hop 2 (100.64.x.x) = ISP upstream outage.',
    },
  ],
};
