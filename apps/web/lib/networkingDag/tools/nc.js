export const meta = {
  name: 'nc',
  title: 'netcat: the TCP/UDP swiss-army knife',
  categories: ['Sockets & Connections', 'Transfer & TLS'],
  summary: 'Opens raw sockets as a client or listener and pipes stdin/stdout through them.',
  examples: [
    {
      cmd: 'nc -l 9000',
      desc: 'Listen on TCP 9000 and print whatever arrives.',
      focus: ['cli', 'sock', 'listen', 'stream', 'stdout'],
    },
    {
      cmd: 'nc example.com 80',
      desc: 'Connect and type raw HTTP by hand.',
      focus: ['cli', 'sock', 'connect', 'peer', 'stream', 'stdin', 'stdout'],
    },
    {
      cmd: 'nc -zv 10.0.0.5 20-25',
      desc: 'Port-scan mode: connect and close immediately.',
      focus: ['cli', 'sock', 'connect', 'peer'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'nc host port',
      kind: 'cmd',
      desc: 'Chooses client mode, or listen mode with -l.',
    },
    {
      id: 'stdin',
      label: 'stdin',
      kind: 'cmd',
      desc: 'Your keystrokes or piped data (cat file | nc …).',
    },
    { id: 'sock', label: 'socket()', kind: 'kernel', desc: 'Creates a TCP (or -u UDP) socket.' },
    {
      id: 'listen',
      label: 'bind · listen · accept',
      kind: 'kernel',
      desc: 'Server mode: waits for the peer to connect.',
    },
    {
      id: 'connect',
      label: 'connect()',
      kind: 'kernel',
      desc: 'Client mode: starts the TCP handshake.',
    },
    {
      id: 'peer',
      label: 'Remote peer',
      kind: 'remote',
      desc: 'Whatever service sits at host:port.',
    },
    {
      id: 'stream',
      label: 'Bidirectional byte stream',
      kind: 'net',
      desc: 'select()/poll() loop copies stdin → socket and socket → stdout.',
    },
    { id: 'stdout', label: 'stdout', kind: 'out', desc: 'Data received from the peer.' },
  ],
  edges: [
    ['cli', 'sock'],
    ['sock', 'listen', '-l'],
    ['sock', 'connect', 'client'],
    ['connect', 'peer', 'SYN'],
    ['peer', 'stream', 'established'],
    ['listen', 'stream', 'accept'],
    ['stdin', 'stream', 'send'],
    ['stream', 'stdout', 'recv'],
  ],
};
