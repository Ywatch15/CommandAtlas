const alias = {
  id: 'alias',
  label: 'alias',
  category: 'shell',
  dependsOn: ['export'],
  summary: 'Create shortcuts for long commands.',
  syntax: "alias [NAME[='COMMAND']]...",
  description:
    'Defines a short name that the shell expands into a longer command. Aliases only exist in the current shell unless you save them in your shell config file. Remove one with unalias.',
  flags: [
    { flag: '-p', desc: 'Print all aliases in reusable form' },
    { flag: '(none)', desc: 'List all current aliases' },
  ],
  examples: [
    { cmd: "alias ll='ls -alF'", output: '', note: 'Create a shortcut' },
    { cmd: "alias gs='git status'", output: '', note: 'Git shortcut' },
    { cmd: 'alias', output: "alias ll='ls -alF'\nalias gs='git status'", note: 'List aliases' },
    { cmd: 'unalias ll', output: '', note: 'Remove an alias' },
  ],
  tip: 'Bypass an alias once by prefixing a backslash: \\ls',
};

export default alias;
