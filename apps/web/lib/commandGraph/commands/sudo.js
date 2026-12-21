const sudo = {
  id: 'sudo',
  label: 'sudo',
  category: 'identity',
  dependsOn: ['whoami', 'su'],
  summary: 'Run a command as another user, usually root.',
  syntax: 'sudo [OPTION]... COMMAND',
  description:
    'Grants temporary elevated privileges to a single command, based on rules in /etc/sudoers. Unlike su it uses YOUR password and logs every use, which makes it the safer default for administration.',
  flags: [
    { flag: '-u USER', desc: 'Run as USER instead of root' },
    { flag: '-i', desc: 'Start a root login shell' },
    { flag: '-l', desc: 'List what you are allowed to run' },
    { flag: '-k', desc: 'Forget cached credentials' },
  ],
  examples: [
    { cmd: 'sudo apt update', output: '[sudo] password for alice:', note: 'Admin task as root' },
    { cmd: 'sudo -u postgres psql', output: 'psql (16.2)', note: 'Run as another user' },
    { cmd: 'sudo -l', output: 'User alice may run: (ALL) ALL', note: 'Check your permissions' },
    { cmd: 'sudo !!', output: '', note: 'Re-run the previous command as root' },
  ],
  tip: 'Edit sudoers only with "sudo visudo" – it validates syntax before saving.',
};

export default sudo;
