export const meta = {
  name: 'hostname',
  title: 'Show or set the system name',
  categories: ['DNS & Lookup', 'Interface & Link'],
  summary: 'Reads the kernel hostname, or resolves it through NSS to get FQDN and IP addresses.',
  examples: [
    {
      cmd: 'hostname',
      desc: 'Print the kernel hostname (gethostname).',
      focus: ['cli', 'kern', 'out'],
    },
    {
      cmd: 'hostname -f',
      desc: 'FQDN via getaddrinfo: /etc/hosts, then DNS.',
      focus: ['cli', 'nss', 'hosts', 'dns', 'out'],
    },
    { cmd: 'hostname -I', desc: 'All configured IPs of the host.', focus: ['cli', 'nss', 'out'] },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'hostname',
      kind: 'cmd',
      desc: 'Without arguments prints the name; with an argument calls sethostname().',
    },
    {
      id: 'file',
      label: '/etc/hostname',
      kind: 'kernel',
      desc: 'Persistent name loaded at boot by systemd.',
    },
    {
      id: 'kern',
      label: 'kernel utsname',
      kind: 'kernel',
      desc: 'In-kernel nodename in the UTS namespace.',
    },
    {
      id: 'hosts',
      label: '/etc/hosts',
      kind: 'kernel',
      desc: 'Static lookup table consulted first by NSS.',
    },
    { id: 'dns', label: 'DNS', kind: 'remote', desc: 'Used when /etc/hosts has no entry.' },
    {
      id: 'nss',
      label: 'getaddrinfo()',
      kind: 'net',
      desc: 'NSS resolves hostname → canonical name and addresses.',
    },
    {
      id: 'out',
      label: 'name / FQDN / IPs',
      kind: 'out',
      desc: 'Whatever -s, -f, -d, -i, -I requested.',
    },
  ],
  edges: [
    ['file', 'kern', 'boot'],
    ['cli', 'kern', 'gethostname()'],
    ['cli', 'nss', '-f / -i'],
    ['hosts', 'nss', 'files'],
    ['dns', 'nss', 'dns'],
    ['kern', 'out', 'short name'],
    ['nss', 'out', 'FQDN / IP'],
  ],
};
