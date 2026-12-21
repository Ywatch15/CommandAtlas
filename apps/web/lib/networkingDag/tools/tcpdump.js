export const meta = {
  name: 'tcpdump',
  title: 'Packet analyser',
  categories: ['Capture & Scan'],
  summary:
    'Captures frames from an interface with a kernel BPF filter, then dissects and prints or saves them.',
  examples: [
    {
      cmd: 'sudo tcpdump -i eth0 port 53',
      desc: 'Watch DNS in real time.',
      focus: ['cli', 'bpf', 'kernel', 'nic', 'ring', 'decode', 'out'],
    },
    {
      cmd: 'sudo tcpdump -i any -nn -w cap.pcap host 10.0.0.5',
      desc: 'Write raw packets for Wireshark.',
      focus: ['cli', 'bpf', 'kernel', 'ring', 'decode', 'pcap'],
    },
    {
      cmd: 'tcpdump -nn -r cap.pcap "tcp[tcpflags] & tcp-syn != 0"',
      desc: 'Replay a capture with a filter.',
      focus: ['cli', 'bpf', 'decode', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'tcpdump -i eth0',
      kind: 'cmd',
      desc: 'Uses libpcap to talk to the kernel.',
    },
    { id: 'nic', label: 'NIC (promiscuous)', kind: 'net', desc: 'Frames arrive from the wire.' },
    {
      id: 'bpf',
      label: 'BPF filter compile',
      kind: 'kernel',
      desc: '"port 53" becomes a tiny bytecode program.',
    },
    {
      id: 'kernel',
      label: 'AF_PACKET socket',
      kind: 'kernel',
      desc: 'Kernel tap that copies matching frames to user space.',
    },
    {
      id: 'ring',
      label: 'Ring buffer (TPACKET)',
      kind: 'kernel',
      desc: 'Shared memory ring: low copy overhead, drops counted.',
    },
    {
      id: 'decode',
      label: 'Protocol dissector',
      kind: 'kernel',
      desc: 'Ethernet → IP → TCP/UDP → DNS/HTTP… decoded layer by layer.',
    },
    {
      id: 'out',
      label: 'Console line',
      kind: 'out',
      desc: '12:00:01 IP a.1234 > b.53: UDP, length 40',
    },
    { id: 'pcap', label: '.pcap file', kind: 'out', desc: 'Raw capture for Wireshark/tshark.' },
  ],
  edges: [
    ['cli', 'bpf', 'filter'],
    ['bpf', 'kernel', 'attach'],
    ['nic', 'kernel', 'frames'],
    ['kernel', 'ring', 'matching'],
    ['ring', 'decode'],
    ['decode', 'out'],
    ['ring', 'pcap', '-w'],
  ],
};
