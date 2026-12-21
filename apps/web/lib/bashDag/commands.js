// commands.js — the data behind the DAG.
// Every node is a shell command, every edge is a directed "feeds into / enables" relationship.
// The graph MUST stay acyclic — dag.js validates this at import time.

export const CATEGORIES = {
  core: { label: 'Shell', color: '#a78bfa' },
  config: { label: 'Configuration', color: '#22d3ee' },
  navigate: { label: 'Navigation', color: '#34d399' },
  inspect: { label: 'Introspection', color: '#fbbf24' },
  execute: { label: 'Execution', color: '#f472b6' },
  jobs: { label: 'Job control', color: '#fb923c' },
};

export const COMMANDS = [
  {
    id: 'bash',
    category: 'core',
    kind: 'program',
    summary: 'The Bourne-Again SHell itself — the root process every other command lives inside.',
    syntax: 'bash [options] [script [args]]',
    example: 'bash -c "echo hello from a subshell"',
    notes: [
      'Starts an interactive shell, or runs a script / -c string.',
      'Owns the environment, job table, options and readline state.',
      'Everything else in this graph is a builtin it provides, or an external program it launches.',
    ],
  },
  {
    id: 'set',
    category: 'config',
    kind: 'builtin',
    summary: 'Sets or unsets shell options and positional parameters.',
    syntax: 'set [-abefhkmnptuvxBCHP] [-o option-name] [--] [arg ...]',
    example: 'set -euo pipefail',
    notes: [
      '-e exits on error, -u errors on unset variables, -x traces every command.',
      '-o pipefail makes a pipeline fail if any stage fails.',
      '"set -- a b c" replaces $1 $2 $3.',
    ],
  },
  {
    id: 'shopt',
    category: 'config',
    kind: 'builtin',
    summary:
      'Toggles Bash-specific optional behaviours (the "shell options" set -o does not cover).',
    syntax: 'shopt [-pqsu] [-o] [optname ...]',
    example: 'shopt -s globstar autocd cdspell',
    notes: [
      '-s enables, -u disables, -p prints current state.',
      'globstar enables **, autocd lets you type a dir name to cd.',
      'cdspell silently fixes small typos in cd paths.',
    ],
  },
  {
    id: 'bind',
    category: 'config',
    kind: 'builtin',
    summary: 'Binds key sequences to Readline functions or macros.',
    syntax: 'bind [-lpsvPSVX] [-m keymap] [-f file] [-q name] [keyseq:function]',
    example: 'bind \'"\\e[A": history-search-backward\'',
    notes: [
      'Customise line editing: arrows, Ctrl-keys, macros.',
      'bind -P lists every function and its current binding.',
      'Persist bindings in ~/.inputrc.',
    ],
  },
  {
    id: 'cd',
    category: 'navigate',
    kind: 'builtin',
    summary: 'Changes the current working directory of the shell.',
    syntax: 'cd [-L|[-P [-e]]] [dir]',
    example: 'cd ~/projects && cd -',
    notes: [
      'No argument jumps to $HOME, "cd -" returns to $OLDPWD.',
      "Must be a builtin — a child process could not change the parent shell's directory.",
      'Searches $CDPATH for relative names.',
    ],
  },
  {
    id: 'pwd',
    category: 'navigate',
    kind: 'builtin',
    summary: 'Prints the absolute path of the current working directory.',
    syntax: 'pwd [-LP]',
    example: 'pwd -P   # resolve symlinks',
    notes: [
      '-L (default) prints the logical path, -P the physical one.',
      'Reads the $PWD variable that cd keeps up to date.',
    ],
  },
  {
    id: 'type',
    category: 'inspect',
    kind: 'builtin',
    summary:
      'Tells you how Bash would interpret a name: alias, keyword, function, builtin or file.',
    syntax: 'type [-afptP] name [name ...]',
    example: 'type -a echo',
    notes: [
      '-a lists every match in lookup order.',
      '-t prints just one word: alias | keyword | function | builtin | file.',
      'More accurate than which because it knows about shell internals.',
    ],
  },
  {
    id: 'which',
    category: 'inspect',
    kind: 'external',
    summary: 'Locates an executable on $PATH. An external program — not a Bash builtin.',
    syntax: 'which [-a] program ...',
    example: 'which -a python3',
    notes: [
      'Only searches $PATH, so it cannot see aliases or builtins (use type for that).',
      '-a prints every match instead of the first.',
      'Handy to see which binary exec / a plain command will actually run.',
    ],
  },
  {
    id: 'source',
    category: 'execute',
    kind: 'builtin',
    summary: 'Reads and executes a file in the CURRENT shell (alias: a single dot).',
    syntax: 'source filename [arguments]   |   . filename',
    example: 'source ~/.bashrc',
    notes: [
      'No subshell: variables, functions and cd in the file persist.',
      'Searches $PATH when the name has no slash.',
      'Honours the options configured with set / shopt.',
    ],
  },
  {
    id: 'eval',
    category: 'execute',
    kind: 'builtin',
    summary: 'Joins its arguments into one string, then executes that string as a command.',
    syntax: 'eval [arg ...]',
    example: 'cmd="ls -la"; eval "$cmd"',
    notes: [
      'Expansion happens twice — powerful and dangerous with untrusted input.',
      'Commonly used for tools that emit shell code: eval "$(ssh-agent)".',
    ],
  },
  {
    id: 'exec',
    category: 'execute',
    kind: 'builtin',
    summary: 'Replaces the shell process with a command — no new process, no return.',
    syntax: 'exec [-cl] [-a name] [command [arguments]]',
    example: 'exec python3 server.py',
    notes: [
      'Without a command, it only applies redirections to the current shell.',
      'Great for wrapper scripts: the final program becomes PID-preserving.',
      'If it succeeds, nothing after it ever runs.',
    ],
  },
  {
    id: 'jobs',
    category: 'jobs',
    kind: 'builtin',
    summary: "Lists the shell's active background and stopped jobs.",
    syntax: 'jobs [-lnprs] [jobspec ...]',
    example: 'jobs -l',
    notes: [
      'Shows [id], state (Running / Stopped / Done) and the command.',
      '-l adds PIDs, -r only running, -s only stopped.',
      'Job ids (%1, %%, %+) are accepted by fg, bg and kill.',
    ],
  },
  {
    id: 'fg',
    category: 'jobs',
    kind: 'builtin',
    summary: 'Brings a background or stopped job to the foreground.',
    syntax: 'fg [jobspec]',
    example: 'fg %2',
    notes: [
      'Gives the job the terminal; Ctrl-C and Ctrl-Z now target it.',
      'Defaults to the "current" job (the one marked +).',
    ],
  },
  {
    id: 'bg',
    category: 'jobs',
    kind: 'builtin',
    summary: 'Resumes a stopped job and keeps it running in the background.',
    syntax: 'bg [jobspec ...]',
    example: 'sleep 100  # Ctrl-Z, then:\nbg',
    notes: [
      'Same effect as launching a command with a trailing &.',
      'Pair with disown or nohup to survive logout.',
    ],
  },
];

// Directed edges: from → to ("from" feeds / enables "to").
export const EDGES = [
  { from: 'bash', to: 'set', label: 'configures options' },
  { from: 'bash', to: 'shopt', label: 'toggles behaviours' },
  { from: 'bash', to: 'bind', label: 'readline keys' },
  { from: 'bash', to: 'type', label: 'resolves names' },
  { from: 'bash', to: 'jobs', label: 'owns job table' },
  { from: 'shopt', to: 'cd', label: 'autocd · cdspell' },
  { from: 'cd', to: 'pwd', label: 'updates $PWD' },
  { from: 'type', to: 'which', label: 'builtin → external' },
  { from: 'set', to: 'source', label: 'options apply to scripts' },
  { from: 'source', to: 'eval', label: 'file → string' },
  { from: 'eval', to: 'exec', label: 'eval "exec …"' },
  { from: 'which', to: 'exec', label: 'binary that will run' },
  { from: 'jobs', to: 'fg', label: 'pick a job' },
  { from: 'jobs', to: 'bg', label: 'pick a job' },
];
