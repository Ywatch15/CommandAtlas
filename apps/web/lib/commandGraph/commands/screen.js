const screen = {
  id: 'screen',
  label: 'screen',
  category: 'session',
  dependsOn: ['export', 'clear'],
  summary: 'Terminal multiplexer: persistent, detachable sessions.',
  syntax: 'screen [-S name] [-r name] [-ls]',
  description:
    'Runs shells inside sessions that keep living after you disconnect. Start a long job over SSH, detach, log out and re-attach later.',
  flags: [
    { flag: '-S NAME', desc: 'Create a named session' },
    { flag: '-ls', desc: 'List sessions' },
    { flag: '-r NAME', desc: 'Re-attach to a session' },
    { flag: 'Ctrl+a d', desc: 'Detach from the current session' },
  ],
  examples: [
    { cmd: 'screen -S build', output: '(new window opens)', note: 'Start a named session' },
    { cmd: 'screen -ls', output: '1234.build\t(Detached)', note: 'List sessions' },
    { cmd: 'screen -r build', output: '', note: 'Resume it' },
  ],
  tip: 'Modern alternative with panes and a richer config: tmux.',
};

export default screen;
