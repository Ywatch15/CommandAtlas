const su = {
  id: 'su',
  label: 'su',
  category: 'identity',
  dependsOn: ['whoami'],
  summary: 'Switch to another user account (substitute user).',
  syntax: 'su [OPTION]... [-] [USER [ARG]...]',
  description:
    "Starts a new shell as another user (root by default). You must know that user's password. Use the dash form for a full login shell with the target user's environment.",
  flags: [
    { flag: '-', desc: 'Login shell: reset environment, cd to home' },
    { flag: '-c CMD', desc: 'Run a single command, then exit' },
    { flag: '-s SHELL', desc: 'Use a specific shell' },
  ],
  examples: [
    { cmd: 'su -', output: 'Password:\nroot@host:~#', note: 'Become root with a login shell' },
    { cmd: 'su - bob', output: 'Password:\nbob@host:~$', note: 'Switch to user bob' },
    {
      cmd: 'su -c "systemctl restart nginx"',
      output: 'Password:',
      note: 'Run one command as root',
    },
    { cmd: 'exit', output: 'logout', note: 'Return to your original user' },
  ],
  tip: 'Run whoami after switching to confirm who you are now.',
};

export default su;
