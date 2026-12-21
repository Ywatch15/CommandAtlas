export const meta = {
  name: 'ping',
  title: 'ICMP echo reachability test',
  categories: ['Reachability'],
  summary: 'Sends ICMP Echo Requests and measures the round-trip time of each Echo Reply.',
  examples: [
    {
      cmd: 'ping -c 4 8.8.8.8',
      desc: 'Four probes then statistics.',
      focus: ['cli', 'icmp', 'gw', 'isp', 'target', 'reply', 'rtt'],
    },
    {
      cmd: 'ping example.com',
      desc: 'Name is resolved first, then probes run.',
      focus: ['cli', 'dns', 'icmp'],
    },
    {
      cmd: 'ping -s 1472 -M do 10.0.0.1',
      desc: "Probe the path MTU with Don't-Fragment.",
      focus: ['cli', 'icmp', 'gw', 'target'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ping host',
      kind: 'cmd',
      desc: 'Raw/dgram ICMP socket; sends one probe per second by default.',
    },
    { id: 'dns', label: 'Resolve name', kind: 'net', desc: 'Only if a hostname was given.' },
    {
      id: 'icmp',
      label: 'ICMP Echo Request (8)',
      kind: 'net',
      desc: 'ID + sequence number + timestamp payload.',
    },
    {
      id: 'gw',
      label: 'Default gateway',
      kind: 'remote',
      desc: 'Your router: TTL is decremented as it forwards.',
    },
    {
      id: 'isp',
      label: 'ISP / Internet hops',
      kind: 'remote',
      desc: 'A handful of routers between you and the target.',
    },
    {
      id: 'target',
      label: 'Target host',
      kind: 'remote',
      desc: 'Kernel replies automatically unless ICMP is filtered.',
    },
    {
      id: 'reply',
      label: 'ICMP Echo Reply (0)',
      kind: 'net',
      desc: 'Same ID / sequence and payload echoed back.',
    },
    {
      id: 'rtt',
      label: 'time=12.3 ms · loss %',
      kind: 'out',
      desc: 'Per-packet RTT plus min/avg/max/mdev summary.',
    },
  ],
  edges: [
    ['cli', 'dns', 'name'],
    ['dns', 'icmp', 'IP'],
    ['cli', 'icmp', 'IP literal'],
    ['icmp', 'gw', 'TTL 64'],
    ['gw', 'isp'],
    ['isp', 'target'],
    ['target', 'reply', 'echo'],
    ['reply', 'rtt', 'Δt'],
  ],
};
