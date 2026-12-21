// sshd — the OpenSSH server daemon. The sink of the DAG.
const sshd = {
  id: 'sshd',
  label: 'sshd',
  category: 'server',
  tagline: 'The OpenSSH server daemon',
  description:
    'Listens for incoming connections (port 22 by default), authenticates users against authorized_keys or passwords, and spawns shells, SFTP subsystems and forwarding channels. It is the final destination of ssh, scp, sftp, autossh and ssh-copy-id traffic.',
  man: 'man 8 sshd',
  files: ['/etc/ssh/sshd_config', '/etc/ssh/ssh_host_ed25519_key', '~/.ssh/authorized_keys'],
  flags: [
    { flag: '-t', desc: 'Test configuration and exit' },
    { flag: '-T', desc: 'Dump the effective configuration' },
    { flag: '-D', desc: 'Do not detach (run in foreground)' },
    { flag: '-d', desc: 'Debug mode (single connection, verbose)' },
    { flag: '-p <port>', desc: 'Listen on a specific port' },
    { flag: '-f <file>', desc: 'Use an alternative config file' },
  ],
  examples: [
    { title: 'Validate config before reload', cmd: 'sudo sshd -t' },
    { title: 'Show effective config', cmd: "sudo sshd -T | grep -i -E 'permitroot|passwordauth'" },
    { title: 'Restart service (systemd)', cmd: 'sudo systemctl restart sshd' },
    { title: 'Debug on a spare port', cmd: 'sudo /usr/sbin/sshd -D -d -p 2222' },
  ],
  links: [],
};

export default sshd;
