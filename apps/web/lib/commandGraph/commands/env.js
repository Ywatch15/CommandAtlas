const env = {
  id: 'env',
  label: 'env',
  category: 'shell',
  dependsOn: [],
  summary: 'Print the environment or run a command inside a modified one.',
  syntax: 'env [OPTION]... [NAME=VALUE]... [COMMAND [ARG]...]',
  description:
    'With no arguments env lists every environment variable of the current process. With NAME=VALUE pairs and a command, it runs that command with a temporary, modified environment without touching your shell.',
  flags: [
    { flag: '-i', desc: 'Start with an empty environment' },
    { flag: '-u NAME', desc: 'Remove NAME from the environment' },
    { flag: '-0', desc: 'End each line with NUL, not newline' },
  ],
  examples: [
    {
      cmd: 'env',
      output: 'SHELL=/bin/bash\nHOME=/home/alice\nLANG=en_US.UTF-8\n…',
      note: 'List variables',
    },
    { cmd: 'env NODE_ENV=production node app.js', output: '', note: 'Run with a one-off variable' },
    { cmd: 'env -i bash --noprofile', output: '', note: 'Start a clean shell' },
  ],
  tip: 'Use "#!/usr/bin/env python3" as a portable shebang.',
};

export default env;
