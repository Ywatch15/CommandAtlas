export const meta = {
  name: 'ifconfig',
  title: 'Configure network interfaces (legacy)',
  categories: ['Interface & Link'],
  summary:
    'The classic net-tools interface viewer and configurator. It uses ioctls, and ip(8) has replaced it.',
  examples: [
    {
      cmd: 'ifconfig',
      desc: 'Show every active interface.',
      focus: ['cli', 'ioctl', 'iface', 'addr', 'flags', 'counters', 'out'],
    },
    {
      cmd: 'ifconfig eth0 192.168.1.20 netmask 255.255.255.0 up',
      desc: 'Assign an address and bring the link up.',
      focus: ['cli', 'ioctl', 'iface', 'addr', 'flags'],
    },
    {
      cmd: 'ifconfig eth0 mtu 9000',
      desc: 'Change MTU for jumbo frames.',
      focus: ['cli', 'ioctl', 'iface', 'flags'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ifconfig eth0',
      kind: 'cmd',
      desc: 'Opens an AF_INET socket purely to issue ioctls.',
    },
    {
      id: 'ioctl',
      label: 'SIOCGIF* / SIOCSIF*',
      kind: 'kernel',
      desc: 'Get/set address, netmask, flags, MTU, hardware address.',
    },
    {
      id: 'iface',
      label: 'net_device eth0',
      kind: 'kernel',
      desc: 'The kernel object representing the interface.',
    },
    {
      id: 'addr',
      label: 'inet · netmask · MAC',
      kind: 'net',
      desc: 'IPv4/IPv6 addresses, mask, broadcast and ether address.',
    },
    {
      id: 'flags',
      label: 'UP RUNNING MTU',
      kind: 'net',
      desc: 'State flags: UP, BROADCAST, RUNNING, MULTICAST and MTU.',
    },
    {
      id: 'counters',
      label: 'RX / TX counters',
      kind: 'net',
      desc: 'Packets, bytes, errors, dropped, overruns, collisions.',
    },
    {
      id: 'out',
      label: 'Interface report',
      kind: 'out',
      desc: 'Formatted multi-line block per interface.',
    },
  ],
  edges: [
    ['cli', 'ioctl', 'ioctl()'],
    ['ioctl', 'iface', 'lookup'],
    ['iface', 'addr'],
    ['iface', 'flags'],
    ['iface', 'counters'],
    ['addr', 'out'],
    ['flags', 'out'],
    ['counters', 'out'],
  ],
};
