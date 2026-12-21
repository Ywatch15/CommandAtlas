const clear = {
  id: 'clear',
  label: 'clear',
  category: 'shell',
  dependsOn: ['echo'],
  summary: 'Clear the terminal screen.',
  syntax: 'clear [-x]',
  description:
    'Wipes the visible terminal output and moves the prompt to the top. After lots of echo or log output, clear gives you a clean slate. Shortcut: Ctrl + L.',
  flags: [
    { flag: '-x', desc: 'Do not clear the scrollback buffer' },
    { flag: '-T TERM', desc: 'Use the given terminal type' },
  ],
  examples: [
    { cmd: 'clear', output: '', note: 'Clear the screen' },
    { cmd: 'clear -x', output: '', note: 'Clear but keep scrollback' },
    { cmd: 'printf "\\033c"', output: '', note: 'Full terminal reset via escape code' },
  ],
  tip: 'Ctrl + L works in almost every shell and even mid-command.',
};

export default clear;
