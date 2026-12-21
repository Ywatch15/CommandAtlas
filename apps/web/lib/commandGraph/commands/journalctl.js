const journalctl = {
  id: 'journalctl',
  label: 'journalctl',
  category: 'logs',
  dependsOn: ['systemctl', 'grep', 'sudo'],
  summary: 'Query the systemd journal (system and service logs).',
  syntax: 'journalctl [OPTIONS] [MATCHES]',
  description:
    'Reads the binary journal collected by systemd: service output, kernel messages and authentication events in one place. Filter by unit, time, priority or boot.',
  flags: [
    { flag: '-u UNIT', desc: 'Only logs from one service' },
    { flag: '-f', desc: 'Follow new entries live' },
    { flag: '-b', desc: 'Current boot only (-b -1 = previous)' },
    { flag: '-p err', desc: 'Filter by priority' },
    { flag: '--since / --until', desc: 'Time range, e.g. "1 hour ago"' },
  ],
  examples: [
    {
      cmd: 'journalctl -u nginx -f',
      output: 'Mar 03 14:05 host nginx[812]: GET /index.html 200',
      note: 'Tail a service',
    },
    {
      cmd: 'journalctl -p err -b',
      output: 'Mar 03 09:12 host kernel: …',
      note: 'Errors since boot',
    },
    {
      cmd: 'journalctl --since "1 hour ago" | grep -i fail',
      output: 'sshd[991]: Failed password for root',
      note: 'Combine with grep',
    },
  ],
  tip: 'Free space with: sudo journalctl --vacuum-time=7d',
};

export default journalctl;
