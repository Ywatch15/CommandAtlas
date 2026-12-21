export const meta = {
  name: 'ss',
  title: 'Socket statistics',
  categories: ['Sockets & Connections'],
  summary:
    'Fast netstat replacement that asks the kernel directly through sock_diag netlink, with server-side filters.',
  examples: [
    {
      cmd: 'ss -tulpn',
      desc: 'Listening TCP/UDP sockets and processes.',
      focus: ['cli', 'netlink', 'tcp', 'udp', 'out'],
    },
    {
      cmd: 'ss -tn state established "( dport = :443 )"',
      desc: 'Filtered by state and port inside the kernel.',
      focus: ['cli', 'filter', 'netlink', 'tcp', 'out'],
    },
    {
      cmd: 'ss -xp',
      desc: 'Unix domain sockets with owning processes.',
      focus: ['cli', 'netlink', 'unix', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'ss -tulpn',
      kind: 'cmd',
      desc: 'Flags choose the families; the optional expression narrows results.',
    },
    {
      id: 'filter',
      label: 'Filter expression',
      kind: 'cmd',
      desc: 'state / dport / src … compiled to bytecode.',
    },
    {
      id: 'netlink',
      label: 'sock_diag netlink',
      kind: 'kernel',
      desc: 'NETLINK_SOCK_DIAG: dump request with the filter attached.',
    },
    {
      id: 'tcp',
      label: 'TCP sockets',
      kind: 'net',
      desc: 'Established / listening / time-wait, plus tcp_info with -i.',
    },
    { id: 'udp', label: 'UDP sockets', kind: 'net', desc: 'Bound and connected datagram sockets.' },
    { id: 'unix', label: 'Unix sockets', kind: 'net', desc: 'Local IPC endpoints with peers.' },
    {
      id: 'out',
      label: 'Socket table',
      kind: 'out',
      desc: 'State, Recv-Q, Send-Q, Local:Port, Peer:Port, Process.',
    },
  ],
  edges: [
    ['cli', 'filter'],
    ['filter', 'netlink', 'bytecode'],
    ['netlink', 'tcp'],
    ['netlink', 'udp'],
    ['netlink', 'unix'],
    ['tcp', 'out'],
    ['udp', 'out'],
    ['unix', 'out'],
  ],
};
