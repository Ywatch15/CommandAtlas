---
slug: how-view-file-contents
question: How do I read a short text file or scroll through a large file without flooding my terminal?
alsoAsked:
  - view text file in linux terminal
  - read large log file without freezing terminal
  - cat vs less linux
  - how to scroll and search inside a file with less
  - exit less viewer linux terminal
  - show file with line numbers linux
  - inspect config file without editing it
category: text-processing
difficulty: beginner
platforms: [ unix ]
commands: [ cat, less ]
relatedTasks: [ how-view-first-or-last-lines, how-watch-live-log-file, how-filter-out-comments-and-blank-lines, how-check-what-file-type-or-metadata ]
status: draft
---

## Short answer
Use `cat <file>` to print a short file directly to the terminal, or `less <file>` to scroll, search, and read large files one screen at a time.

```bash
less -N /var/log/syslog
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print a short file directly to stdout:
   ```bash
   cat /etc/hosts
   ```
   > Outputs the entire contents of `/etc/hosts` directly into your terminal scrollback.

2. Open a large file safely in the `less` pager with line numbers:
   ```bash
   less -N app.log
   ```
   > Opens `app.log` at line 1 without loading the entire file into memory at once; use `Space`/`b` to page down/up, `/error` + `Enter` to search forward (`n`/`N` for next/previous match), `g`/`G` to jump to the start/end, and `q` to quit.

#### Variations
- Display line numbers on a short file with `cat`: `cat -n config.ini`
- Disable line wrapping in `less` so wide CSV or log tables stay aligned (scroll sideways with Left/Right arrows): `less -S wide-table.csv`
- Preserve ANSI color codes when piping colorized output into `less`: `grep --color=always "ERROR" app.log | less -R`
- Jump straight to the end of a file and follow new lines inside `less` (press `Ctrl+C` to pause and scroll, `q` to quit): `less +F app.log`

## How it works
`cat` reads every byte of its input files sequentially and writes them straight to standard output, which makes it fast for small files and concatenation but noisy for multi-megabyte logs. `less` reads only the portions of the file needed to draw your current terminal viewport, letting you inspect gigabyte-sized logs almost instantaneously.

## Common mistakes
- **Linux and macOS:** Running `cat` on a binary file (such as an image, zip, or compiled program), which dumps raw control bytes that can garble your terminal display; check the file type first with `file <path>`, and run `reset` if your terminal display gets scrambled.
- **Linux and macOS:** Getting stuck inside `less` when the bottom line shows `:` or `(END)`; press `q` to return cleanly to your shell prompt.
- **Linux and macOS:** Writing `cat file.txt | grep "pattern"` ("useless use of `cat`") when `grep "pattern" file.txt` reads the file directly without spawning an extra process.

## See also
- [cat](/command/cat)
- [less](/command/less)
- [How do I print just the first 20 or last 50 lines of a huge file?](/how/how-view-first-or-last-lines)
- [How do I watch a log file update in real time as my app runs?](/how/how-watch-live-log-file)
- [How do I view a huge config file without all the # comments and empty lines cluttering the screen?](/how/how-filter-out-comments-and-blank-lines)
