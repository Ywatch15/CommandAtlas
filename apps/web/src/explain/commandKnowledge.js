// Offline command corpus for Explain Command 2.0.
// Flag DSL (one per line):  "-r -R --recursive :: description [!high|!med]"
//   - `--lines=N` / `-n=N`  -> the flag takes a value (label N)
//   - `-NUM :: text`        -> numeric flag like `head -5` / `gzip -9`

function parseFlagLines(text = '') {
  const flags = {};
  let numeric = null;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const idx = line.indexOf(' :: ');
    if (idx === -1) continue;
    const lhs = line.slice(0, idx).trim();
    let desc = line.slice(idx + 4).trim();
    let risk = null;
    const m = desc.match(/\s!(high|med)$/);
    if (m) {
      risk = m[1];
      desc = desc.slice(0, m.index).trim();
    }
    if (lhs === '-NUM') {
      numeric = desc;
      continue;
    }
    let arg = null;
    const names = [];
    for (const part of lhs.split(/\s+/)) {
      const [n, a] = part.split('=');
      names.push(n);
      if (a) arg = a;
    }
    const def = { names, desc, arg, risk, canon: names.map((n) => n.replace(/^-+/, '')) };
    for (const n of names) flags[n] = def;
  }
  return { flags, numeric };
}

export const KB = Object.create(null);

function cmd(names, summary, flagText = '', opts = {}) {
  const list = names.split(' ');
  const { flags, numeric } = parseFlagLines(flagText);
  const entry = { name: list[0], summary, flags, numeric, kind: 'command', ...opts };
  if (opts.sub) {
    entry.sub = {};
    for (const [k, v] of Object.entries(opts.sub)) {
      const [s, ft, o] = v;
      const p = parseFlagLines(ft || '');
      entry.sub[k] = { summary: s, flags: p.flags, numeric: p.numeric, ...(o || {}) };
    }
  }
  for (const n of list) KB[n] = entry;
  return entry;
}

export const SIGNALS = {
  1: ['HUP', 'Hangup — usually "reload your config"'],
  2: ['INT', 'Interrupt — same as Ctrl+C'],
  3: ['QUIT', 'Quit — dumps core, then exits'],
  6: ['ABRT', 'Abort — crash on purpose'],
  9: ['KILL', 'SIGKILL — kernel nukes it instantly. No cleanup handlers, no flushing, no goodbye'],
  10: ['USR1', 'User-defined signal 1'],
  12: ['USR2', 'User-defined signal 2'],
  15: ['TERM', 'SIGTERM — polite "please shut down". The process can clean up first'],
  18: ['CONT', 'Continue a stopped process'],
  19: ['STOP', 'Freeze the process (cannot be caught)'],
  20: ['TSTP', 'Terminal stop — same as Ctrl+Z'],
};
export const SIGNAL_BY_NAME = Object.fromEntries(
  Object.entries(SIGNALS).map(([num, [name]]) => [name, Number(num)])
);

/* ───────────────────────── Shell builtins & keywords ───────────────────────── */
const builtin = (names, summary, flagText = '', opts = {}) =>
  cmd(names, summary, flagText, { kind: 'builtin', base: 2, ...opts });

builtin(
  'cd',
  'Change directory. `cd -` jumps to the previous one.',
  '-L :: Follow symlinks logically\n-P :: Use the physical directory structure',
  { args: ['Directory'], base: 0 }
);
builtin(
  'echo',
  'Print text to stdout.',
  '-n :: No trailing newline\n-e :: Interpret backslash escapes\n-E :: Never interpret backslash escapes',
  { args: ['Text to print'], base: 1 }
);
builtin('printf', 'Formatted print — echo with a format string.', '', {
  args: ['Format string', 'Value'],
  base: 1,
});
builtin(
  'pwd',
  'Print the current working directory.',
  '-L :: Logical path (default)\n-P :: Physical path, symlinks resolved',
  { base: 0 }
);
builtin(
  'export',
  'Mark variables so child processes inherit them.',
  '-n :: Remove the export flag\n-p :: List exported vars',
  { args: ['VAR[=value]'] }
);
builtin(
  'unset',
  'Delete a shell variable or function.',
  '-v :: Treat names as variables\n-f :: Treat names as functions',
  { args: ['Name'] }
);
builtin('alias', 'Define a command shortcut.', '-p :: Print all aliases', { args: ['name=value'] });
builtin('source .', 'Run a file in the CURRENT shell (so its env changes stick).', '', {
  args: ['Script file'],
  base: 25,
});
builtin('exit', 'Leave the shell with an exit code.', '', { args: ['Exit code'], base: 0 });
builtin(
  'set',
  'Toggle shell options (`set -euo pipefail` = fail fast mode).',
  '-e :: Exit on first failing command\n-u :: Error on unset variables\n-x :: Trace every command\n-o=OPTION :: Enable a named option (e.g. pipefail)\n+e :: Disable exit-on-error',
  { base: 2 }
);
builtin(
  'read',
  'Read a line of stdin into a variable.',
  '-r :: Raw — do not eat backslashes\n-p=PROMPT :: Show a prompt\n-s :: Silent input (passwords)\n-n=N :: Read N chars',
  { args: ['Variable'] }
);
builtin(
  'test [ [[',
  'Evaluate a condition. Exit code 0 = true.',
  '-f :: True if a regular file exists\n-d :: True if a directory exists\n-e :: True if the path exists\n-z :: True if the string is empty\n-n :: True if the string is non-empty\n-r :: True if readable\n-w :: True if writable\n-x :: True if executable\n-s :: True if non-empty file\n-L :: True if symlink',
  { base: 0 }
);
builtin('true false', 'Do nothing, exit 0 (true) or 1 (false).', '', { base: 0 });
builtin(':', 'No-op builtin. Always succeeds.', '', { base: 0 });
builtin('eval', 'Re-parse a string AS shell code and run it. Powerful, easy to abuse.', '', {
  base: 50,
});
builtin(
  'exec',
  'Replace the shell process with a command (no return).',
  '-c :: Clear the environment\n-l :: Login shell semantics\n-a=NAME :: Set argv[0]',
  { kind: 'wrapper', wrapper: true, base: 20 }
);
builtin(
  'command',
  'Run a command bypassing aliases/functions. `-v` = "where is it?"',
  '-v :: Print how the name resolves\n-V :: Verbose resolution\n-p :: Use a default PATH',
  { kind: 'wrapper', wrapper: true, base: 2 }
);
builtin('time', 'Time how long a command takes.', '-p :: POSIX output format', {
  kind: 'wrapper',
  wrapper: true,
  base: 0,
});
builtin(
  'type',
  'Show how a name would be interpreted.',
  '-a :: Show all matches\n-t :: Print only the type',
  { base: 0 }
);
builtin('trap', 'Run code when the shell gets a signal or exits.', '-l :: List signals', {
  base: 5,
});
builtin('wait', 'Block until background jobs finish.', '', { base: 0 });
builtin('shift', 'Shift positional parameters left.', '', { base: 0 });
builtin(
  'local declare',
  'Declare variables with attributes.',
  '-r :: Read-only\n-x :: Export\n-a :: Indexed array\n-A :: Associative array\n-i :: Integer',
  { base: 0 }
);
builtin('umask', 'Set the default permission mask for new files.', '-S :: Symbolic output', {
  base: 8,
});
builtin(
  'history',
  'Show or manage shell history.',
  '-c :: Clear history !med\n-d=N :: Delete entry N',
  { base: 3 }
);
builtin('jobs fg bg', 'Manage background jobs.', '-l :: Include PIDs', { base: 0 });
builtin(
  'ulimit',
  'Show or set resource limits.',
  '-a :: All limits\n-n=N :: Max open files\n-u=N :: Max user processes',
  { base: 5 }
);

const keyword = (names, summary) => cmd(names, summary, '', { kind: 'keyword', base: 0 });
keyword('for', 'Loop over a list of words. Body runs between `do` and `done`.');
keyword('while until', 'Loop while (or until) a command succeeds.');
keyword('do', 'Opens the body of a loop.');
keyword('done', 'Closes a loop body.');
keyword('if', 'Run a test command; branch on its exit code.');
keyword('then', 'Opens the "test passed" branch.');
keyword('elif else', 'Alternative branch of an `if`.');
keyword('fi', 'Closes an `if` block.');
keyword('case', 'Pattern-match a value against several branches.');
keyword('esac', 'Closes a `case` block.');
keyword('in', 'Separates the loop variable from its word list.');
keyword('{ }', 'Group commands in the current shell.');
export const PREFIX_KEYWORDS = new Set([
  'if',
  'then',
  'elif',
  'else',
  'do',
  'while',
  'until',
  '!',
  '{',
]);

/* ───────────────────────── Wrappers (delegation) ───────────────────────── */
cmd(
  'sudo',
  'Run the next command as root (or another user).',
  `
-u --user=USER :: Run as USER instead of root
-g --group=GROUP :: Run with GROUP as primary group
-E --preserve-env :: Keep your environment variables
-i --login :: Start a login shell as the target user
-s --shell :: Run a shell as the target user
-H --set-home :: Set $HOME to the target user's home
-n --non-interactive :: Never prompt (fail if a password is needed)
-k --reset-timestamp :: Forget cached credentials
-S --stdin :: Read the password from stdin
-b --background :: Run in the background
-l --list :: List what you're allowed to run
-v --validate :: Refresh the cached credentials
-e --edit :: Edit files as root via $EDITOR
-A --askpass :: Use a helper to ask for the password
-p --prompt=PROMPT :: Custom password prompt
-h --host=HOST :: Run on HOST
-C --close-from=N :: Close fds >= N
-D --chdir=DIR :: Change directory first
`,
  { kind: 'wrapper', wrapper: true, base: 10 }
);

cmd(
  'doas',
  'OpenBSD-style sudo. Run the next command with elevated rights.',
  '-u=USER :: Run as USER\n-n :: Non-interactive\n-s :: Run a shell\n-C=CONFIG :: Check config',
  { kind: 'wrapper', wrapper: true, base: 10 }
);

cmd(
  'xargs',
  'Turn stdin lines into arguments for another command.',
  `
-0 --null :: Items are NUL-separated (pair with find -print0)
-I=REPL -i=REPL :: Replace REPL in the command with each item
-n=N --max-args=N :: Use at most N args per invocation
-P=N --max-procs=N :: Run up to N processes in parallel
-r --no-run-if-empty :: Skip running if stdin is empty
-t --verbose :: Print each command before running
-p --interactive :: Ask before every run
-d=DELIM --delimiter=DELIM :: Custom input delimiter
-L=N :: Use at most N input lines per command
-s=N --max-chars=N :: Max command line length
-a=FILE --arg-file=FILE :: Read items from FILE instead of stdin
-E=EOF :: Logical end-of-input string
`,
  { kind: 'wrapper', wrapper: true, base: 12 }
);

cmd(
  'watch',
  'Re-run a command every N seconds and show the output live.',
  `
-n=SECONDS --interval=SECONDS :: Seconds between runs (default 2)
-d --differences :: Highlight what changed between runs
-t --no-title :: Hide the header
-e --errexit :: Stop if the command fails
-x --exec :: Pass the command to exec instead of sh -c
-c --color :: Interpret ANSI colors
-g --chgexit :: Exit when the output changes
-b --beep :: Beep if the command fails
-p --precise :: Run exactly every interval
-w --no-wrap :: Don't wrap long lines
`,
  { kind: 'wrapper', wrapper: true, base: 5 }
);

cmd(
  'nohup',
  'Run a command immune to hangups (survives closing the terminal). Output goes to nohup.out.',
  '',
  { kind: 'wrapper', wrapper: true, base: 8 }
);
cmd(
  'timeout',
  'Kill a command if it runs longer than DURATION.',
  `
-s=SIGNAL --signal=SIGNAL :: Signal to send on timeout (default TERM)
-k=DURATION --kill-after=DURATION :: Send SIGKILL if still alive after this long
-v --verbose :: Say when a signal is sent
--preserve-status :: Exit with the command's status, not 124
--foreground :: Don't create a background process group
`,
  { kind: 'wrapper', wrapper: true, skip: 1, skipLabel: 'Max runtime (30s, 5m, 2h)', base: 6 }
);
cmd(
  'env',
  'Run a command with a modified environment (or print it).',
  `
-i --ignore-environment :: Start with an EMPTY environment
-u=NAME --unset=NAME :: Remove NAME from the environment
-0 --null :: End each output line with NUL
-C=DIR --chdir=DIR :: Change directory first
-S=STRING --split-string=STRING :: Split STRING into args (shebang trick)
-v --debug :: Print each step
`,
  { kind: 'wrapper', wrapper: true, envAssign: true, base: 3 }
);
cmd(
  'nice',
  'Run a command with a lower (or higher) CPU priority.',
  '-n=N --adjustment=N :: Niceness adjustment (-20 high … 19 low)',
  { kind: 'wrapper', wrapper: true, base: 3 }
);
cmd(
  'stdbuf',
  'Change stdio buffering of a command.',
  '-i=MODE :: stdin buffering\n-o=MODE :: stdout buffering (L = line)\n-e=MODE :: stderr buffering',
  { kind: 'wrapper', wrapper: true, base: 3 }
);
cmd(
  'setsid',
  'Run a command in a new session (detached from the terminal).',
  '-c --ctty :: Set the controlling terminal\n-f --fork :: Always fork\n-w --wait :: Wait for the program',
  { kind: 'wrapper', wrapper: true, base: 6 }
);
cmd(
  'ionice',
  'Set I/O scheduling class and priority.',
  '-c=CLASS :: Scheduling class\n-n=LEVEL :: Class data (0-7)\n-p=PID :: Target an existing PID',
  { kind: 'wrapper', wrapper: true, base: 3 }
);

cmd(
  'bash sh zsh dash ksh',
  'POSIX-ish shell. `-c` runs a string as a script.',
  `
-c=CMD :: Run CMD (a string of shell code) then exit
-e :: Exit on first error
-u :: Error on unset variables
-x :: Trace each command
-l --login :: Login shell
-i :: Interactive
-s :: Read commands from stdin
-n :: Parse only, don't run
-v :: Echo input as it's read
-o=OPTION :: Set a named option (pipefail …)
--norc :: Skip rc files
--noprofile :: Skip profile files
`,
  { shell: true, base: 12, slug: 'bash', args: ['Script file / $0 for -c'] }
);

/* ───────────────────────── Small everyday utilities ───────────────────────── */
const util = (names, summary, flagText = '', opts = {}) =>
  cmd(names, summary, flagText, { base: 1, ...opts });
util(
  'date',
  'Print or set the date/time.',
  '-u --utc :: Use UTC\n-d=STRING --date=STRING :: Show STRING instead of now\n-I --iso-8601 :: ISO 8601 output\n-s=STRING --set=STRING :: SET the system clock !med'
);
util('whoami', 'Print the current user name.');
util(
  'id',
  'Print user and group IDs.',
  '-u :: User ID only\n-g :: Group ID only\n-n :: Names instead of numbers\n-G :: All group IDs'
);
util('hostname', 'Show the machine name.', '-f :: Fully-qualified name\n-I :: IP addresses');
util(
  'uname',
  'Show system information.',
  '-a :: Everything\n-r :: Kernel release\n-m :: Architecture\n-s :: Kernel name'
);
util('uptime', 'How long the machine has been up + load average.');
util('sleep', 'Pause for N seconds (or 5m, 2h).', '', { args: ['Duration'], base: 0 });
util(
  'basename dirname realpath',
  'Path helpers: strip dirs, strip filename, or resolve to an absolute path.',
  '-s=SUFFIX --suffix=SUFFIX :: Remove a trailing SUFFIX\n-a --multiple :: Multiple names',
  { args: ['Path'] }
);
util(
  'file',
  "Guess a file's type from its contents.",
  '-b --brief :: No filename in output\n-i --mime :: MIME type',
  { args: ['File'] }
);
util(
  'stat',
  'Detailed file metadata.',
  '-c=FORMAT --format=FORMAT :: Custom output format\n-L --dereference :: Follow symlinks',
  { args: ['File'] }
);
util(
  'diff',
  'Compare files line by line.',
  '-u --unified :: Unified format\n-r --recursive :: Recurse into directories\n-q --brief :: Only say whether files differ\n-y --side-by-side :: Two columns\n-w --ignore-all-space :: Ignore whitespace\n--color=WHEN :: Colorize',
  { args: ['File A', 'File B'] }
);
util(
  'md5sum sha1sum sha256sum',
  'Print or verify file checksums.',
  '-c --check :: Verify against a checksum file',
  { args: ['File'] }
);
util(
  'unzip',
  'Extract a .zip archive.',
  '-d=DIR :: Extract into DIR\n-l :: List contents\n-o :: Overwrite without asking !med\n-q :: Quiet',
  { args: ['Archive'], base: 8 }
);
util(
  'zip',
  'Create a .zip archive.',
  '-r :: Recurse into directories\n-q :: Quiet\n-e :: Encrypt\n-9 :: Best compression',
  { args: ['Archive', 'File'], base: 6 }
);
util(
  'paste join column nl',
  'Text-table helpers (merge, join, align, number lines).',
  '-d=DELIM :: Delimiter\n-t :: Auto-size columns\n-s=SEP :: Separator',
  { base: 0 }
);
util(
  'seq yes',
  'Generate a number sequence / repeat a string forever.',
  '-s=SEP :: Separator\n-w :: Equal-width numbers',
  { base: 0 }
);

/* ───────────────────────── Everyday files & text ───────────────────────── */
cmd(
  'ls',
  'List directory contents.',
  `
-l :: Long format (perms, owner, size, date)
-a --all :: Include dotfiles
-A --almost-all :: Dotfiles, minus . and ..
-h --human-readable :: Sizes like 4K / 12M
-t :: Sort by modified time
-r --reverse :: Reverse the sort order
-S :: Sort by size
-R --recursive :: Recurse into subdirectories
-1 :: One entry per line
-d --directory :: List directories themselves, not contents
-F --classify :: Append / * @ type markers
-i --inode :: Show inode numbers
--color=WHEN :: Colorize output
`,
  { args: ['Path'], base: 1 }
);

cmd(
  'cat',
  'Print files (or concatenate them) to stdout.',
  '-n --number :: Number all lines\n-b --number-nonblank :: Number non-empty lines\n-A --show-all :: Show hidden chars ($ for EOL, ^I for tab)\n-s --squeeze-blank :: Collapse repeated blank lines\n-v :: Show non-printing chars\n-E --show-ends :: $ at end of lines\n-T --show-tabs :: Show tabs as ^I',
  { args: ['File'], base: 1 }
);

cmd(
  'grep egrep fgrep',
  'Filter lines that match a pattern.',
  `
-i --ignore-case :: Case-insensitive match
-v --invert-match :: Show lines that DON'T match
-r --recursive :: Search directories recursively
-R --dereference-recursive :: Recurse, following symlinks
-n --line-number :: Prefix lines with line numbers
-l --files-with-matches :: Print only names of matching files
-L --files-without-match :: Print only names of non-matching files
-c --count :: Print match counts instead of lines
-o --only-matching :: Print only the matched part
-E --extended-regexp :: Extended regex (|, +, ?, () work)
-F --fixed-strings :: Plain text, no regex
-P --perl-regexp :: Perl regex (lookaheads, \\d …)
-w --word-regexp :: Match whole words only
-x --line-regexp :: Match whole lines only
-e=PATTERN --regexp=PATTERN :: Use PATTERN (repeatable)
-f=FILE --file=FILE :: Read patterns from FILE
-A=N --after-context=N :: Show N lines after each match
-B=N --before-context=N :: Show N lines before each match
-C=N --context=N :: Show N lines around each match
-h --no-filename :: Hide filenames in output
-H --with-filename :: Always show filenames
-q --quiet :: No output, just the exit code
-s --no-messages :: Hide file error messages
-m=N --max-count=N :: Stop after N matches
-a --text :: Treat binary files as text
-I :: Skip binary files
-z --null-data :: NUL-separated records
--include=GLOB :: Only search files matching GLOB
--exclude=GLOB :: Skip files matching GLOB
--exclude-dir=GLOB :: Skip directories matching GLOB
--color=WHEN :: Highlight matches
--line-buffered :: Flush each line (great in live pipelines)
`,
  {
    args: ['Search pattern (regex)', 'File or directory'],
    firstArgUnless: ['e', 'f', 'regexp', 'file'],
    base: 1,
  }
);

cmd(
  'find',
  'Walk a directory tree and match files by name, type, age, size…',
  `
-L :: Follow symlinks
-H :: Follow symlinks on the command line only
-P :: Never follow symlinks
-name=PATTERN :: Match filename (case-sensitive glob)
-iname=PATTERN :: Match filename, case-insensitive
-path=PATTERN :: Match the whole path
-ipath=PATTERN :: Whole path, case-insensitive
-regex=PATTERN :: Match the whole path with a regex
-iregex=PATTERN :: Same, case-insensitive
-type=T :: f = file, d = directory, l = symlink
-mtime=N :: Modified N*24h ago (+N older, -N newer)
-mmin=N :: Modified N minutes ago
-atime=N :: Accessed N*24h ago
-ctime=N :: Metadata changed N*24h ago
-newer=FILE :: Modified more recently than FILE
-size=N :: Size filter (+100M = bigger than 100 MB)
-maxdepth=N :: Descend at most N levels
-mindepth=N :: Skip the first N levels
-user=NAME :: Owned by NAME
-group=NAME :: Group is NAME
-perm=MODE :: Matching permissions
-empty :: Empty files / directories
-xdev :: Stay on one filesystem
-prune :: Don't descend into matched directories
-depth :: Process contents before the directory itself
-print :: Print the path (default action)
-print0 :: Print NUL-terminated paths (pair with xargs -0)
-ls :: List in ls -dils format
-quit :: Stop after the first match
-delete :: DELETE every match. No prompt, no undo !high
-exec :: Run a command per match ({} = the path)
-execdir :: Like -exec, from the match's directory
-ok :: Like -exec, but ask first
-okdir :: Like -execdir, but ask first
-not :: Negate the next test
-a :: AND
-o :: OR
-readable :: Readable by you
-writable :: Writable by you
-executable :: Executable by you
`,
  { style: 'find', bundle: false, args: ['Start path'], base: 6 }
);

cmd(
  'sed',
  'Stream editor — transform text line by line (s/old/new/).',
  `
-n --quiet :: Don't auto-print; only p-commands print
-e=SCRIPT --expression=SCRIPT :: Add a script
-f=FILE --file=FILE :: Read the script from FILE
-i --in-place :: EDIT FILES IN PLACE (original is overwritten) !med
-E -r --regexp-extended :: Extended regex
-s --separate :: Treat files separately
-z --null-data :: NUL-separated lines
`,
  { args: ['sed script', 'File'], firstArgUnless: ['e', 'f', 'expression', 'file'], base: 6 }
);

cmd(
  'awk gawk',
  'Field-based text processing language. `$1` = first column, `$NF` = last.',
  '-F=SEP :: Field separator\n-v=VAR=VAL :: Assign an awk variable\n-f=FILE :: Read the program from FILE',
  { args: ['awk program', 'File'], firstArgUnless: ['f'], base: 2 }
);

cmd(
  'sort',
  'Sort lines.',
  `
-n --numeric-sort :: Numeric order
-r --reverse :: Descending
-u --unique :: Drop duplicates
-k=KEYDEF --key=KEYDEF :: Sort by field(s)
-t=SEP --field-separator=SEP :: Field separator
-h --human-numeric-sort :: Order 2K < 1M < 3G
-f --ignore-case :: Fold lower to upper
-b --ignore-leading-blanks :: Ignore leading blanks
-V --version-sort :: Natural version order
-s --stable :: Stable sort
-o=FILE --output=FILE :: Write to FILE (safe even if FILE is an input)
-m --merge :: Merge pre-sorted files
-z :: NUL-separated lines
`,
  { args: ['File'], base: 2 }
);

cmd(
  'uniq',
  'Collapse ADJACENT duplicate lines (sort first!).',
  '-c --count :: Prefix lines with a count\n-d --repeated :: Only print duplicated lines\n-u --unique :: Only print unique lines\n-i --ignore-case :: Ignore case\n-f=N --skip-fields=N :: Skip N fields\n-s=N --skip-chars=N :: Skip N chars\n-w=N --check-chars=N :: Compare at most N chars',
  { base: 1 }
);

cmd(
  'head',
  'Show the first lines of input.',
  '-n=N --lines=N :: Show N lines (default 10)\n-c=N --bytes=N :: Show N bytes\n-q --quiet :: Never print file headers\n-v --verbose :: Always print file headers\n-NUM :: Show the first NUM lines',
  { args: ['File'], base: 0 }
);
cmd(
  'tail',
  'Show the last lines of input (or follow a growing file).',
  '-n=N --lines=N :: Show N lines (default 10)\n-c=N --bytes=N :: Show N bytes\n-f --follow :: Keep streaming new lines\n-F :: Follow, and re-open rotated files\n-q --quiet :: Never print file headers\n-v --verbose :: Always print file headers\n--pid=PID :: Stop following when PID exits\n-NUM :: Show the last NUM lines',
  { args: ['File'], base: 0 }
);
cmd(
  'wc',
  'Count lines, words, bytes.',
  '-l --lines :: Count lines\n-w --words :: Count words\n-c --bytes :: Count bytes\n-m --chars :: Count characters\n-L --max-line-length :: Longest line length',
  { args: ['File'], base: 0 }
);
cmd(
  'cut',
  'Slice columns out of each line.',
  '-d=DELIM --delimiter=DELIM :: Field delimiter\n-f=LIST --fields=LIST :: Keep these fields\n-c=LIST --characters=LIST :: Keep these character positions\n-b=LIST --bytes=LIST :: Keep these byte positions\n--complement :: Keep everything EXCEPT the selection\n-s --only-delimited :: Skip lines without the delimiter',
  { base: 0 }
);
cmd(
  'tr',
  'Translate or delete characters from stdin.',
  '-d --delete :: Delete characters in SET1\n-s --squeeze-repeats :: Squeeze repeats into one\n-c -C --complement :: Use the complement of SET1\n-t --truncate-set1 :: Truncate SET1 to SET2 length',
  { args: ['SET1', 'SET2'], base: 0 }
);
cmd(
  'tee',
  'Copy stdin to a file AND stdout (T-junction for pipes).',
  '-a --append :: Append instead of overwrite\n-i --ignore-interrupts :: Ignore SIGINT\n-p :: Diagnose write errors on pipes',
  { args: ['File'], base: 12 }
);
cmd(
  'less',
  'Page through text. `q` quits, `/` searches.',
  "-N :: Line numbers\n-S :: Chop long lines (no wrap)\n-R :: Keep ANSI colors\n-F :: Quit if it fits one screen\n-X :: Don't clear the screen on exit\n+F :: Follow mode like tail -f",
  { base: 0 }
);
cmd(
  'jq',
  'Query and reshape JSON.',
  "-r --raw-output :: Output raw strings, no quotes\n-c --compact-output :: One line per result\n-e --exit-status :: Exit non-zero on false/null\n-s --slurp :: Read all inputs into an array\n-n --null-input :: Don't read input\n-S --sort-keys :: Sort object keys\n-M --monochrome-output :: No colors\n--arg=NAME :: Bind a string variable",
  { args: ['jq filter', 'File'], base: 0 }
);

cmd(
  'tar',
  'Bundle (and optionally compress) files into an archive.',
  `
-c --create :: CREATE a new archive
-x --extract --get :: EXTRACT from an archive
-t --list :: LIST archive contents
-r --append :: Append files to an archive
-u --update :: Append only newer files
-z --gzip :: Filter through gzip
-j --bzip2 :: Filter through bzip2
-J --xz :: Filter through xz
-a --auto-compress :: Pick compression from the file extension
--zstd :: Filter through zstd
-v --verbose :: List files as they're processed
-f=ARCHIVE --file=ARCHIVE :: Archive file name (\`-\` = stdin/stdout)
-C=DIR --directory=DIR :: Change to DIR first
-p --preserve-permissions :: Keep permissions
-h --dereference :: Follow symlinks
-k --keep-old-files :: Don't overwrite existing files
-O --to-stdout :: Extract to stdout
-P --absolute-names :: Keep leading / in names
-T=FILE --files-from=FILE :: Read names from FILE
-X=FILE --exclude-from=FILE :: Exclude patterns from FILE
--exclude=PATTERN :: Skip files matching PATTERN
--strip-components=N :: Drop N leading path parts on extract
--wildcards :: Use wildcards when matching
--totals :: Print total bytes written
`,
  { bsd: true, args: ['File or directory'], base: 10 }
);

cmd(
  'gzip gunzip zcat',
  'Compress (or decompress) files with DEFLATE.',
  "-d --decompress :: Decompress\n-k --keep :: Keep the original file\n-c --stdout :: Write to stdout, keep files\n-f --force :: Overwrite without asking !med\n-r --recursive :: Recurse into directories\n-v --verbose :: Show ratio\n-t --test :: Integrity check\n-l --list :: Show compression stats\n-q --quiet :: Suppress warnings\n-n --no-name :: Don't store the filename\n-NUM :: Compression level (1 fast … 9 smallest)",
  { args: ['File'], base: 8 }
);

cmd(
  'curl',
  'Make HTTP(S) requests from the terminal.',
  `
-s --silent :: Quiet mode, no progress meter
-S --show-error :: Still show errors when silent
-L --location :: Follow redirects
-f --fail :: Fail on HTTP errors (4xx/5xx)
--fail-with-body :: Fail on HTTP errors but keep the body
-o=FILE --output=FILE :: Write body to FILE
-O --remote-name :: Save using the remote filename
-X=METHOD --request=METHOD :: HTTP method (GET, POST, DELETE…)
-H=HEADER --header=HEADER :: Add a request header
-d=DATA --data=DATA :: Send form/body data (implies POST)
--data-raw=DATA :: Send body data exactly as given
--data-binary=DATA :: Send body data without modification
--json=DATA :: Send JSON with proper headers
-F=FIELD --form=FIELD :: Multipart form field
-u=USER:PASS --user=USER:PASS :: Basic auth credentials
-k --insecure :: Skip TLS certificate verification !med
-I --head :: Fetch headers only
-i --include :: Include response headers in output
-v --verbose :: Verbose request/response log
-A=NAME --user-agent=NAME :: User-Agent header
-b=DATA --cookie=DATA :: Send cookies
-c=FILE --cookie-jar=FILE :: Save cookies
--compressed :: Ask for compressed response
-m=SECONDS --max-time=SECONDS :: Overall timeout
--connect-timeout=SECONDS :: Connection timeout
--retry=N :: Retry N times on transient errors
-x=URL --proxy=URL :: Use a proxy
-w=FORMAT --write-out=FORMAT :: Print info after the transfer
-T=FILE --upload-file=FILE :: Upload FILE
-G --get :: Put -d data in the URL query
-e=URL --referer=URL :: Referer header
-r=RANGE --range=RANGE :: Byte range
-C=OFFSET --continue-at=OFFSET :: Resume a transfer
-4 --ipv4 :: IPv4 only
-6 --ipv6 :: IPv6 only
-N --no-buffer :: Disable output buffering
--http2 :: Use HTTP/2
`,
  { args: ['URL'], base: 6 }
);

cmd(
  'wget',
  'Download files over HTTP/HTTPS/FTP.',
  "-q --quiet :: No output\n-O=FILE --output-document=FILE :: Write to FILE (`-` = stdout)\n-c --continue :: Resume a partial download\n-r --recursive :: Recursive download\n-np --no-parent :: Never ascend to the parent dir\n-P=DIR --directory-prefix=DIR :: Save into DIR\n-N --timestamping :: Only fetch newer files\n-b --background :: Go to background\n-t=N --tries=N :: Retry count\n-U=AGENT --user-agent=AGENT :: User-Agent\n-nc --no-clobber :: Don't overwrite existing files\n-i=FILE --input-file=FILE :: Read URLs from FILE\n-m --mirror :: Mirror a site\n-l=N --level=N :: Recursion depth\n-e=COMMAND --execute=COMMAND :: Run a .wgetrc command\n-T=SECONDS --timeout=SECONDS :: Network timeout\n--no-check-certificate :: Skip TLS verification !med",
  { args: ['URL'], base: 6 }
);

cmd(
  'ssh',
  'Secure shell — log in to or run commands on a remote machine, or tunnel ports.',
  `
-L=SPEC :: LOCAL forward: [bind:]local_port:host:remote_port
-R=SPEC :: REMOTE forward: [bind:]remote_port:host:local_port
-D=SPEC :: Dynamic SOCKS proxy on [bind:]port
-N :: Don't run a remote command (tunnel only)
-f :: Go to background after authentication
-T :: Disable pseudo-terminal allocation
-t :: Force pseudo-terminal allocation
-i=KEY :: Identity (private key) file
-p=PORT :: Remote SSH port
-o=OPTION :: Set an ssh_config option (Key=value)
-A :: Forward your ssh-agent
-J=HOST :: Jump through a bastion host
-v :: Verbose (stack -vvv for more)
-q :: Quiet
-C :: Compress traffic
-g :: Let remote hosts use forwarded local ports !med
-X :: X11 forwarding
-Y :: Trusted X11 forwarding
-l=USER :: Login name
-F=FILE :: Use this ssh config
-4 :: IPv4 only
-6 :: IPv6 only
-M :: Master mode for connection sharing
-S=PATH :: Control socket path
-W=HOST:PORT :: Forward stdio to HOST:PORT
-E=FILE :: Log to FILE
`,
  { args: ['user@host', 'Remote command'], base: 10 }
);

cmd(
  'scp',
  'Copy files over SSH. `host:path` marks the remote side.',
  '-r :: Recurse into directories\n-P=PORT :: Remote SSH port (capital P!)\n-i=KEY :: Identity file\n-C :: Compress\n-q :: Quiet\n-p :: Preserve mtime/permissions\n-o=OPTION :: ssh_config option\n-J=HOST :: Jump host\n-v :: Verbose\n-l=KBIT :: Bandwidth limit\n-3 :: Route through the local host\n-F=FILE :: ssh config file\n-4 :: IPv4 only\n-6 :: IPv6 only\n-O :: Use the legacy SCP protocol',
  { args: ['Source', 'Destination'], base: 12 }
);

cmd(
  'rsync',
  'Fast incremental file copy (local or over SSH).',
  `
-a --archive :: Archive mode: recurse + keep perms, times, owners, symlinks
-v --verbose :: Verbose
-z --compress :: Compress in transit
-r --recursive :: Recurse into directories
-h --human-readable :: Human-friendly numbers
-P :: --partial + --progress
-n --dry-run :: Show what WOULD happen, change nothing
--delete :: Delete files at the destination that are gone from the source !high
--remove-source-files :: Delete source files after transfer !high
--progress :: Show per-file progress
--partial :: Keep partially transferred files
-e=COMMAND --rsh=COMMAND :: Remote shell to use (e.g. "ssh -p 2222")
--exclude=PATTERN :: Skip matching files
--include=PATTERN :: Don't skip matching files
-u --update :: Skip files newer on the receiver
-c --checksum :: Compare by checksum, not time/size
-t --times :: Preserve modification times
-l --links :: Copy symlinks as symlinks
-p --perms :: Preserve permissions
-i --itemize-changes :: Show a change summary per file
--stats :: File-transfer stats at the end
--inplace :: Update files in place
-x --one-file-system :: Don't cross filesystems
--bwlimit=RATE :: Limit bandwidth
`,
  { args: ['Source', 'Destination'], base: 12 }
);

cmd(
  'rm',
  'Delete files and directories. No trash, no undo.',
  `
-r -R --recursive :: Delete directories and everything inside them
-f --force :: Never prompt, ignore missing files !high
-i :: Prompt before EVERY removal
-I :: Prompt once before big deletes
-v --verbose :: Print what gets deleted
-d --dir :: Remove empty directories
--no-preserve-root :: Allow deleting / !high
--preserve-root :: Refuse to delete / (default)
--one-file-system :: Stay on one filesystem
`,
  { args: ['Target'], base: 18 }
);
cmd(
  'cp',
  'Copy files and directories.',
  '-r -R --recursive :: Copy directories recursively\n-a --archive :: Archive mode (-dR --preserve=all)\n-p --preserve :: Keep mode, owner, timestamps\n-v --verbose :: Explain what is being done\n-i --interactive :: Prompt before overwrite\n-f --force :: Overwrite without asking\n-n --no-clobber :: Never overwrite\n-u --update :: Copy only newer files\n-l --link :: Hard-link instead of copying\n-s --symbolic-link :: Symlink instead of copying\n-t=DIR --target-directory=DIR :: Copy everything INTO DIR\n-T --no-target-directory :: Treat DEST as a normal file\n-b --backup :: Backup existing destination\n-d :: Copy symlinks as symlinks\n-L --dereference :: Follow symlinks\n-x --one-file-system :: Stay on one filesystem',
  { args: ['Source', 'Destination'], base: 10 }
);
cmd(
  'mv',
  'Move or rename files.',
  '-i --interactive :: Prompt before overwrite\n-f --force :: Overwrite without asking\n-n --no-clobber :: Never overwrite\n-v --verbose :: Explain what is being done\n-u --update :: Move only newer files\n-t=DIR --target-directory=DIR :: Move everything INTO DIR\n-T --no-target-directory :: Treat DEST as a normal file\n-b --backup :: Backup existing destination',
  { args: ['Source', 'Destination'], base: 14 }
);
cmd(
  'mkdir',
  'Create directories.',
  '-p --parents :: Create parents, no error if it exists\n-m=MODE --mode=MODE :: Set permissions\n-v --verbose :: Print each created dir',
  { args: ['Directory'], base: 3 }
);
cmd(
  'rmdir',
  'Remove EMPTY directories.',
  '-p --parents :: Remove parents too\n-v --verbose :: Print each removed dir\n--ignore-fail-on-non-empty :: Ignore non-empty errors',
  { args: ['Directory'], base: 6 }
);
cmd(
  'touch',
  'Create an empty file or bump timestamps.',
  "-a :: Change access time only\n-m :: Change modification time only\n-c --no-create :: Don't create missing files\n-r=FILE --reference=FILE :: Use FILE's times\n-t=STAMP :: Use [[CC]YY]MMDDhhmm[.ss]\n-d=DATE --date=DATE :: Parse DATE",
  { args: ['File'], base: 1 }
);
cmd(
  'ln',
  'Create links (hard by default, `-s` for symbolic).',
  '-s --symbolic :: Make a symbolic link\n-f --force :: Replace existing destination !med\n-n --no-dereference :: Treat a symlink destination as a file\n-v --verbose :: Print each link\n-T --no-target-directory :: Treat LINK_NAME as a normal file\n-r --relative :: Create relative symlinks',
  { args: ['Target', 'Link name'], base: 6 }
);
cmd(
  'chmod',
  'Change file permissions.',
  '-R --recursive :: Apply to everything under the directory\n-v --verbose :: Report every change\n-c --changes :: Report only actual changes\n-f --silent --quiet :: Suppress most errors\n--reference=FILE :: Copy permissions from FILE',
  { args: ['Mode (755, u+x…)', 'File'], base: 15 }
);
cmd(
  'chown chgrp',
  'Change file owner and/or group.',
  '-R --recursive :: Apply recursively\n-v --verbose :: Report every change\n-c --changes :: Report only changes\n-f --silent --quiet :: Suppress most errors\n-h --no-dereference :: Affect symlinks, not targets\n-H :: Follow a command-line symlink\n-L :: Follow every symlink\n-P :: Never follow symlinks\n--reference=FILE :: Copy ownership from FILE',
  { args: ['owner[:group]', 'File'], base: 18 }
);

cmd(
  'kill',
  'Send a signal to a process (default SIGTERM = polite stop).',
  '-s=SIGNAL --signal=SIGNAL :: Signal name or number\n-l --list :: List signal names\n-L --table :: Signal table\n-n=NUMBER :: Signal number',
  { args: ['PID'], base: 12, signalCmd: true }
);
cmd(
  'pkill',
  'Signal processes by NAME (pattern match, not PID).',
  "-f --full :: Match against the full command line\n-x --exact :: Exact name match\n-u=USER --euid=USER :: Only this user's processes\n-i --ignore-case :: Case-insensitive\n-n --newest :: Newest match only\n-o --oldest :: Oldest match only\n-s=SIGNAL :: Signal to send\n-v --inverse :: Negate the match",
  { args: ['Pattern'], base: 25, signalCmd: true }
);
cmd(
  'killall',
  'Signal every process with a given NAME.',
  "-i --interactive :: Ask before each kill\n-v --verbose :: Report success\n-w --wait :: Wait until they die\n-r --regexp :: Name is a regex\n-u=USER --user=USER :: Only this user's processes\n-s=SIGNAL --signal=SIGNAL :: Signal to send\n-e --exact :: Exact name match\n-q --quiet :: Don't complain if nothing matched",
  { args: ['Process name'], base: 28, signalCmd: true }
);
cmd(
  'ps',
  'Snapshot of running processes.',
  '-e -A :: Every process\n-f :: Full format (UID, PPID, CMD)\n-a :: All with a tty (except session leaders)\n-u=USER :: Processes for USER\n-x :: Include processes without a tty\n-o=FORMAT :: Custom output columns\n-p=PID :: Select by PID\n-C=NAME :: Select by command name\n-l :: Long format\n-j :: Job format\n-H :: Show hierarchy\n-L :: Show threads\n-w :: Wide output\n-T :: Threads of the current terminal\n--forest :: ASCII process tree\n--sort=KEY :: Sort by KEY (e.g. -%mem)',
  {
    bsd: true,
    bsdFlags: {
      a: "BSD: all users' processes",
      u: 'BSD: user-oriented format (USER, %CPU, %MEM…)',
      x: 'BSD: include processes with no controlling tty',
      w: 'BSD: wide output',
      e: 'BSD: show environment',
    },
    base: 1,
  }
);
cmd(
  'top htop',
  'Live process monitor.',
  "-d=SECONDS :: Refresh delay\n-u=USER :: Only USER's processes\n-p=PID :: Monitor PIDs\n-n=N :: Exit after N iterations\n-b :: Batch mode (script friendly)",
  { base: 0 }
);
cmd(
  'df',
  'Disk free space per filesystem.',
  '-h :: Human-readable sizes\n-T :: Show filesystem type\n-i :: Inodes instead of blocks\n-a :: Include dummy filesystems\n-k :: 1K blocks\n-x=TYPE :: Exclude filesystem type\n-t=TYPE :: Only filesystem type\n--total :: Grand total\n-P :: POSIX output',
  { base: 0 }
);
cmd(
  'du',
  'Disk usage of files and directories.',
  '-h :: Human-readable sizes\n-s :: Only a total per argument\n-a :: Show files, not just dirs\n-c :: Grand total\n-d=N --max-depth=N :: Depth limit\n-x :: Stay on one filesystem\n-k :: In KB\n-m :: In MB\n-L :: Follow symlinks\n--exclude=PATTERN :: Skip matches\n--apparent-size :: Apparent size, not disk usage',
  { args: ['Path'], base: 0 }
);
cmd(
  'free',
  'Memory usage.',
  '-h :: Human-readable\n-m :: MB\n-g :: GB\n-s=N :: Repeat every N seconds\n-t :: Totals row\n-w :: Wide',
  { base: 0 }
);
cmd(
  'dd',
  'Low-level copy/convert. Writes byte-for-byte to its target.',
  'if=FILE :: Input file\nof=FILE :: Output file\nbs=N :: Block size',
  { args: ['if=… / of=… / bs=…'], base: 45 }
);
cmd(
  'shred',
  "Overwrite a file so it can't be recovered.",
  '-u --remove :: Delete after overwriting !high\n-n=N --iterations=N :: Overwrite N times\n-z --zero :: Final pass of zeros\n-v --verbose :: Show progress',
  { args: ['File'], base: 80 }
);
cmd(
  'mkfs mkfs.ext4 mkfs.xfs',
  'Create a filesystem — ERASES whatever was on the device.',
  '-t=TYPE :: Filesystem type\n-L=LABEL :: Volume label',
  { args: ['Device'], base: 95 }
);
cmd(
  'systemctl',
  'Control systemd services.',
  "--user :: Talk to the user manager\n--now :: Also start/stop immediately\n-q --quiet :: Suppress output\n-f --force :: Force the action !med\n-a --all :: Show all units\n--no-pager :: Don't page output",
  {
    args: ['Unit'],
    base: 6,
    sub: {
      status: ["Show a service's state + recent logs."],
      start: ['Start a service now.'],
      stop: ['Stop a service now. Things depending on it may break.'],
      restart: ['Stop then start a service (brief downtime).'],
      reload: ['Ask the service to re-read its config, no restart.'],
      enable: ['Start the service at boot.'],
      disable: ['Do NOT start the service at boot.'],
      mask: ['Make a service impossible to start (even manually).'],
      'daemon-reload': ['Re-read unit files from disk.'],
      'is-active': ['Print whether the unit is running.'],
      'list-units': ['List loaded units.'],
      'list-unit-files': ['List installed unit files.'],
      kill: ["Send a signal to a unit's processes."],
    },
  }
);
cmd(
  'journalctl',
  'Read systemd logs.',
  "-u=UNIT --unit=UNIT :: Logs for a unit\n-f --follow :: Stream new entries\n-n=N --lines=N :: Last N lines\n-e --pager-end :: Jump to the end\n-r --reverse :: Newest first\n-p=PRIORITY --priority=PRIORITY :: Filter by level (err, warning…)\n-S=TIME --since=TIME :: Since TIME\n-U=TIME --until=TIME :: Until TIME\n-b --boot :: This boot only\n-k --dmesg :: Kernel messages\n-x :: Add explanations\n--no-pager :: Don't page output\n-o=FORMAT --output=FORMAT :: Output format",
  { base: 0 }
);
cmd(
  'lsof',
  'List open files (and sockets).',
  '-i=SPEC :: Network connections (-i :8080)\n-p=PID :: By PID\n-u=USER :: By user\n-t :: PIDs only\n-n :: No DNS lookups\n-P :: No port-name lookups\n+D=DIR :: Everything open under DIR',
  { base: 0 }
);
cmd(
  'ss netstat',
  'Show sockets / listening ports.',
  '-t :: TCP\n-u :: UDP\n-l :: Listening sockets only\n-n :: Numeric (no name lookups)\n-p :: Show owning process\n-a :: All sockets\n-r :: Routing table',
  { base: 0 }
);
cmd(
  'ping',
  'Send ICMP echo requests.',
  '-c=N :: Stop after N packets\n-i=SECONDS :: Interval\n-W=SECONDS :: Reply timeout\n-4 :: IPv4\n-6 :: IPv6',
  { args: ['Host'], base: 0 }
);
cmd(
  'dig',
  'DNS lookup utility.',
  '+short :: Terse output\n-x=ADDR :: Reverse lookup\n-t=TYPE :: Record type\n@=SERVER :: Query this server',
  { args: ['Name'], base: 0 }
);
cmd('which', 'Show which executable a name resolves to.', '-a :: Show all matches', {
  args: ['Command'],
  base: 0,
});
cmd(
  'tmux',
  'Terminal multiplexer: persistent sessions and panes.',
  '-d :: Detach\n-s=NAME :: Session name\n-t=TARGET :: Target session\nnew :: Create session',
  { base: 2 }
);
cmd(
  'make',
  'Run build targets from a Makefile.',
  "-j=N --jobs=N :: Parallel jobs\n-C=DIR --directory=DIR :: Change to DIR first\n-f=FILE --file=FILE :: Use FILE as the makefile\n-n --dry-run :: Print recipes without running\n-k --keep-going :: Continue after errors\n-B --always-make :: Rebuild everything\n-s --silent :: Don't echo recipes",
  { args: ['Target'], base: 12 }
);
cmd(
  'node',
  'Run JavaScript with Node.js.',
  '-e=CODE --eval=CODE :: Evaluate CODE\n-p=CODE --print=CODE :: Evaluate and print\n-r=MODULE --require=MODULE :: Preload MODULE\n--inspect :: Open the debugger port\n-v --version :: Print version',
  { args: ['Script'], base: 15 }
);
cmd(
  'python3 python',
  'Run Python.',
  '-m=MODULE :: Run a module as a script\n-c=CODE :: Run a one-liner\n-u :: Unbuffered output\n-V --version :: Print version\n-i :: Interactive after running',
  { args: ['Script'], base: 15 }
);
cmd(
  'npm',
  'Node package manager.',
  '-g --global :: Install/operate globally\n-D --save-dev :: Save as a devDependency\n-E --save-exact :: Pin the exact version\n--force :: Override safety checks !med\n--legacy-peer-deps :: Ignore peer deps\n--silent :: Quiet\n-w=NAME --workspace=NAME :: Target a workspace',
  {
    args: ['Argument'],
    base: 10,
    sub: {
      install: ['Install dependencies (or a named package).'],
      i: ['Alias of install.'],
      ci: ['Clean install straight from the lockfile — deterministic, deletes node_modules first.'],
      run: ['Run a script from package.json.'],
      test: ['Run the test script.'],
      start: ['Run the start script.'],
      publish: ['Publish this package to the registry — public & hard to undo.'],
      uninstall: ['Remove a package.'],
      audit: ['Scan dependencies for known vulnerabilities.'],
      update: ['Update packages within semver ranges.'],
    },
  }
);
cmd(
  'npx',
  'Download (if needed) and run a package binary.',
  '-y --yes :: Skip the install confirmation\n-p=PACKAGE --package=PACKAGE :: Package to install',
  { args: ['Package'], base: 30 }
);

/* ───────────────────────── Git ───────────────────────── */
cmd(
  'git',
  'Distributed version control.',
  "-C=PATH :: Run as if started in PATH\n-c=NAME=VALUE :: Override a config value for this run\n--no-pager :: Don't page output\n-p --paginate :: Always page output\n--git-dir=PATH :: Path to the .git dir\n--work-tree=PATH :: Path to the working tree\n--version :: Print version",
  {
    base: 6,
    sub: {
      add: [
        'Stage changes for the next commit.',
        '-A --all :: Stage everything (new, modified, deleted)\n-p --patch :: Pick hunks interactively\n-u --update :: Stage only tracked files\n-f --force :: Add ignored files too\n-n --dry-run :: Show what would be added\n-v --verbose :: Verbose',
      ],
      commit: [
        'Record staged changes as a commit.',
        "-m=MSG --message=MSG :: Commit message\n-a --all :: Auto-stage tracked changes\n--amend :: REWRITE the last commit\n--no-edit :: Reuse the previous message\n-v --verbose :: Show the diff in the editor\n-s --signoff :: Add Signed-off-by\n-S --gpg-sign :: GPG-sign the commit\n-n --no-verify :: Skip pre-commit hooks !med\n--allow-empty :: Allow a commit with no changes\n-F=FILE --file=FILE :: Message from FILE\n-C=COMMIT :: Reuse an existing commit's message\n--fixup=COMMIT :: Fixup commit for autosquash",
      ],
      push: [
        'Upload commits to a remote.',
        '-f --force :: OVERWRITE remote history, no safety net !high\n--force-with-lease :: Force, but abort if the remote moved since you fetched\n--force-if-includes :: Extra check alongside force-with-lease\n-u --set-upstream :: Remember this remote branch for pull/push\n--tags :: Push all tags\n--all :: Push all branches\n-d --delete :: DELETE the remote ref !high\n-n --dry-run :: Show what would be pushed\n--no-verify :: Skip pre-push hooks !med\n-v --verbose :: Verbose\n--follow-tags :: Push annotated tags reachable from commits\n--prune :: Remove remote refs that have no local counterpart !high\n--mirror :: Mirror ALL refs, deleting remote-only ones !high',
      ],
      pull: [
        'Fetch + integrate remote changes.',
        "-r --rebase :: Rebase instead of merge\n--no-rebase :: Merge (default)\n--ff-only :: Only fast-forward, never create merge commits\n-p --prune :: Prune deleted remote branches\n-v --verbose :: Verbose\n--autostash :: Stash/unstash around the pull\n--no-commit :: Don't auto-commit the merge",
      ],
      fetch: [
        'Download remote refs & objects, change nothing locally.',
        '-a --all :: All remotes\n-p --prune :: Remove stale remote-tracking branches\n--tags :: Fetch all tags\n-f --force :: Overwrite local refs !med\n-v --verbose :: Verbose\n--depth=N :: Shallow fetch',
      ],
      checkout: [
        'Switch branches or restore files.',
        '-b=BRANCH :: Create and switch to BRANCH\n-B=BRANCH :: Create/reset BRANCH and switch\n-f --force :: Throw away local changes !med\n-t --track :: Track the remote branch\n--orphan=BRANCH :: New root branch\n-p --patch :: Pick hunks interactively\n--detach :: Detach HEAD',
      ],
      switch: [
        'Switch branches (the modern checkout).',
        '-c=BRANCH --create=BRANCH :: Create BRANCH and switch\n-C=BRANCH :: Create or reset BRANCH\n-d --detach :: Detach HEAD',
      ],
      restore: [
        'Restore working tree files.',
        '-s=TREE --source=TREE :: Restore from TREE\n-S --staged :: Unstage\n-W --worktree :: Restore the working tree (default)\n-p --patch :: Pick hunks interactively',
      ],
      reset: [
        'Move HEAD (and maybe index/worktree) to another commit.',
        '--hard :: Reset index AND working tree — uncommitted work is GONE !high\n--soft :: Move HEAD only\n--mixed :: Move HEAD and reset index (default)\n--keep :: Reset but refuse to clobber local changes\n-q --quiet :: Quiet\n-p --patch :: Pick hunks interactively',
      ],
      rebase: [
        'Replay commits on a new base (rewrites history).',
        '-i --interactive :: Edit the todo list\n--onto=NEWBASE :: Transplant onto NEWBASE\n--continue :: Continue after resolving conflicts\n--abort :: Cancel the rebase\n--skip :: Skip the current commit\n--autostash :: Stash/unstash around the rebase\n--autosquash :: Auto-order fixup! commits\n-r --rebase-merges :: Preserve merges\n--root :: Rebase all the way to the root',
      ],
      merge: [
        'Join two histories together.',
        '--no-ff :: Always create a merge commit\n--ff-only :: Refuse non-fast-forward merges\n--squash :: Squash into one staged change\n--abort :: Cancel the merge\n-m=MSG :: Merge commit message\n-s=STRATEGY :: Merge strategy\n-X=OPTION :: Strategy option (ours/theirs)',
      ],
      branch: [
        'List, create, or delete branches.',
        '-d --delete :: Delete a merged branch\n-D :: FORCE-delete a branch even if unmerged !med\n-m --move :: Rename\n-M :: Force rename\n-a --all :: Local + remote\n-r --remotes :: Remote branches only\n-v --verbose :: Show last commit\n-u=UPSTREAM --set-upstream-to=UPSTREAM :: Set upstream\n--merged :: Only merged branches\n--list :: List branches\n--show-current :: Print current branch',
      ],
      log: [
        'Show commit history.',
        '--oneline :: One line per commit\n--graph :: ASCII branch graph\n--decorate :: Show refs\n-n=N :: Limit to N commits\n-p --patch :: Show diffs\n--stat :: Diffstat per commit\n--all :: All refs\n--author=PATTERN :: Filter by author\n--since=DATE :: Since DATE\n--until=DATE :: Until DATE\n--pretty=FORMAT :: Output format\n--format=FORMAT :: Output format\n-S=STRING :: Pickaxe: commits changing STRING\n-G=REGEX :: Pickaxe by regex\n--no-merges :: Skip merge commits\n--follow :: Follow renames\n-L=RANGE :: Trace a line range',
      ],
      diff: [
        'Show changes between commits / index / worktree.',
        '--staged --cached :: Staged changes\n--stat :: Diffstat only\n--name-only :: File names only\n--name-status :: Names + A/M/D\n-w :: Ignore whitespace\n--check :: Warn about whitespace errors\n--no-index :: Diff two paths outside a repo\n-U=N :: N lines of context\n--color=WHEN :: Colorize',
      ],
      status: [
        'Show working tree state.',
        '-s --short :: Short format\n-b --branch :: Show branch info\n--porcelain :: Script-friendly output\n-u=MODE :: Untracked files mode\n--ignored :: Show ignored files',
      ],
      stash: [
        'Shelve uncommitted changes.',
        '-u --include-untracked :: Include untracked files\n-p --patch :: Pick hunks interactively\n-m=MSG --message=MSG :: Stash message\n-a --all :: Include ignored files\n--keep-index :: Keep staged changes in place',
      ],
      clean: [
        'Delete UNTRACKED files.',
        '-f --force :: Required to actually delete !high\n-d :: Include untracked directories\n-x :: ALSO delete ignored files (.env, build output…) !high\n-X :: Delete ONLY ignored files\n-n --dry-run :: Show what would be deleted\n-i --interactive :: Pick interactively\n-e=PATTERN :: Exclude PATTERN\n-q --quiet :: Quiet',
      ],
      tag: [
        'Create, list, delete tags.',
        '-a --annotate :: Annotated tag\n-d --delete :: Delete a tag\n-m=MSG :: Tag message\n-f --force :: Replace an existing tag !med\n-l --list :: List tags\n-s --sign :: GPG-sign\n-v --verify :: Verify signature',
      ],
      remote: ['Manage remotes.', '-v --verbose :: Show URLs'],
      clone: [
        'Copy a repository.',
        '--depth=N :: Shallow clone, last N commits\n-b=BRANCH --branch=BRANCH :: Check out BRANCH\n--recursive --recurse-submodules :: Also clone submodules\n--single-branch :: Only one branch\n-o=NAME --origin=NAME :: Name the remote NAME\n--mirror :: Mirror all refs\n--bare :: No working tree\n-q --quiet :: Quiet\n--filter=SPEC :: Partial clone filter\n-j=N --jobs=N :: Parallel submodule fetches',
      ],
      'cherry-pick': [
        'Apply specific commits onto the current branch.',
        '-x :: Record the source commit in the message\n-n --no-commit :: Apply without committing\n--continue :: Continue after conflicts\n--abort :: Cancel\n-m=N --mainline=N :: Parent number for merge commits\n-e --edit :: Edit the message',
      ],
      revert: [
        'Create a commit that undoes another commit.',
        "--no-edit :: Don't open the editor\n-n --no-commit :: Apply without committing\n-m=N --mainline=N :: Parent number for merge commits",
      ],
      reflog: ['Show where HEAD has been (your undo safety net).'],
      show: ['Show a commit, tag, or blob.'],
      blame: [
        'Who last changed each line.',
        '-L=RANGE :: Line range\n-w :: Ignore whitespace\n-C :: Detect moved/copied lines\n-e --show-email :: Show emails',
      ],
      config: [
        'Read or write git configuration.',
        '--global :: ~/.gitconfig\n--local :: This repo only\n--system :: System-wide\n-l --list :: List all settings\n--unset :: Remove a setting\n--get :: Get a value\n-e --edit :: Open in an editor\n--add :: Add a value',
      ],
      init: [
        'Create an empty repository.',
        '-b=NAME --initial-branch=NAME :: Name the first branch\n--bare :: No working tree\n-q --quiet :: Quiet',
      ],
      rm: [
        'Remove files from the working tree and index.',
        '--cached :: Only unstage, keep the file\n-r :: Recurse\n-f --force :: Override safety checks !med\n-n --dry-run :: Preview',
      ],
      mv: [
        'Move or rename a tracked file.',
        '-f --force :: Overwrite !med\n-n --dry-run :: Preview',
      ],
      submodule: ['Manage nested repositories.', '--init :: Initialize\n--recursive :: Recurse'],
      worktree: ['Manage multiple working trees.'],
      bisect: ['Binary-search history for the commit that broke things.'],
      gc: [
        'Garbage-collect and optimize the repo.',
        '--aggressive :: Slower, more thorough\n--prune=DATE :: Prune loose objects older than DATE !med',
      ],
      'filter-branch': [
        'Rewrite every commit in history (legacy, dangerous).',
        '-f --force :: Overwrite backup refs !high',
      ],
    },
  }
);

/* ───────────────────────── Containers & k8s ───────────────────────── */
const dockerPrune = (what) => [
  `Remove unused ${what}.`,
  '-a --all :: Remove ALL unused, not just dangling !med\n-f --force :: Skip the confirmation prompt !high\n--volumes :: ALSO delete unused volumes (data!) !high\n--filter=FILTER :: Only prune matching items (e.g. until=24h)',
];
cmd(
  'docker',
  'Build, ship, and run containers.',
  '-H=HOST --host=HOST :: Daemon socket to connect to\n--context=NAME :: Use a docker context\n-D --debug :: Debug mode\n-l=LEVEL --log-level=LEVEL :: Log level',
  {
    base: 8,
    sub: {
      run: [
        'Create + start a container from an image.',
        '-d --detach :: Run in the background\n-i --interactive :: Keep stdin open\n-t --tty :: Allocate a pseudo-TTY\n-p=PORTS --publish=PORTS :: Map host:container ports\n-v=SPEC --volume=SPEC :: Bind mount / volume\n-e=VAR --env=VAR :: Set an env var\n--env-file=FILE :: Env vars from FILE\n--name=NAME :: Container name\n--rm :: Delete the container when it exits\n--network=NET :: Attach to a network\n-u=USER --user=USER :: Run as USER\n-w=DIR --workdir=DIR :: Working directory\n--privileged :: Near-root access to the host !high\n--restart=POLICY :: Restart policy\n--entrypoint=CMD :: Override the entrypoint\n--platform=PLATFORM :: Target platform\n-m=SIZE --memory=SIZE :: Memory limit\n--cpus=N :: CPU limit',
      ],
      exec: [
        'Run a command inside a running container.',
        '-i --interactive :: Keep stdin open\n-t --tty :: Allocate a TTY\n-d --detach :: Run detached\n-u=USER --user=USER :: Run as USER\n-w=DIR --workdir=DIR :: Working directory\n-e=VAR --env=VAR :: Set an env var',
      ],
      ps: [
        'List containers.',
        '-a --all :: Include stopped\n-q --quiet :: IDs only\n-f=FILTER --filter=FILTER :: Filter\n--format=FORMAT :: Go template output\n-n=N --last=N :: Last N containers\n-s --size :: Show sizes',
      ],
      logs: [
        "Fetch a container's logs.",
        '-f --follow :: Stream\n--tail=N :: Last N lines\n--since=TIME :: Since TIME\n-t --timestamps :: Timestamps',
      ],
      build: [
        'Build an image from a Dockerfile.',
        '-t=TAG --tag=TAG :: Name:tag\n-f=FILE --file=FILE :: Dockerfile path\n--no-cache :: Ignore the layer cache\n--pull :: Always pull newer base images\n--platform=PLATFORM :: Target platform\n--build-arg=ARG :: Build-time variable\n--target=STAGE :: Build up to a stage',
      ],
      rm: [
        'Remove containers.',
        '-f --force :: Kill running containers first !high\n-v --volumes :: Delete anonymous volumes !med\n-l --link :: Remove a link',
      ],
      rmi: ['Remove images.', '-f --force :: Force removal !high'],
      stop: [
        'Gracefully stop containers (SIGTERM, then SIGKILL).',
        '-t=SECONDS --time=SECONDS :: Grace period',
      ],
      kill: ['SIGKILL containers immediately.', '-s=SIGNAL --signal=SIGNAL :: Signal to send'],
      pull: ['Download an image.'],
      push: ['Upload an image to a registry.'],
      images: ['List images.', '-a --all :: Include intermediate layers\n-q --quiet :: IDs only'],
      compose: ['Multi-container apps from a compose file.'],
      system: ['Manage the Docker daemon & disk.'],
      builder: ['Manage builds & the build cache.'],
      volume: ['Manage volumes.'],
      network: ['Manage networks.'],
      image: ['Manage images.'],
      container: ['Manage containers.'],
      prune: dockerPrune('objects'),
      df: ['Show Docker disk usage.'],
    },
  }
);
cmd(
  'kubectl',
  'Talk to a Kubernetes cluster.',
  '-n=NAMESPACE --namespace=NAMESPACE :: Target namespace\n-A --all-namespaces :: Every namespace\n-o=FORMAT --output=FORMAT :: Output format (yaml, json, wide…)\n-f=FILE --filename=FILE :: Manifest file\n-l=SELECTOR --selector=SELECTOR :: Label selector\n-c=CONTAINER --container=CONTAINER :: Container within the pod\n-w --watch :: Watch for changes\n--context=NAME :: kubeconfig context\n--kubeconfig=FILE :: kubeconfig file\n--all :: Apply to ALL resources of the type !high\n--force :: Immediate removal / replace !high\n--grace-period=SECONDS :: Grace period (0 = no cleanup) !med\n--field-selector=SELECTOR :: Field selector\n--sort-by=PATH :: Sort output\n-i --stdin :: Pass stdin to the container\n-t --tty :: Allocate a TTY\n-p --previous :: Logs of the PREVIOUS container instance\n--tail=N :: Last N log lines\n--since=DURATION :: Logs since DURATION\n-R --recursive :: Process a directory recursively\n--dry-run=MODE :: none | client | server\n--show-labels :: Show labels column',
  {
    base: 8,
    sub: {
      get: ['List resources.'],
      describe: ['Detailed state + events for a resource — first stop in triage.'],
      logs: ['Container logs. `-p` for the crashed instance.'],
      exec: ["Run a command inside a pod's container."],
      apply: ['Create/update resources from a manifest (declarative).'],
      delete: ['DELETE resources. Pods usually respawn; namespaces/PVCs do not.'],
      drain: ['Evict pods from a node so you can work on it.'],
      cordon: ['Mark a node unschedulable.'],
      uncordon: ['Mark a node schedulable again.'],
      rollout: ['Manage rollouts (status, undo, restart).'],
      scale: ['Change replica count.'],
      top: ['CPU/memory usage of pods or nodes.'],
      'port-forward': ['Tunnel a local port to a pod/service.'],
      config: ['Manage kubeconfig.'],
      edit: ['Edit a live resource in $EDITOR.'],
      patch: ['Patch a live resource.'],
      run: ['Start a pod.'],
      create: ['Create a resource.'],
      cp: ['Copy files to/from a container.'],
      events: ['List cluster events.'],
    },
  }
);
