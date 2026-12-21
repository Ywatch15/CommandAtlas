export const meta = {
  name: 'wget',
  title: 'Non-interactive downloader',
  categories: ['Transfer & TLS'],
  summary:
    'Fetches files over HTTP(S)/FTP, resumes broken downloads and can mirror whole sites recursively.',
  examples: [
    {
      cmd: 'wget https://example.com/file.iso',
      desc: 'Simple download with progress bar.',
      focus: ['cli', 'dns', 'get', 'server', 'resp', 'file'],
    },
    {
      cmd: 'wget -c https://example.com/big.iso',
      desc: 'Resume using a Range header.',
      focus: ['cli', 'get', 'server', 'resp', 'file'],
    },
    {
      cmd: 'wget -r -l2 -np https://example.com/docs/',
      desc: 'Recursive: parse links and queue them.',
      focus: ['resp', 'parse', 'queue', 'file'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'wget URL',
      kind: 'cmd',
      desc: 'Options from the command line and ~/.wgetrc.',
    },
    {
      id: 'rc',
      label: '.wgetrc / flags',
      kind: 'cmd',
      desc: 'Retries, timeouts, user-agent, credentials, limit-rate.',
    },
    { id: 'dns', label: 'DNS resolve', kind: 'net', desc: 'Name → IP.' },
    {
      id: 'get',
      label: 'HTTP(S) GET',
      kind: 'net',
      desc: 'TCP + TLS then request; Range header with -c.',
    },
    {
      id: 'server',
      label: 'Web server',
      kind: 'remote',
      desc: 'Returns 200/206 or a redirect that wget follows.',
    },
    { id: 'resp', label: 'Response body', kind: 'remote', desc: 'Streamed to disk as it arrives.' },
    { id: 'file', label: 'Saved file', kind: 'out', desc: 'Written with the remote name or -O.' },
    {
      id: 'parse',
      label: 'HTML / CSS link parser',
      kind: 'kernel',
      desc: 'Active only with -r / -p: extracts href and src.',
    },
    {
      id: 'queue',
      label: 'Next-level URL queue',
      kind: 'kernel',
      desc: 'Depth-limited breadth-first crawl.',
    },
  ],
  edges: [
    ['cli', 'dns'],
    ['rc', 'get', 'options'],
    ['dns', 'get', 'IP'],
    ['get', 'server', 'GET'],
    ['server', 'resp'],
    ['resp', 'file', 'save'],
    ['resp', 'parse', '-r'],
    ['parse', 'queue', 'new links'],
  ],
};
