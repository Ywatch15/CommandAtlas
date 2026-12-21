export const meta = {
  name: 'openssl',
  title: 'TLS toolkit',
  categories: ['Transfer & TLS'],
  summary:
    'Inspect TLS connections and certificates, generate keys and CSRs. s_client is a handshake microscope.',
  examples: [
    {
      cmd: 'openssl s_client -connect example.com:443 -servername example.com',
      desc: 'Full handshake dump.',
      focus: ['cli', 'tcp', 'hello', 'server', 'cert', 'verify', 'session', 'out'],
    },
    {
      cmd: 'openssl x509 -in cert.pem -noout -dates -subject',
      desc: 'Read a certificate file locally.',
      focus: ['cli', 'cert', 'out'],
    },
    {
      cmd: 'openssl req -new -newkey rsa:4096 -nodes -keyout k.pem -out r.csr',
      desc: 'Generate a key and CSR.',
      focus: ['cli', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'openssl s_client',
      kind: 'cmd',
      desc: 'A generic TLS client that prints every step.',
    },
    {
      id: 'ca',
      label: 'CA trust store',
      kind: 'kernel',
      desc: '/etc/ssl/certs: root certificates trusted locally.',
    },
    { id: 'tcp', label: 'TCP connect', kind: 'net', desc: 'Plain TCP to host:443 first.' },
    {
      id: 'hello',
      label: 'ClientHello',
      kind: 'net',
      desc: 'TLS versions, cipher suites, SNI, ALPN, key shares.',
    },
    {
      id: 'server',
      label: 'Server',
      kind: 'remote',
      desc: 'Selects parameters and presents its certificate.',
    },
    { id: 'cert', label: 'Certificate chain', kind: 'net', desc: 'Leaf → intermediate(s) → root.' },
    {
      id: 'verify',
      label: 'Verify chain',
      kind: 'kernel',
      desc: 'Signatures, validity dates, hostname match, revocation.',
    },
    {
      id: 'session',
      label: 'Cipher + session keys',
      kind: 'net',
      desc: 'ECDHE key exchange yields forward-secret traffic keys.',
    },
    {
      id: 'out',
      label: 'Verify return code: 0',
      kind: 'out',
      desc: 'Handshake summary, protocol, cipher, certificate details.',
    },
  ],
  edges: [
    ['cli', 'tcp'],
    ['tcp', 'hello'],
    ['hello', 'server', 'ClientHello'],
    ['server', 'cert', 'Certificate'],
    ['server', 'session', 'ServerHello + key share'],
    ['cert', 'verify'],
    ['ca', 'verify', 'anchors'],
    ['verify', 'out'],
    ['session', 'out'],
  ],
};
