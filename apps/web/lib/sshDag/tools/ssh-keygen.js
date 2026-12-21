// ssh-keygen — creates and manages authentication keys. A source node of the DAG.
const sshKeygen = {
  id: 'ssh-keygen',
  label: 'ssh-keygen',
  category: 'keys',
  tagline: 'Generate and manage SSH key pairs',
  description:
    'Creates public/private key pairs (ed25519, rsa, ecdsa), changes passphrases, prints fingerprints, converts formats and removes stale host entries from known_hosts. Its output feeds ssh-add (load the private key) and ssh-copy-id (install the public key).',
  man: 'man 1 ssh-keygen',
  files: ['~/.ssh/id_ed25519', '~/.ssh/id_ed25519.pub', '~/.ssh/known_hosts'],
  flags: [
    { flag: '-t <type>', desc: 'Key type: ed25519, rsa, ecdsa' },
    { flag: '-b <bits>', desc: 'Key size (e.g. 4096 for rsa)' },
    { flag: '-C <comment>', desc: 'Comment, usually an email' },
    { flag: '-f <file>', desc: 'Output file name' },
    { flag: '-p', desc: 'Change the passphrase of a key' },
    { flag: '-l -f <file>', desc: 'Show the fingerprint' },
    { flag: '-R <host>', desc: 'Remove a host from known_hosts' },
    { flag: '-y', desc: 'Derive the public key from a private key' },
  ],
  examples: [
    { title: 'Modern default key', cmd: 'ssh-keygen -t ed25519 -C "you@example.com"' },
    {
      title: 'RSA 4096 for legacy servers',
      cmd: 'ssh-keygen -t rsa -b 4096 -f ~/.ssh/id_rsa_legacy',
    },
    { title: 'Show fingerprint', cmd: 'ssh-keygen -lf ~/.ssh/id_ed25519.pub' },
    { title: 'Forget a changed host', cmd: 'ssh-keygen -R example.com' },
  ],
  links: [
    { to: 'ssh-add', label: 'private key to load' },
    { to: 'ssh-copy-id', label: 'public key to install' },
  ],
};

export default sshKeygen;
