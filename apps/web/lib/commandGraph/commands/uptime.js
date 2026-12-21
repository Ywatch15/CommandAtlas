const uptime = {
  id: 'uptime',
  label: 'uptime',
  category: 'system',
  dependsOn: ['date'],
  summary: 'Show how long the system has been running and its load.',
  syntax: 'uptime [OPTION]',
  description:
    'Prints the current time, how long the machine has been up, how many users are logged in and the load average for the last 1, 5 and 15 minutes. A quick health check.',
  flags: [
    { flag: '-p', desc: 'Pretty, human readable uptime' },
    { flag: '-s', desc: 'Show the time the system booted' },
  ],
  examples: [
    {
      cmd: 'uptime',
      output: ' 14:05:09 up 12 days, 3:41, 2 users, load average: 0.21, 0.34, 0.30',
      note: 'Full summary',
    },
    { cmd: 'uptime -p', output: 'up 1 week, 5 days, 3 hours', note: 'Friendly format' },
    { cmd: 'uptime -s', output: '2025-02-19 10:24:11', note: 'Boot time' },
  ],
  tip: 'Load average above your CPU core count means the machine is saturated.',
};

export default uptime;
