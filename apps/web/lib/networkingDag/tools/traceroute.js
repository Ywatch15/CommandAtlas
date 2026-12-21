export const meta = {
  name: 'traceroute',
  title: 'Trace the path to a host',
  categories: ['Reachability', 'Routing & Path'],
  summary:
    'Reveals each router en route by sending probes with TTL 1, 2, 3… and listening for ICMP Time Exceeded.',
  examples: [
    {
      cmd: 'traceroute example.com',
      desc: 'Default UDP probes to high ports.',
      focus: ['cli', 'probes', 'r1', 'r2', 'r3', 'dest', 'icmp', 'out'],
    },
    {
      cmd: 'traceroute -I example.com',
      desc: 'Use ICMP Echo probes instead.',
      focus: ['cli', 'probes', 'dest', 'icmp'],
    },
    {
      cmd: 'traceroute -T -p 443 example.com',
      desc: 'TCP SYN to 443 to pass firewalls.',
      focus: ['cli', 'probes', 'dest'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'traceroute host',
      kind: 'cmd',
      desc: 'Sends 3 probes per hop, up to 30 hops.',
    },
    {
      id: 'probes',
      label: 'Probes TTL = 1…N',
      kind: 'net',
      desc: 'UDP to port 33434+, ICMP (-I) or TCP SYN (-T).',
    },
    {
      id: 'r1',
      label: 'Router 1 (TTL→0)',
      kind: 'remote',
      desc: 'Drops the packet and sends ICMP Time Exceeded.',
    },
    { id: 'r2', label: 'Router 2 (TTL→0)', kind: 'remote', desc: 'Same, one hop further.' },
    { id: 'r3', label: 'Router 3 (TTL→0)', kind: 'remote', desc: 'Same, and so on.' },
    {
      id: 'dest',
      label: 'Destination',
      kind: 'remote',
      desc: 'Replies Port Unreachable (UDP) or Echo Reply (ICMP).',
    },
    {
      id: 'icmp',
      label: 'ICMP responses',
      kind: 'net',
      desc: 'The source IP of each reply identifies the hop.',
    },
    {
      id: 'out',
      label: 'Hop list + RTTs',
      kind: 'out',
      desc: '1  192.168.1.1  0.9 ms  0.8 ms  0.9 ms …',
    },
  ],
  edges: [
    ['cli', 'probes'],
    ['probes', 'r1', 'TTL=1'],
    ['r1', 'r2', 'TTL=2'],
    ['r2', 'r3', 'TTL=3'],
    ['r3', 'dest', 'TTL=N'],
    ['r1', 'icmp', 'Time Exceeded'],
    ['r2', 'icmp', 'Time Exceeded'],
    ['r3', 'icmp', 'Time Exceeded'],
    ['dest', 'icmp', 'Unreachable'],
    ['icmp', 'out'],
  ],
};
