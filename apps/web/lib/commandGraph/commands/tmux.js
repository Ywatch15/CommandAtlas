const tmux = {
  id: 'tmux',
  label: 'tmux',
  category: 'session',
  dependsOn: ['screen'],
  summary: 'Terminal multiplexer with windows, panes and sessions.',
  syntax: 'tmux [new|attach|ls|kill-session] [-t name]',
  description:
    'Splits one terminal into many panes and windows and keeps everything alive in the background. The default prefix key is Ctrl + b.',
  flags: [
    { flag: 'new -s NAME', desc: 'New named session' },
    { flag: 'attach -t NAME', desc: 'Attach to a session' },
    { flag: 'Ctrl+b %  /  "', desc: 'Split vertically / horizontally' },
    { flag: 'Ctrl+b d', desc: 'Detach' },
  ],
  examples: [
    { cmd: 'tmux new -s dev', output: '(session "dev" starts)', note: 'Start a session' },
    { cmd: 'tmux ls', output: 'dev: 2 windows (created Mon Mar  3 14:00)', note: 'List sessions' },
    { cmd: 'tmux attach -t dev', output: '', note: 'Return to a session' },
    { cmd: 'tmux kill-session -t dev', output: '', note: 'Close it' },
  ],
  tip: 'Pair with watch in a split pane for a live dashboard.',
};

export default tmux;
