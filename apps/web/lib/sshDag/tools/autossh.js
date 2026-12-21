// autossh — keeps ssh sessions and tunnels alive.
const autossh = {
  id: 'autossh',
  label: 'autossh',
  category: 'connect',
  tagline: 'Supervise and auto-restart ssh tunnels',
  description:
    "A wrapper that starts an ssh process and restarts it when the connection drops or stalls. It is ideal for persistent reverse tunnels and port forwards. Combine it with ServerAliveInterval and set -M 0 to rely on ssh's own keep-alives.",
  man: 'man 1 autossh',
  files: ['~/.ssh/config', '/etc/systemd/system/autossh-tunnel.service'],
  flags: [
    { flag: '-M <port>', desc: 'Monitor port (0 disables it; use ServerAlive options)' },
    { flag: '-f', desc: 'Run in the background' },
    { flag: 'AUTOSSH_GATETIME', desc: 'Seconds a connection must last to count as started' },
    { flag: 'AUTOSSH_POLL', desc: 'Seconds between connection checks' },
    { flag: 'AUTOSSH_LOGFILE', desc: 'Write logs to a file' },
  ],
  examples: [
    {
      title: 'Persistent local forward',
      cmd: 'autossh -M 0 -f -N -L 8080:localhost:80 -o ServerAliveInterval=30 -o ServerAliveCountMax=3 user@example.com',
    },
    {
      title: 'Persistent reverse tunnel',
      cmd: 'autossh -M 0 -N -R 2222:localhost:22 -o ServerAliveInterval=30 user@vps.example.com',
    },
  ],
  links: [{ to: 'ssh', label: 'supervises & restarts' }],
};

export default autossh;
