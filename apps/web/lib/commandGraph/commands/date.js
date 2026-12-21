const date = {
  id: 'date',
  label: 'date',
  category: 'system',
  dependsOn: [],
  summary: 'Print or set the system date and time.',
  syntax: 'date [OPTION]... [+FORMAT]',
  description:
    'Shows the current date and time in many formats, converts between timestamps and human dates, and (as root) sets the system clock. Great for timestamps in scripts and log file names.',
  flags: [
    { flag: '+FORMAT', desc: 'Custom output, e.g. +%Y-%m-%d' },
    { flag: '-u', desc: 'Use UTC instead of local time' },
    { flag: '-d STRING', desc: 'Display the time described by STRING' },
    { flag: '-I', desc: 'ISO 8601 output' },
  ],
  examples: [
    { cmd: 'date', output: 'Mon Mar  3 14:05:09 UTC 2025', note: 'Current date and time' },
    { cmd: 'date +%Y-%m-%d', output: '2025-03-03', note: 'Formatted date' },
    { cmd: 'date -d "yesterday" +%F', output: '2025-03-02', note: 'Relative date' },
    { cmd: 'date +%s', output: '1741010709', note: 'Unix timestamp' },
  ],
  tip: 'Build backup names with: tar czf backup-$(date +%F).tgz data/',
};

export default date;
