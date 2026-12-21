export const meta = {
  name: 'ip',
  title: 'iproute2: the modern network swiss-army knife',
  categories: ['Interface & Link', 'Routing & Path'],
  summary: 'Manages links, addresses, routes and neighbours through a single rtnetlink socket.',
  examples: [
    {
      cmd: 'ip -br addr',
      desc: 'Brief view of addresses per interface.',
      focus: ['cli', 'netlink', 'link', 'addr', 'out'],
    },
    {
      cmd: 'ip route get 8.8.8.8',
      desc: 'Ask the kernel which route a packet would use.',
      focus: ['cli', 'netlink', 'route', 'out'],
    },
    {
      cmd: 'ip neigh show',
      desc: 'The modern replacement for arp -a.',
      focus: ['cli', 'netlink', 'neigh', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ip addr | route | link | neigh',
      kind: 'cmd',
      desc: 'Object-oriented syntax: ip OBJECT COMMAND.',
    },
    {
      id: 'netlink',
      label: 'rtnetlink socket',
      kind: 'kernel',
      desc: 'AF_NETLINK / NETLINK_ROUTE: structured messages with the kernel.',
    },
    {
      id: 'link',
      label: 'Links',
      kind: 'kernel',
      desc: 'Interfaces: state, MTU, MAC, VLAN, bridge, bond, veth…',
    },
    { id: 'neigh', label: 'Neighbours', kind: 'kernel', desc: 'ARP / NDP cache.' },
    { id: 'addr', label: 'Addresses', kind: 'net', desc: 'IPv4 / IPv6 addresses bound to links.' },
    {
      id: 'route',
      label: 'Routes / rules',
      kind: 'net',
      desc: 'FIB entries, policy routing rules, multiple tables.',
    },
    {
      id: 'out',
      label: 'Formatted output',
      kind: 'out',
      desc: 'Plain text, -br brief, or -j JSON.',
    },
  ],
  edges: [
    ['cli', 'netlink', 'RTM_GET* / NEW*'],
    ['netlink', 'link'],
    ['netlink', 'neigh'],
    ['link', 'addr', 'ifindex'],
    ['addr', 'route', 'on-link nexthop'],
    ['neigh', 'out'],
    ['route', 'out'],
  ],
};
