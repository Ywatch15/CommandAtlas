export const meta = {
  name: 'ethtool',
  title: 'Ethernet device settings',
  categories: ['Interface & Link'],
  summary:
    'Queries and tunes NIC drivers: link speed, duplex, offloads, ring buffers and hardware counters.',
  examples: [
    {
      cmd: 'ethtool eth0',
      desc: 'Speed, duplex, auto-negotiation and link detection.',
      focus: ['cli', 'ioctl', 'driver', 'phy', 'link'],
    },
    {
      cmd: 'ethtool -S eth0',
      desc: 'Driver-specific hardware statistics.',
      focus: ['cli', 'ioctl', 'driver', 'stats'],
    },
    {
      cmd: 'ethtool -K eth0 tso off gro off',
      desc: 'Toggle offload features.',
      focus: ['cli', 'ioctl', 'driver', 'offload'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ethtool eth0',
      kind: 'cmd',
      desc: 'User-space tool using the ethtool netlink API (older: SIOCETHTOOL ioctl).',
    },
    {
      id: 'ioctl',
      label: 'netlink / ioctl',
      kind: 'kernel',
      desc: 'Kernel ethtool core validates the request and finds the net_device.',
    },
    {
      id: 'driver',
      label: 'NIC driver',
      kind: 'kernel',
      desc: 'ethtool_ops callbacks implemented by e1000e, ixgbe, mlx5, r8169…',
    },
    {
      id: 'phy',
      label: 'PHY / NIC hardware',
      kind: 'net',
      desc: 'Registers read from the PHY: negotiated rate, link partner abilities.',
    },
    {
      id: 'link',
      label: 'Speed · Duplex · Link',
      kind: 'out',
      desc: 'e.g. 1000Mb/s, Full duplex, Link detected: yes.',
    },
    {
      id: 'stats',
      label: 'NIC counters',
      kind: 'out',
      desc: 'rx_errors, tx_dropped, rx_crc_errors, queue stats…',
    },
    {
      id: 'offload',
      label: 'Offload features',
      kind: 'out',
      desc: 'TSO, GSO, GRO, checksum offload, VLAN, ntuple filters.',
    },
  ],
  edges: [
    ['cli', 'ioctl', 'request'],
    ['ioctl', 'driver', 'ethtool_ops'],
    ['driver', 'phy', 'register read'],
    ['phy', 'link', 'status'],
    ['driver', 'stats', '-S'],
    ['driver', 'offload', '-k / -K'],
  ],
};
