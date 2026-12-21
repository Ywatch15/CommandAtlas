// ssh — the OpenSSH client. The hub that almost every other tool feeds into.
const ssh = {
  id: 'ssh',
  label: 'ssh',
  category: 'connect',
  tagline: 'The OpenSSH remote login client',
  description:
    'Opens an encrypted connection to an sshd server. It runs remote commands, opens interactive shells and forwards TCP ports or agents. scp, sftp and autossh all run on top of it. It reads keys from ssh-agent (loaded with ssh-add) and checks host keys against known_hosts (filled by ssh-keyscan).',
  man: 'man 1 ssh',
  files: ['~/.ssh/config', '~/.ssh/known_hosts', '~/.ssh/id_ed25519'],
  flags: [
    { flag: '-p <port>', desc: 'Connect to a non-default port' },
    { flag: '-i <file>', desc: 'Select a private key (identity file)' },
    { flag: '-L l:host:r', desc: 'Local port forwarding' },
    { flag: '-R r:host:l', desc: 'Remote port forwarding' },
    { flag: '-D <port>', desc: 'Dynamic SOCKS proxy' },
    { flag: '-J <jump>', desc: 'ProxyJump through a bastion host' },
    { flag: '-A', desc: 'Forward the authentication agent' },
    { flag: '-v', desc: 'Verbose output (repeat for more detail)' },
  ],
  examples: [
    { title: 'Basic login', cmd: 'ssh user@example.com' },
    { title: 'Custom port + key', cmd: 'ssh -p 2222 -i ~/.ssh/id_ed25519 user@example.com' },
    { title: 'Local port forward', cmd: 'ssh -L 8080:localhost:80 user@example.com' },
    { title: 'Jump through bastion', cmd: 'ssh -J bastion@gw.example.com user@10.0.0.12' },
  ],
  // Directed edges: this tool -> target tool
  links: [{ to: 'sshd', label: 'connects to :22' }],
};

export default ssh;
