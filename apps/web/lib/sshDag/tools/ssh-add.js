// ssh-add — loads private keys into ssh-agent.
const sshAdd = {
  id: 'ssh-add',
  label: 'ssh-add',
  category: 'keys',
  tagline: 'Add private keys to the agent',
  description:
    'Talks to a running ssh-agent and adds, lists or removes identities. It needs a private key from ssh-keygen and a live ssh-agent socket. After that, ssh can authenticate without prompting for the passphrase.',
  man: 'man 1 ssh-add',
  files: ['~/.ssh/id_ed25519', '$SSH_AUTH_SOCK'],
  flags: [
    { flag: '-l', desc: 'List fingerprints of loaded keys' },
    { flag: '-L', desc: 'List public keys of loaded keys' },
    { flag: '-d <key>', desc: 'Remove a specific key' },
    { flag: '-D', desc: 'Remove all keys' },
    { flag: '-t <life>', desc: 'Limit the key lifetime' },
    { flag: '--apple-use-keychain', desc: 'Store passphrase in the macOS keychain' },
  ],
  examples: [
    { title: 'Load the default key', cmd: 'ssh-add ~/.ssh/id_ed25519' },
    { title: 'List loaded keys', cmd: 'ssh-add -l' },
    { title: 'Load for 4 hours only', cmd: 'ssh-add -t 4h ~/.ssh/id_ed25519' },
    { title: 'Wipe the agent', cmd: 'ssh-add -D' },
  ],
  links: [{ to: 'ssh', label: 'agent offers keys' }],
};

export default sshAdd;
