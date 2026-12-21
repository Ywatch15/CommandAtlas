export const meta = {
  name: 'ufw',
  title: 'Uncomplicated Firewall',
  categories: ['Firewall'],
  summary: 'A friendly front-end that turns one-line rules into iptables/nftables rulesets.',
  examples: [
    {
      cmd: 'sudo ufw allow 22/tcp',
      desc: 'Open SSH.',
      focus: ['cli', 'parser', 'user', 'ipt', 'nf', 'status'],
    },
    {
      cmd: 'sudo ufw default deny incoming',
      desc: 'Change the default policy.',
      focus: ['cli', 'parser', 'ipt', 'nf'],
    },
    {
      cmd: 'sudo ufw status verbose',
      desc: 'Show policy and active rules.',
      focus: ['cli', 'user', 'status'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ufw allow 22/tcp',
      kind: 'cmd',
      desc: 'Simple syntax: allow / deny / limit / reject.',
    },
    {
      id: 'before',
      label: 'before.rules',
      kind: 'kernel',
      desc: 'Loopback, established connections, ICMP: evaluated first.',
    },
    { id: 'after', label: 'after.rules', kind: 'kernel', desc: 'Rules appended after user rules.' },
    {
      id: 'parser',
      label: 'ufw rule parser',
      kind: 'kernel',
      desc: 'Python backend validates and normalises the rule.',
    },
    {
      id: 'user',
      label: 'user.rules',
      kind: 'kernel',
      desc: '/etc/ufw/user.rules: persisted rules.',
    },
    {
      id: 'ipt',
      label: 'iptables-restore',
      kind: 'kernel',
      desc: 'Assembles before + user + after and loads atomically.',
    },
    { id: 'nf', label: 'netfilter', kind: 'net', desc: 'Kernel enforcement of the ufw-* chains.' },
    {
      id: 'status',
      label: 'Status: active',
      kind: 'out',
      desc: 'To / Action / From table via ufw status.',
    },
  ],
  edges: [
    ['cli', 'parser', 'rule'],
    ['parser', 'user', 'save'],
    ['user', 'ipt'],
    ['before', 'ipt'],
    ['after', 'ipt'],
    ['ipt', 'nf', 'load'],
    ['nf', 'status'],
  ],
};
