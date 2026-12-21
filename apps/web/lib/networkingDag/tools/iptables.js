export const meta = {
  name: 'iptables',
  title: 'Packet filter rules',
  categories: ['Firewall'],
  summary:
    'Programs the Linux netfilter chains: where a packet is routed or forwarded, filtered, or NATed.',
  examples: [
    {
      cmd: 'iptables -A INPUT -p tcp --dport 22 -j ACCEPT',
      desc: 'Allow inbound SSH.',
      focus: ['cli', 'nf', 'pre', 'route', 'input', 'verdict'],
    },
    {
      cmd: 'iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE',
      desc: 'Source NAT for forwarded traffic.',
      focus: ['cli', 'nf', 'pre', 'route', 'forward', 'post', 'verdict'],
    },
    { cmd: 'iptables -L -n -v', desc: 'List rules with packet counters.', focus: ['cli', 'nf'] },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'iptables -A …',
      kind: 'cmd',
      desc: 'Appends / inserts / deletes rules in a table and chain.',
    },
    {
      id: 'nf',
      label: 'netfilter core',
      kind: 'kernel',
      desc: 'Rules are loaded into the kernel via setsockopt / nft compat.',
    },
    {
      id: 'pre',
      label: 'PREROUTING',
      kind: 'net',
      desc: 'Packet just arrived. nat (DNAT) and mangle tables run here.',
    },
    {
      id: 'route',
      label: 'Routing decision',
      kind: 'kernel',
      desc: 'Is the destination this host, or must it be forwarded?',
    },
    {
      id: 'input',
      label: 'INPUT',
      kind: 'net',
      desc: 'Traffic destined for local processes. The filter table.',
    },
    { id: 'forward', label: 'FORWARD', kind: 'net', desc: 'Traffic routed through this host.' },
    {
      id: 'post',
      label: 'POSTROUTING',
      kind: 'net',
      desc: 'Last stop before leaving: SNAT / MASQUERADE.',
    },
    {
      id: 'verdict',
      label: 'ACCEPT / DROP',
      kind: 'out',
      desc: 'First matching rule decides; otherwise chain policy applies.',
    },
  ],
  edges: [
    ['cli', 'nf', 'load rule'],
    ['nf', 'pre', 'hook'],
    ['pre', 'route'],
    ['route', 'input', 'local'],
    ['route', 'forward', 'transit'],
    ['forward', 'post'],
    ['input', 'verdict'],
    ['post', 'verdict'],
  ],
};
