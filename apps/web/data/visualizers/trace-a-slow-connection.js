export const traceASlowConnection = {
  engine: 'topology',
  slug: 'trace-a-slow-connection',
  title: 'Trace a Slow or Flaky Connection',
  subtitle:
    'Separate bad local cables, ISP router congestion, and remote server latency hop by hop.',
  category: 'networking',
  zones: [
    { id: 'nic', title: 'Local NIC & Cable' },
    { id: 'isp', title: 'Gateway & ISP Hops' },
    { id: 'dest', title: 'Target Server' },
  ],
  nodes: [
    {
      id: 'local-nic',
      zoneId: 'nic',
      label: 'Ethernet NIC (ethtool)',
      port: '1000Mb/s Full Duplex',
      risk: 'safe',
      command:
        'sudo ethtool eth0 | grep -E "Speed|Duplex|Link detected" && sudo ethtool -S eth0 | grep -iE "err|drop|crc|miss"',
      output:
        '\tSpeed: 1000Mb/s\n\tDuplex: Full\n\tLink detected: yes\n     rx_crc_errors: 0\n     rx_missed_errors: 0\n     tx_dropped: 0',
      explanation:
        'Inspects physical-layer Ethernet link negotiation and hardware NIC error counters directly from the Linux driver.',
      whatToLookFor:
        'A gigabit port dropping to `Speed: 100Mb/s` or `Duplex: Half`, or climbing `rx_crc_errors`, proves a damaged Ethernet cable, bad wall jack, or failing switch port locally.',
    },
    {
      id: 'mtr-hops',
      zoneId: 'isp',
      label: 'Intermediate Hops (mtr)',
      port: 'Hop 1 -> Hop 8',
      risk: 'safe',
      command: 'mtr -r -c 30 -n 203.0.113.10',
      output:
        'HOST: workstation           Loss%   Snt   Last   Avg  Best  Wrst StDev\n  1.|-- 192.168.1.1          0.0%    30    1.1   1.2   0.9   2.1   0.3\n  2.|-- 100.64.0.1           0.0%    30    9.2   9.4   8.7  12.4   0.9\n  3.|-- 198.51.100.2         8.0%    30   64.8  64.2  58.1  92.3   8.4\n  4.|-- 203.0.113.10         8.0%    30   66.1  66.1  60.0  95.1   8.9',
      explanation:
        'Runs 30 continuous probe cycles across every router hop in report mode (`-r`) with numeric IPs (`-n`) to expose intermittent loss that static traces miss.',
      whatToLookFor:
        'Real packet loss starts at Hop 3 (`8.0%`) because it *persists* through the final destination (`8.0%`). Ignore isolated loss on a middle hop if the final hop shows `0.0%` (that is just router ICMP rate-limiting).',
    },
    {
      id: 'dest-ping',
      zoneId: 'dest',
      label: 'Baseline Latency (ping)',
      port: '203.0.113.10',
      risk: 'safe',
      command: 'ping -c 20 -i 0.5 203.0.113.10',
      output:
        '--- 203.0.113.10 ping statistics ---\n20 packets transmitted, 18 received, 10% packet loss, time 9712ms\nrtt min/avg/max/mdev = 18.210/41.520/129.440/28.615 ms',
      explanation:
        'Measures baseline round-trip time, jitter (`mdev`), and loss percentage across 20 rapid samples spaced 0.5 seconds apart.',
      whatToLookFor:
        'Compare against pinging your gateway (`192.168.1.1`): high `mdev` (28ms+) on the gateway points to local Wi-Fi interference, while clean gateway + high remote `mdev` points to WAN congestion.',
    },
  ],
  flows: [
    {
      id: 'flow-tcp-trace',
      from: 'Local Workstation',
      to: '203.0.113.10:443',
      protocol: 'TCP SYN Traceroute (-T -p 443)',
      label: 'Bypass Blocked UDP Traceroute With TCP 443',
      risk: 'safe',
      command: 'sudo traceroute -T -p 443 -n 203.0.113.10',
      output:
        'traceroute to 203.0.113.10 (203.0.113.10), 30 hops max, 60 byte packets\n 1  192.168.1.1   1.120 ms  1.084 ms  1.210 ms\n 2  100.64.0.1    8.812 ms  9.014 ms  8.745 ms\n 3  198.51.100.2 63.410 ms 64.920 ms 62.880 ms\n 4  203.0.113.10 65.412 ms 65.118 ms 65.901 ms',
      explanation:
        'Sends TCP SYN probes to port `443` instead of default UDP probes (on macOS: `sudo traceroute -P tcp -p 443 -n 203.0.113.10`) so firewalls pass the trace along the exact HTTPS route.',
      whatToLookFor:
        'A sudden jump in latency (e.g., `8.8 ms` -> `63.4 ms`) between two consecutive hops marks the exact peering or long-haul link adding delay.',
    },
  ],
};
