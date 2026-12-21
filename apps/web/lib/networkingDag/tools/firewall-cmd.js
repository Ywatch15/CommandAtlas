export const meta = {
  name: 'firewall-cmd',
  title: 'firewalld client',
  categories: ['Firewall'],
  summary:
    'Talks to the firewalld daemon over D-Bus to manage zones, services and ports, with runtime and permanent configuration.',
  examples: [
    {
      cmd: 'firewall-cmd --list-all',
      desc: 'Show the active zone and its rules.',
      focus: ['cli', 'daemon', 'runtime'],
    },
    {
      cmd: 'firewall-cmd --add-service=https',
      desc: 'Runtime change: effective now, lost on reload.',
      focus: ['cli', 'daemon', 'runtime', 'nft', 'hooks'],
    },
    {
      cmd: 'firewall-cmd --permanent --add-port=8080/tcp && firewall-cmd --reload',
      desc: 'Persist to disk, then reload into runtime.',
      focus: ['cli', 'daemon', 'perm', 'runtime', 'nft'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'firewall-cmd',
      kind: 'cmd',
      desc: 'Thin client; every action is a D-Bus call to firewalld.',
    },
    {
      id: 'daemon',
      label: 'firewalld (D-Bus)',
      kind: 'kernel',
      desc: 'Daemon that owns zones, services, policies and rich rules.',
    },
    {
      id: 'perm',
      label: 'Permanent config',
      kind: 'kernel',
      desc: '/etc/firewalld/*.xml — survives reboot; applied on --reload.',
    },
    {
      id: 'runtime',
      label: 'Runtime config',
      kind: 'kernel',
      desc: 'In-memory state. Changes apply instantly but vanish on reload.',
    },
    {
      id: 'nft',
      label: 'nftables backend',
      kind: 'kernel',
      desc: 'firewalld translates zones/services into nftables rulesets.',
    },
    {
      id: 'hooks',
      label: 'netfilter hooks',
      kind: 'net',
      desc: 'prerouting / input / forward / output / postrouting.',
    },
    {
      id: 'verdict',
      label: 'accept · reject · drop',
      kind: 'out',
      desc: 'Each packet receives its verdict.',
    },
  ],
  edges: [
    ['cli', 'daemon', 'D-Bus'],
    ['daemon', 'perm', '--permanent'],
    ['daemon', 'runtime', 'default'],
    ['perm', 'runtime', '--reload'],
    ['runtime', 'nft', 'compile'],
    ['nft', 'hooks', 'load ruleset'],
    ['hooks', 'verdict', 'per packet'],
  ],
};
