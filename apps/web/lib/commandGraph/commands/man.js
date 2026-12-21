const man = {
  id: 'man',
  label: 'man',
  category: 'shell',
  dependsOn: [],
  summary: 'Open the manual page for a command.',
  syntax: 'man [OPTION]... [SECTION] PAGE...',
  description:
    'The built-in documentation viewer. Every command in this graph has a man page describing all options, exit codes and examples. Inside the pager press / to search, n for next match and q to quit.',
  flags: [
    { flag: '-k KEYWORD', desc: 'Search page names and descriptions (apropos)' },
    { flag: '-f NAME', desc: 'One-line description (whatis)' },
    { flag: '-s N', desc: 'Pick a manual section, e.g. 5 for file formats' },
  ],
  examples: [
    {
      cmd: 'man grep',
      output: 'GREP(1)   User Commands   GREP(1)\n…',
      note: 'Read the grep manual',
    },
    {
      cmd: 'man -k network',
      output: 'ip (8) - show / manipulate routing…',
      note: 'Search all pages',
    },
    { cmd: 'man 5 crontab', output: 'CRONTAB(5) …', note: 'Open a specific section' },
  ],
  tip: 'Short on time? Try "command --help" or "tldr command".',
};

export default man;
