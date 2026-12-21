export const meta = {
  name: 'dig',
  title: 'DNS lookup utility',
  categories: ['DNS & Lookup'],
  summary:
    'Queries DNS servers directly and prints the raw sections of the answer. With +trace it walks the hierarchy itself.',
  examples: [
    {
      cmd: 'dig example.com A',
      desc: 'Normal recursive lookup through your resolver.',
      focus: ['cli', 'stub', 'rec', 'answer', 'out'],
    },
    {
      cmd: 'dig +trace example.com',
      desc: 'Skip the resolver and walk root → TLD → authoritative yourself.',
      focus: ['cli', 'root', 'tld', 'auth', 'answer', 'out'],
    },
    {
      cmd: 'dig @1.1.1.1 example.com MX +short',
      desc: 'Ask a specific server for MX records, terse output.',
      focus: ['cli', 'rec', 'answer', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'dig example.com',
      kind: 'cmd',
      desc: 'Builds a DNS query packet (UDP/53, falls back to TCP).',
    },
    {
      id: 'stub',
      label: 'resolv.conf',
      kind: 'kernel',
      desc: 'Picks the nameserver from /etc/resolv.conf unless @server is given.',
    },
    {
      id: 'rec',
      label: 'Recursive resolver',
      kind: 'net',
      desc: 'ISP / 1.1.1.1 / 8.8.8.8: caches answers and recurses on your behalf.',
    },
    {
      id: 'root',
      label: 'Root servers (.)',
      kind: 'remote',
      desc: 'Refers the resolver to the .com TLD servers.',
    },
    {
      id: 'tld',
      label: 'TLD servers (.com)',
      kind: 'remote',
      desc: "Refers to the domain's authoritative nameservers.",
    },
    {
      id: 'auth',
      label: 'Authoritative NS',
      kind: 'remote',
      desc: 'Holds the actual zone; returns the final records.',
    },
    {
      id: 'answer',
      label: 'ANSWER section',
      kind: 'net',
      desc: 'Records with TTLs, plus AUTHORITY and ADDITIONAL sections.',
    },
    {
      id: 'out',
      label: 'Formatted output',
      kind: 'out',
      desc: 'Header flags, query time, server and message size.',
    },
  ],
  edges: [
    ['cli', 'stub', 'pick server'],
    ['stub', 'rec', 'query'],
    ['rec', 'root', 'cache miss'],
    ['cli', 'root', '+trace'],
    ['root', 'tld', 'referral'],
    ['tld', 'auth', 'referral'],
    ['auth', 'answer', 'A record'],
    ['rec', 'answer', 'cache hit'],
    ['answer', 'out', 'print'],
  ],
};
