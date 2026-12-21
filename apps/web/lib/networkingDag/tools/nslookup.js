export const meta = {
  name: 'nslookup',
  title: 'Query Internet name servers',
  categories: ['DNS & Lookup'],
  summary:
    'Interactive or one-shot DNS queries. Reports whether the answer was authoritative or cached.',
  examples: [
    {
      cmd: 'nslookup example.com',
      desc: 'Lookup via the default resolver.',
      focus: ['cli', 'resolv', 'server', 'query', 'answer', 'out'],
    },
    {
      cmd: 'nslookup -type=MX example.com 8.8.8.8',
      desc: 'MX records from a chosen server.',
      focus: ['cli', 'server', 'query', 'answer', 'out'],
    },
    {
      cmd: 'nslookup 1.1.1.1',
      desc: 'Reverse (PTR) lookup.',
      focus: ['cli', 'resolv', 'server', 'answer', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'nslookup name',
      kind: 'cmd',
      desc: 'One-shot or interactive mode (no arguments).',
    },
    {
      id: 'resolv',
      label: '/etc/resolv.conf',
      kind: 'kernel',
      desc: 'Default server and search domains.',
    },
    {
      id: 'server',
      label: 'DNS server',
      kind: 'remote',
      desc: 'Shown as "Server: / Address: #53".',
    },
    {
      id: 'query',
      label: 'Query A / AAAA / MX',
      kind: 'net',
      desc: 'Type chosen with -type= or set type= in interactive mode.',
    },
    {
      id: 'answer',
      label: 'Non-authoritative answer',
      kind: 'net',
      desc: 'Cached answers are labelled non-authoritative.',
    },
    { id: 'out', label: 'Name · Address', kind: 'out', desc: 'Final records printed.' },
  ],
  edges: [
    ['cli', 'resolv', 'default'],
    ['resolv', 'server'],
    ['cli', 'server', '@server'],
    ['server', 'query', 'UDP/53'],
    ['query', 'answer'],
    ['answer', 'out'],
  ],
};
