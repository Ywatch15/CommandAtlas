export const captureAndInspectTraffic = {
  engine: 'topology',
  slug: 'capture-and-inspect-traffic',
  title: 'Capture and Inspect Network Traffic',
  subtitle:
    'Correlate wire-level TCP flags in tcpdump back to the exact interface and owning local PID.',
  category: 'networking',
  zones: [
    { id: 'proc', title: 'Local Process & Socket' },
    { id: 'nic', title: 'Kernel NIC Tap (tcpdump)' },
    { id: 'remote', title: 'Remote Peer (203.0.113.10)' },
  ],
  nodes: [
    {
      id: 'ss-pid',
      zoneId: 'proc',
      label: 'Socket Owner (ss -tnp)',
      port: '192.168.1.42:54312 (curl)',
      risk: 'safe',
      command: "sudo ss -tnp 'dport = :443 or sport = :443'",
      output:
        'State   Recv-Q  Send-Q  Local Address:Port    Peer Address:Port   Process\nESTAB   0       0       192.168.1.42:54312    203.0.113.10:443    users:(("curl",pid=22140,fd=5))',
      explanation:
        '`tcpdump` operates at the network packet layer and has zero PID visibility. Match the local ephemeral port (`54312`) in `ss -tnp` to identify the owning program.',
      whatToLookFor:
        'Check `Send-Q` / `Recv-Q`: sustained non-zero `Send-Q` means the remote peer or network is stalling ACKs; non-zero `Recv-Q` means your local app is too slow reading data.',
    },
    {
      id: 'ip-iface',
      zoneId: 'nic',
      label: 'Active Interface (ip addr)',
      port: 'eth0 (192.168.1.42/24)',
      risk: 'safe',
      command: 'ip -4 -br addr',
      output:
        'lo               UNKNOWN        127.0.0.1/8\neth0             UP             192.168.1.42/24\ndocker0          DOWN           172.17.0.1/16',
      explanation:
        'Identifies the exact interface carrying target traffic before starting a capture (use `-i lo` for `127.0.0.1` loopback traffic, or `-i any` across all interfaces).',
      whatToLookFor:
        'Capturing on `eth0` misses `127.0.0.1` traffic completely—always confirm which interface holds the source IP from `ip route get <target>`.',
    },
    {
      id: 'tcpdump-pcap',
      zoneId: 'nic',
      label: 'Packet Capture Filter',
      port: 'BPF: tcp port 443',
      risk: 'caution',
      command: "sudo tcpdump -i eth0 -nn -c 50 'tcp port 443 and host 203.0.113.10'",
      output:
        '22:18:01.102114 IP 192.168.1.42.54312 > 203.0.113.10.443: Flags [S], seq 1001, win 64240, length 0\n22:18:01.119480 IP 203.0.113.10.443 > 192.168.1.42.54312: Flags [S.], seq 8420, ack 1002, win 65160, length 0\n22:18:01.119512 IP 192.168.1.42.54312 > 203.0.113.10.443: Flags [.], ack 1, win 502, length 0',
      explanation:
        'Caps output at 50 packets (`-c 50`), skips slow DNS/service lookups (`-nn`), and applies a narrow BPF filter so you never flood your terminal or capture your own SSH session.',
      whatToLookFor:
        'Healthy 3-way handshake is `[S]` -> `[S.]` -> `[.]`. Repeated `[S]` with no `[S.]` = firewall drop; `[R]` immediately after `[S]` = port closed (`Connection refused`).',
    },
    {
      id: 'peer-host',
      zoneId: 'remote',
      label: 'Save PCAP for Offline Analysis',
      port: '/tmp/capture.pcap',
      risk: 'safe',
      command:
        "sudo tcpdump -i eth0 -nn -w /tmp/capture.pcap -c 200 'tcp port 443 and host 203.0.113.10'",
      output:
        'tcpdump: listening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n200 packets captured\n200 packets received by filter\n0 packets dropped by kernel',
      explanation:
        'Writes full raw frames to `/tmp/capture.pcap` (`-w`) so you can download and inspect TLS SNI, retransmissions, or HTTP headers cleanly in Wireshark.',
      whatToLookFor:
        'Confirm `0 packets dropped by kernel` at the bottom—if drops occur under heavy load, tighten your BPF filter or add `-B 4096` to enlarge the capture buffer.',
    },
  ],
  flows: [
    {
      id: 'flow-tcp-flags',
      from: '192.168.1.42:54312',
      to: '203.0.113.10:443',
      protocol: '[S] -> [S.] -> [.] / [R]',
      label: 'Read Saved PCAP & Decode TCP Flags',
      risk: 'safe',
      command: 'tcpdump -nn -r /tmp/capture.pcap | head -n 15',
      output:
        '22:18:01.102 IP 192.168.1.42.54312 > 203.0.113.10.443: Flags [S], seq 1001\n22:18:01.119 IP 203.0.113.10.443 > 192.168.1.42.54312: Flags [S.], ack 1002\n22:18:01.412 IP 203.0.113.10.443 > 192.168.1.42.54312: Flags [R.], seq 1, ack 518',
      explanation:
        'Reads back `/tmp/capture.pcap` offline without root privileges so you can inspect timestamps and see which side sent a reset (`[R]`) or close (`[F.]`).',
      whatToLookFor:
        'Note the arrow direction on `[R.]`: `remote > local` means the server or middlebox killed the connection; `local > remote` means your own client timed out and reset it.',
    },
  ],
};
