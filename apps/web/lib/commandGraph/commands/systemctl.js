const systemctl = {
  id: 'systemctl',
  label: 'systemctl',
  category: 'system',
  dependsOn: ['sudo'],
  summary: 'Control the systemd service manager.',
  syntax: 'systemctl [OPTIONS] COMMAND [UNIT...]',
  description:
    'Starts, stops, restarts, enables and inspects services (units) on systemd-based distributions. Changing state generally needs sudo; reading status does not.',
  flags: [
    { flag: 'start / stop / restart', desc: 'Change a running service' },
    { flag: 'enable / disable', desc: 'Toggle start-at-boot' },
    { flag: 'status', desc: 'Show state and recent logs' },
    { flag: 'list-units --failed', desc: 'Show failed units' },
  ],
  examples: [
    {
      cmd: 'systemctl status nginx',
      output:
        '● nginx.service - A high performance web server\n   Active: active (running) since Mon 2025-03-03',
      note: 'Inspect a service',
    },
    { cmd: 'sudo systemctl restart nginx', output: '', note: 'Restart it' },
    {
      cmd: 'sudo systemctl enable --now docker',
      output: 'Created symlink …',
      note: 'Enable at boot and start now',
    },
    { cmd: 'systemctl --failed', output: '0 loaded units listed.', note: 'Anything broken?' },
  ],
  tip: 'Follow up with journalctl -u SERVICE to read the service logs.',
};

export default systemctl;
