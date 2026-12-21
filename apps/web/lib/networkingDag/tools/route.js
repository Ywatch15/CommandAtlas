export const meta = {
  name: 'route',
  title: 'Show / manipulate the IP routing table (legacy)',
  categories: ['Routing & Path'],
  summary:
    'Reads and modifies the kernel FIB with ioctls. Each packet uses the longest-prefix match to find a next hop.',
  examples: [
    {
      cmd: 'route -n',
      desc: 'Show the table without DNS lookups.',
      focus: ['cli', 'fib', 'proc', 'out'],
    },
    {
      cmd: 'sudo route add -net 10.20.0.0/16 gw 192.168.1.254',
      desc: 'Add a static route via a gateway.',
      focus: ['cli', 'ioctl', 'fib'],
    },
    {
      cmd: 'sudo route add default gw 192.168.1.1',
      desc: 'Set the default gateway.',
      focus: ['cli', 'ioctl', 'fib', 'lpm', 'gw', 'fwd'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'route add / del / -n',
      kind: 'cmd',
      desc: 'Legacy tool, superseded by ip route.',
    },
    {
      id: 'ioctl',
      label: 'SIOCADDRT / DELRT',
      kind: 'kernel',
      desc: 'Modifies the table through an ioctl on a socket.',
    },
    {
      id: 'fib',
      label: 'Kernel FIB',
      kind: 'kernel',
      desc: 'Forwarding Information Base: trie of destination prefixes.',
    },
    {
      id: 'proc',
      label: '/proc/net/route',
      kind: 'kernel',
      desc: 'Text view of the main table used for listing.',
    },
    {
      id: 'out',
      label: 'Destination · Gateway · Genmask · Iface',
      kind: 'out',
      desc: 'The familiar table, flags U, G, H.',
    },
    {
      id: 'lpm',
      label: 'Longest-prefix match',
      kind: 'net',
      desc: '/32 beats /24 beats /0 for every outgoing packet.',
    },
    {
      id: 'gw',
      label: 'Next-hop gateway',
      kind: 'remote',
      desc: 'Chosen router: its MAC comes from ARP.',
    },
    { id: 'fwd', label: 'Packet forwarded', kind: 'out', desc: 'Sent out the matching interface.' },
  ],
  edges: [
    ['cli', 'ioctl', 'add / del'],
    ['ioctl', 'fib', 'update'],
    ['fib', 'proc', 'view'],
    ['proc', 'out', '-n'],
    ['fib', 'lpm', 'per packet'],
    ['lpm', 'gw', 'nexthop'],
    ['gw', 'fwd'],
  ],
};
