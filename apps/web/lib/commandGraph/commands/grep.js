const grep = {
  id: 'grep',
  label: 'grep',
  category: 'text',
  dependsOn: ['echo', 'man'],
  summary: 'Search text for lines matching a pattern.',
  syntax: 'grep [OPTION]... PATTERN [FILE]...',
  description:
    'Scans files or piped input and prints every line that matches a pattern (plain text or regular expression). It is the universal filter for logs, config files and command output.',
  flags: [
    { flag: '-i', desc: 'Ignore case' },
    { flag: '-r', desc: 'Search directories recursively' },
    { flag: '-n', desc: 'Show line numbers' },
    { flag: '-v', desc: 'Invert match (non-matching lines)' },
    { flag: '-E', desc: 'Extended regular expressions' },
    { flag: '-C N', desc: 'Show N lines of context' },
  ],
  examples: [
    {
      cmd: 'grep -n "error" app.log',
      output: '42:error: connection refused',
      note: 'Find errors with line numbers',
    },
    {
      cmd: 'grep -ri "todo" src/',
      output: 'src/app.js:// TODO: refactor',
      note: 'Recursive, case-insensitive',
    },
    {
      cmd: 'ps aux | grep nginx',
      output: 'root  812  … nginx: master process',
      note: 'Filter a pipe',
    },
    { cmd: 'grep -v "^#" config.conf', output: 'port=8080', note: 'Hide comment lines' },
  ],
  tip: 'Try ripgrep (rg) for much faster recursive searches.',
};

export default grep;
