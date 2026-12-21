// ssh-agent — holds decrypted private keys in memory. A source node of the DAG.
const sshAgent = {
  id: 'ssh-agent',
  label: 'ssh-agent',
  category: 'keys',
  tagline: 'Key-holding authentication agent',
  description:
    'A background process that keeps decrypted private keys in memory and answers signing requests over a Unix socket (SSH_AUTH_SOCK). You type your passphrase once and every later ssh, scp or sftp call reuses the key. It starts empty, and ssh-add fills it.',
  man: 'man 1 ssh-agent',
  files: ['$SSH_AUTH_SOCK', '$SSH_AGENT_PID'],
  flags: [
    { flag: '-s', desc: 'Print Bourne-shell commands for eval' },
    { flag: '-c', desc: 'Print C-shell commands' },
    { flag: '-t <life>', desc: 'Default key lifetime (e.g. 1h)' },
    { flag: '-a <socket>', desc: 'Bind to a specific socket path' },
    { flag: '-k', desc: 'Kill the running agent' },
  ],
  examples: [
    { title: 'Start and export env vars', cmd: 'eval "$(ssh-agent -s)"' },
    { title: 'Keys expire after 1 hour', cmd: 'eval "$(ssh-agent -s -t 1h)"' },
    { title: 'Stop the agent', cmd: 'ssh-agent -k' },
  ],
  links: [{ to: 'ssh-add', label: 'holds keys via socket' }],
};

export default sshAgent;
