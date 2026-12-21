export const meta = {
  name: 'mtr',
  title: 'My traceroute: ping + traceroute combined',
  categories: ['Reachability', 'Routing & Path'],
  summary:
    'Continuously probes every hop on the path and aggregates loss and latency statistics per router.',
  examples: [
    {
      cmd: 'mtr example.com',
      desc: 'Live, updating per-hop table.',
      focus: ['cli', 'probe', 'h1', 'h2', 'h3', 'dest', 'stats', 'out'],
    },
    {
      cmd: 'mtr -rwc 50 example.com',
      desc: 'Report mode: 50 cycles, wide hostnames, then exit.',
      focus: ['cli', 'probe', 'stats', 'out'],
    },
    {
      cmd: 'mtr -T -P 443 example.com',
      desc: 'Use TCP SYN probes to port 443 to pass filters.',
      focus: ['cli', 'probe', 'h1', 'h2', 'h3', 'dest'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'mtr host',
      kind: 'cmd',
      desc: 'Resolves the target and starts the probe loop.',
    },
    {
      id: 'probe',
      label: 'Probe loop (TTL 1…N)',
      kind: 'kernel',
      desc: 'Sends ICMP/UDP/TCP packets with increasing TTL, repeatedly.',
    },
    {
      id: 'h1',
      label: 'Hop 1 · gateway',
      kind: 'remote',
      desc: 'Decrements TTL to 0 and returns ICMP Time Exceeded.',
    },
    { id: 'h2', label: 'Hop 2 · ISP edge', kind: 'remote', desc: 'Same, one hop further.' },
    {
      id: 'h3',
      label: 'Hop 3 · backbone',
      kind: 'remote',
      desc: 'Same, again. Some routers rate-limit ICMP.',
    },
    { id: 'dest', label: 'Destination', kind: 'remote', desc: 'Replies with Echo Reply.' },
    {
      id: 'stats',
      label: 'Loss · Last · Avg · Best · Wrst',
      kind: 'net',
      desc: 'Per-hop aggregation, plus StDev and jitter.',
    },
    { id: 'out', label: 'Live report', kind: 'out', desc: 'ncurses UI or text/CSV/JSON report.' },
  ],
  edges: [
    ['cli', 'probe'],
    ['probe', 'h1', 'TTL=1'],
    ['h1', 'h2', 'TTL=2'],
    ['h2', 'h3', 'TTL=3'],
    ['h3', 'dest', 'TTL=N'],
    ['h1', 'stats', 'Time Exceeded'],
    ['h2', 'stats', 'Time Exceeded'],
    ['h3', 'stats', 'Time Exceeded'],
    ['dest', 'stats', 'Echo Reply'],
    ['stats', 'out'],
  ],
};
