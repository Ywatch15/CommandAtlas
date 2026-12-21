// ssh-copy-id — installs your public key on a remote server.
const sshCopyId = {
  id: 'ssh-copy-id',
  label: 'ssh-copy-id',
  category: 'keys',
  tagline: 'Install your public key on a server',
  description:
    'Logs in once (usually with a password), then appends your public key from ssh-keygen to ~/.ssh/authorized_keys on the remote host. It also sets the right permissions. After that, sshd accepts key-based logins, and you can disable password auth.',
  man: 'man 1 ssh-copy-id',
  files: ['~/.ssh/id_ed25519.pub', 'remote: ~/.ssh/authorized_keys'],
  flags: [
    { flag: '-i <file>', desc: 'Public key to install' },
    { flag: '-p <port>', desc: 'Remote ssh port' },
    { flag: '-n', desc: 'Dry run: show which keys would be added' },
    { flag: '-f', desc: 'Force: skip the already-installed check' },
    { flag: '-o <opt>', desc: 'Pass an ssh option' },
  ],
  examples: [
    { title: 'Install default key', cmd: 'ssh-copy-id user@example.com' },
    {
      title: 'Specific key and port',
      cmd: 'ssh-copy-id -i ~/.ssh/id_ed25519.pub -p 2222 user@example.com',
    },
    { title: 'Dry run', cmd: 'ssh-copy-id -n user@example.com' },
  ],
  links: [{ to: 'sshd', label: 'writes authorized_keys' }],
};

export default sshCopyId;
