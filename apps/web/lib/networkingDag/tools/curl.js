export const meta = {
  name: 'curl',
  title: 'Transfer data with URLs',
  categories: ['Transfer & TLS'],
  summary:
    'Speaks HTTP(S), FTP and dozens of other protocols: resolve, connect, secure, request, respond.',
  examples: [
    {
      cmd: 'curl -v https://example.com',
      desc: 'Verbose: shows each stage of the connection.',
      focus: ['cli', 'dns', 'tcp', 'tls', 'req', 'server', 'resp', 'out'],
    },
    {
      cmd: 'curl -H "Authorization: Bearer $T" -d @body.json https://api.dev/x',
      desc: 'Custom headers and body feed the request stage.',
      focus: ['cli', 'cfg', 'req'],
    },
    {
      cmd: 'curl -o page.html -L https://example.com',
      desc: 'Follow redirects, write the response to a file.',
      focus: ['resp', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'curl URL',
      kind: 'cmd',
      desc: 'Parses the URL and options, then drives libcurl.',
    },
    {
      id: 'cfg',
      label: 'Options & headers',
      kind: 'cmd',
      desc: '-H, -d, -X, ~/.curlrc, proxies, auth: everything that shapes the request.',
    },
    {
      id: 'dns',
      label: 'DNS resolve',
      kind: 'net',
      desc: 'Resolves the hostname via getaddrinfo() or c-ares (Happy Eyeballs for v4/v6).',
    },
    {
      id: 'tcp',
      label: 'TCP handshake',
      kind: 'net',
      desc: 'SYN → SYN/ACK → ACK to port 80/443 (or QUIC for HTTP/3).',
    },
    {
      id: 'tls',
      label: 'TLS handshake',
      kind: 'net',
      desc: 'ClientHello, certificate verification, key exchange, ALPN picks h2 or http/1.1.',
    },
    {
      id: 'req',
      label: 'HTTP request',
      kind: 'net',
      desc: 'Method, path, headers and optional body are written to the stream.',
    },
    {
      id: 'server',
      label: 'Origin server',
      kind: 'remote',
      desc: 'Processes the request, possibly via CDN or load balancer.',
    },
    {
      id: 'resp',
      label: 'HTTP response',
      kind: 'remote',
      desc: 'Status line, headers, then the body stream.',
    },
    {
      id: 'out',
      label: 'stdout / -o file',
      kind: 'out',
      desc: 'Body written to stdout or the file chosen by -o / -O.',
    },
  ],
  edges: [
    ['cli', 'cfg', 'options'],
    ['cli', 'dns', 'host'],
    ['dns', 'tcp', 'IP'],
    ['tcp', 'tls', 'socket'],
    ['tls', 'req', 'encrypted'],
    ['cfg', 'req', 'headers / body'],
    ['req', 'server', 'GET /'],
    ['server', 'resp', '200 OK'],
    ['resp', 'out', 'body'],
  ],
};
