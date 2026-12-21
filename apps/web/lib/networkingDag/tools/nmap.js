export const meta = {
  name: 'nmap',
  title: 'Network mapper and port scanner',
  categories: ['Capture & Scan'],
  summary:
    'Discovers hosts, probes ports, fingerprints services and operating systems, and runs NSE scripts.',
  examples: [
    {
      cmd: 'nmap -sn 192.168.1.0/24',
      desc: 'Ping sweep: which hosts are up?',
      focus: ['cli', 'disc', 'out'],
    },
    {
      cmd: 'nmap -sV -O scanme.nmap.org',
      desc: 'Detect service versions and the OS.',
      focus: ['cli', 'disc', 'ports', 'target', 'states', 'svc', 'os', 'out'],
    },
    {
      cmd: 'nmap -sC -p- 10.0.0.5',
      desc: 'All 65535 ports plus default NSE scripts.',
      focus: ['cli', 'ports', 'target', 'states', 'svc', 'nse', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'nmap target',
      kind: 'cmd',
      desc: 'Parses targets, timing template (-T0…5) and scan type.',
    },
    {
      id: 'disc',
      label: 'Host discovery',
      kind: 'kernel',
      desc: 'ARP on LAN; ICMP echo, TCP SYN 443 / ACK 80 elsewhere.',
    },
    {
      id: 'ports',
      label: 'Port scan engine',
      kind: 'kernel',
      desc: 'Raw-socket SYN (-sS), connect (-sT) or UDP (-sU) scans.',
    },
    {
      id: 'target',
      label: 'Target host',
      kind: 'remote',
      desc: 'Its TCP/IP stack answers according to port state.',
    },
    {
      id: 'states',
      label: 'open · closed · filtered',
      kind: 'net',
      desc: 'SYN/ACK → open; RST → closed; silence/ICMP → filtered.',
    },
    {
      id: 'svc',
      label: 'Service / version probes',
      kind: 'kernel',
      desc: 'Sends protocol probes and matches banners (-sV).',
    },
    {
      id: 'os',
      label: 'OS fingerprint',
      kind: 'kernel',
      desc: 'TCP/IP stack quirks matched against a database (-O).',
    },
    {
      id: 'nse',
      label: 'NSE scripts',
      kind: 'kernel',
      desc: 'Lua scripts: vuln checks, brute force, enumeration (-sC).',
    },
    {
      id: 'out',
      label: 'Scan report',
      kind: 'out',
      desc: 'Ports, services, versions and script output (-oN/-oX/-oG).',
    },
  ],
  edges: [
    ['cli', 'disc'],
    ['disc', 'ports', 'hosts up'],
    ['disc', 'out', '-sn'],
    ['ports', 'target', 'probes'],
    ['target', 'states', 'responses'],
    ['states', 'svc'],
    ['states', 'os'],
    ['svc', 'nse'],
    ['nse', 'out'],
    ['os', 'out'],
  ],
};
