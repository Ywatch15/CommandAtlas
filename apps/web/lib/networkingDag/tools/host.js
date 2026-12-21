export const meta = {
  name: 'host',
  title: 'Simple DNS lookup',
  categories: ['DNS & Lookup'],
  summary: 'A friendly one-line DNS client: name → addresses, mail exchangers, or IP → name.',
  examples: [
    {
      cmd: 'host example.com',
      desc: 'A, AAAA and MX in one go.',
      focus: ['cli', 'resolver', 'ns', 'a', 'aaaa', 'mx', 'out'],
    },
    {
      cmd: 'host -t MX gmail.com',
      desc: 'Only the mail exchangers.',
      focus: ['cli', 'resolver', 'ns', 'mx', 'out'],
    },
    {
      cmd: 'host 8.8.8.8',
      desc: 'Reverse lookup via in-addr.arpa PTR.',
      focus: ['cli', 'resolver', 'ns', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'host example.com',
      kind: 'cmd',
      desc: 'Sends several queries unless -t restricts the type.',
    },
    {
      id: 'resolver',
      label: 'System resolver',
      kind: 'kernel',
      desc: 'Nameservers from /etc/resolv.conf (or @server).',
    },
    { id: 'ns', label: 'DNS server', kind: 'remote', desc: 'Answers from cache or recurses.' },
    { id: 'a', label: 'A (IPv4)', kind: 'net', desc: '93.184.216.34' },
    { id: 'aaaa', label: 'AAAA (IPv6)', kind: 'net', desc: '2606:2800:220:1:…' },
    { id: 'mx', label: 'MX (mail)', kind: 'net', desc: 'Mail exchangers with priority.' },
    {
      id: 'out',
      label: 'example.com has address…',
      kind: 'out',
      desc: 'One human-readable line per record.',
    },
  ],
  edges: [
    ['cli', 'resolver', 'queries'],
    ['resolver', 'ns', 'UDP/53'],
    ['ns', 'a', 'A'],
    ['ns', 'aaaa', 'AAAA'],
    ['ns', 'mx', 'MX'],
    ['a', 'out'],
    ['aaaa', 'out'],
    ['mx', 'out'],
  ],
};
