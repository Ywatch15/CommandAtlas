const watch = {
  id: 'watch',
  label: 'watch',
  category: 'session',
  dependsOn: ['date', 'uptime'],
  summary: 'Run a command repeatedly and show the output full-screen.',
  syntax: 'watch [OPTION]... COMMAND',
  description:
    'Re-executes a command every 2 seconds (by default) and refreshes the screen, so you can observe changes live: disk usage, logs, services, load…',
  flags: [
    { flag: '-n SEC', desc: 'Interval in seconds' },
    { flag: '-d', desc: 'Highlight differences between updates' },
    { flag: '-t', desc: 'Hide the header' },
    { flag: '-e', desc: 'Stop if the command fails' },
  ],
  examples: [
    {
      cmd: 'watch -n 1 date',
      output: 'Every 1.0s: date\nMon Mar  3 14:05:09 UTC 2025',
      note: 'A live clock',
    },
    { cmd: 'watch -d uptime', output: 'Every 2.0s: uptime', note: 'See load change, highlighted' },
    {
      cmd: 'watch "df -h | grep /dev/sda1"',
      output: '/dev/sda1  50G  21G  27G  44% /',
      note: 'Monitor disk space',
    },
  ],
  tip: 'Quote pipes so watch—not your shell—runs the whole pipeline.',
};

export default watch;
