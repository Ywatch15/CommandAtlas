export const meta = {
  name: 'arp',
  title: 'Address Resolution Protocol',
  categories: ['Interface & Link'],
  summary: 'Shows and edits the kernel neighbour cache that maps IPv4 addresses to MAC addresses.',
  examples: [
    { cmd: 'arp -a', desc: 'Dump every cached IP → MAC entry.', focus: ['cli', 'cache', 'out'] },
    {
      cmd: 'arp -s 192.168.1.50 aa:bb:cc:dd:ee:ff',
      desc: 'Add a static entry — no broadcast needed.',
      focus: ['cli', 'cache'],
    },
    {
      cmd: 'arping -I eth0 192.168.1.1',
      desc: 'What happens on a cache miss: broadcast, reply, learn.',
      focus: ['cache', 'bcast', 'host', 'reply', 'learn'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'arp -a',
      kind: 'cmd',
      desc: 'The command reads (or edits) the neighbour table through the kernel.',
    },
    {
      id: 'cache',
      label: 'ARP cache',
      kind: 'kernel',
      desc: 'Kernel neighbour table (/proc/net/arp). Entries are REACHABLE, STALE, or PERMANENT.',
    },
    {
      id: 'out',
      label: 'IP → MAC table',
      kind: 'out',
      desc: 'Printed list of hostname, IP, MAC, flags and interface.',
    },
    {
      id: 'bcast',
      label: 'Who has 192.168.1.1?',
      kind: 'net',
      desc: 'Broadcast ARP request to ff:ff:ff:ff:ff:ff on a cache miss.',
    },
    {
      id: 'host',
      label: 'Target host',
      kind: 'remote',
      desc: 'The host that owns the IP answers directly to the sender.',
    },
    {
      id: 'reply',
      label: '192.168.1.1 is-at aa:bb…',
      kind: 'net',
      desc: 'Unicast ARP reply carrying the MAC address.',
    },
    {
      id: 'learn',
      label: 'Cache updated',
      kind: 'kernel',
      desc: 'The mapping is stored and the pending packet queue is flushed.',
    },
  ],
  edges: [
    ['cli', 'cache', 'query / edit'],
    ['cache', 'out', 'entries'],
    ['cache', 'bcast', 'miss'],
    ['bcast', 'host', 'L2 broadcast'],
    ['host', 'reply', 'unicast'],
    ['reply', 'learn', 'learn MAC'],
  ],
};
