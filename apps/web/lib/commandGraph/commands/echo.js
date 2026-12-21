const echo = {
  id: 'echo',
  label: 'echo',
  category: 'text',
  dependsOn: [],
  summary: 'Display a line of text or the value of a variable.',
  syntax: 'echo [OPTION]... [STRING]...',
  description:
    'Writes its arguments to standard output followed by a newline. It is the simplest way to print messages, inspect variables and feed text into pipes.',
  flags: [
    { flag: '-n', desc: 'Do not print the trailing newline' },
    { flag: '-e', desc: 'Interpret backslash escapes such as \\n and \\t' },
    { flag: '-E', desc: 'Disable escape interpretation (default)' },
  ],
  examples: [
    { cmd: 'echo "Hello, World"', output: 'Hello, World', note: 'Print a string' },
    { cmd: 'echo $HOME', output: '/home/alice', note: 'Print a variable' },
    { cmd: 'echo -e "a\\tb\\nc"', output: 'a    b\nc', note: 'Use escape sequences' },
    { cmd: 'echo "log line" >> app.log', output: '', note: 'Append text to a file' },
  ],
  tip: 'Always quote variables ("$VAR") to preserve whitespace.',
};

export default echo;
