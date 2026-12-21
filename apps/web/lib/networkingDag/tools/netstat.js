export const meta = {
  name: 'netstat',
  title: 'Network statistics (legacy)',
  categories: ['Sockets & Connections', 'Routing & Path'],
  summary:
    'Reads /proc/net/* to list sockets, routes, interface tables and protocol counters. ss and ip replace it.',
  examples: [
    {
      cmd: 'netstat -tulpn',
      desc: 'Listening TCP/UDP sockets with owning PIDs.',
      focus: ['cli', 'sock', 'pid', 'out'],
    },
    { cmd: 'netstat -rn', desc: 'Kernel routing table, numeric.', focus: ['cli', 'route', 'out'] },
    {
      cmd: 'netstat -s',
      desc: 'Per-protocol counters: retransmits, resets, errors.',
      focus: ['cli', 'snmp', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'netstat -tulpn',
      kind: 'cmd',
      desc: 'Parses text files under /proc/net, no netlink.',
    },
    {
      id: 'sock',
      label: '/proc/net/tcp · udp · unix',
      kind: 'kernel',
      desc: 'One line per socket: addresses, state, inode.',
    },
    {
      id: 'route',
      label: '/proc/net/route',
      kind: 'kernel',
      desc: 'Raw FIB in hex, decoded by netstat -r.',
    },
    {
      id: 'snmp',
      label: '/proc/net/snmp · netstat',
      kind: 'kernel',
      desc: 'MIB-style counters for IP, TCP, UDP, ICMP.',
    },
    {
      id: 'dev',
      label: '/proc/net/dev',
      kind: 'kernel',
      desc: 'Per-interface byte / packet counters (-i).',
    },
    {
      id: 'pid',
      label: '/proc/PID/fd',
      kind: 'kernel',
      desc: 'Matches socket inode → owning process (-p, needs root).',
    },
    {
      id: 'out',
      label: 'Report',
      kind: 'out',
      desc: 'Proto, Recv-Q, Send-Q, Local, Foreign, State, PID/Program.',
    },
  ],
  edges: [
    ['cli', 'sock', '-t -u -l'],
    ['cli', 'route', '-r'],
    ['cli', 'snmp', '-s'],
    ['cli', 'dev', '-i'],
    ['sock', 'pid', 'inode'],
    ['pid', 'out'],
    ['route', 'out'],
    ['snmp', 'out'],
    ['dev', 'out'],
  ],
};
