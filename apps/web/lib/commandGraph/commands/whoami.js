const whoami = {
  id: 'whoami',
  label: 'whoami',
  category: 'identity',
  dependsOn: [],
  summary: 'Print the user name of the current effective user.',
  syntax: 'whoami [OPTION]',
  description:
    'Prints the name of the user the shell is currently acting as. It is the first thing to check before using su or sudo, because it tells you which privileges your commands will run with.',
  flags: [
    { flag: '--help', desc: 'Show help and exit' },
    { flag: '--version', desc: 'Show version and exit' },
  ],
  examples: [
    { cmd: 'whoami', output: 'alice', note: 'Show the current user' },
    { cmd: 'sudo whoami', output: 'root', note: 'Confirm sudo elevates you to root' },
    { cmd: 'id -un', output: 'alice', note: 'Equivalent using id' },
  ],
  tip: 'In scripts, prefer "$(whoami)" or "$USER" to branch on who is running.',
};

export default whoami;
