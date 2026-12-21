const exportCmd = {
  id: 'export',
  label: 'export',
  category: 'shell',
  dependsOn: ['echo', 'env'],
  summary: 'Mark shell variables to be inherited by child processes.',
  syntax: 'export [-n] [NAME[=VALUE]]...',
  description:
    'A shell builtin. A normal variable only lives in the current shell; export copies it into the environment of every program you launch afterwards, so env and other tools can see it.',
  flags: [
    { flag: '-p', desc: 'List all exported variables' },
    { flag: '-n NAME', desc: 'Remove the export attribute' },
    { flag: '-f', desc: 'Export functions (bash)' },
  ],
  examples: [
    { cmd: 'export EDITOR=vim', output: '', note: 'Set and export in one step' },
    { cmd: 'export PATH="$PATH:$HOME/bin"', output: '', note: 'Extend PATH' },
    { cmd: 'echo $EDITOR', output: 'vim', note: 'Verify the value' },
    { cmd: 'export -p', output: 'declare -x EDITOR="vim"\n…', note: 'See everything exported' },
  ],
  tip: 'Put exports in ~/.bashrc or ~/.zshrc to make them permanent.',
};

export default exportCmd;
