---
slug: how-read-command-manual-help
question: How do I quickly look up flags and examples for a Linux command without leaving the terminal?
alsoAsked:
  - read man page in linux terminal
  - search for a flag inside man page
  - how to exit man command screen
  - find linux command by keyword apropos
  - man page sections 1 vs 5 explained
  - get help for bash builtin like cd or export
  - quick help summary for linux command flags
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ man ]
relatedTasks: [ how-find-which-binary-runs, how-view-file-contents, how-search-and-reuse-command-history ]
status: draft
---

## Short answer
Run `man <command>` to open the full manual page (press `/` to search for a flag and `q` to quit), or run `<command> --help` for a quick flag summary.

```bash
man rsync
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Open the full manual page for a command:
   ```bash
   man tar
   ```
   > Opens `tar`'s documentation in your pager (`less`); press `/` followed by `-x` and `Enter` to jump to the `-x` flag (`n`/`N` for next/previous match), and press `q` to exit.

2. Search across all installed man page descriptions when you forget a command's exact name:
   ```bash
   man -k "disk space"
   ```
   > Prints matching commands and their manual section numbers with one-line summaries (equivalent to `apropos`).

3. Open a specific manual section when a command name and a config file share the same name (for example, section 1 for user commands vs section 5 for config file formats):
   ```bash
   man 5 crontab
   ```
   > Opens the `crontab` file syntax manual (showing the 5 time fields) instead of the `crontab(1)` CLI command flags.

#### Variations
- Print a concise built-in usage summary without opening a pager (works for most GNU/Linux commands; some BSD/macOS tools use `-h` instead): `grep --help | less`
- Read help for Bash shell builtins (`cd`, `export`, `alias`, `ulimit`) instead of scrolling through the massive `man bash` page: `help cd`
- Print a one-line description of what a command does: `man -f chmod` (equivalent to `whatis chmod`)
- List every manual section that has an entry for a given name: `man -f passwd`

## How it works
`man` locates compressed troff documentation files stored under `/usr/share/man/` (grouped into numbered sections: `1` user commands, `2` syscalls, `3` library functions, `5` file formats, `8` admin commands), renders them to formatted text, and pipes them into a pager (`less`).

## Common mistakes
- **Linux and macOS:** Running `man crontab` expecting to see the `* * * * *` schedule format and getting only the `-e`/`-l` flags; config formats live in section 5 (`man 5 crontab`).
- **Linux and macOS:** Running `man cd` or `man alias` on Linux and getting either `No manual entry` or a huge generic shell builtins page; use `help <builtin>` in Bash to view targeted builtin documentation immediately.
- **Linux and macOS:** Getting stuck inside a man page because you tried `Ctrl+C` instead of `q`; press `q` to exit the pager cleanly.

## See also
- [man](/command/man)
- [Which exact version or file path of a command is my shell actually running?](/how/how-find-which-binary-runs)
- [How do I read a short text file or scroll through a large file without flooding my terminal?](/how/how-view-file-contents)
