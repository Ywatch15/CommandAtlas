// ssh-keyscan — collects host public keys.
const sshKeyscan = {
  id: 'ssh-keyscan',
  label: 'ssh-keyscan',
  category: 'keys',
  tagline: 'Gather public host keys',
  description:
    'Fetches the public host keys of servers without logging in. Pipe the output into known_hosts so ssh trusts a host non-interactively, which is useful for CI/CD. Always verify the fingerprints out-of-band first, because blind scanning is vulnerable to MITM.',
  man: 'man 1 ssh-keyscan',
  files: ['~/.ssh/known_hosts'],
  flags: [
    { flag: '-t <type>', desc: 'Key types to fetch (ed25519, rsa, ecdsa)' },
    { flag: '-p <port>', desc: 'Port to scan' },
    { flag: '-H', desc: 'Hash hostnames in the output' },
    { flag: '-T <sec>', desc: 'Connection timeout' },
    { flag: '-f <file>', desc: 'Read hosts from a file' },
  ],
  examples: [
    {
      title: 'Trust a host for ssh',
      cmd: 'ssh-keyscan -t ed25519 example.com >> ~/.ssh/known_hosts',
    },
    { title: 'Hashed entries', cmd: 'ssh-keyscan -H -p 2222 example.com >> ~/.ssh/known_hosts' },
    { title: 'Check a fingerprint', cmd: 'ssh-keyscan example.com 2>/dev/null | ssh-keygen -lf -' },
  ],
  links: [{ to: 'ssh', label: 'fills known_hosts' }],
};

export default sshKeyscan;
