const history = {
  id: 'history',
  label: 'history',
  category: 'shell',
  dependsOn: ['echo'],
  summary: 'Show or manipulate the list of previously typed commands.',
  syntax: 'history [-c] [-d OFFSET] [N]',
  description:
    'Lists commands you ran earlier, numbered. Combine with !N to re-run an entry, !! for the last command, or Ctrl + R for interactive reverse search.',
  flags: [
    { flag: 'N', desc: 'Show only the last N entries' },
    { flag: '-c', desc: 'Clear the history list' },
    { flag: '-d N', desc: 'Delete entry number N' },
    { flag: '-w', desc: 'Write history to the history file now' },
  ],
  examples: [
    {
      cmd: 'history 3',
      output: ' 998  ls\n 999  cd /var/log\n1000  history 3',
      note: 'Last three commands',
    },
    { cmd: '!999', output: '(re-runs cd /var/log)', note: 'Run entry 999 again' },
    { cmd: 'sudo !!', output: '', note: 'Repeat last command with sudo' },
    { cmd: 'history | grep ssh', output: ' 412  ssh alice@host', note: 'Search your history' },
  ],
  tip: 'Prefix a command with a space to keep it out of history (when HISTCONTROL=ignorespace).',
};

export default history;
