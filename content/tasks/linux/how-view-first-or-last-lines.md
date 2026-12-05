---
slug: how-view-first-or-last-lines
question: How do I print just the first 20 or last 50 lines of a huge file?
alsoAsked:
  - show first 20 lines of a file linux
  - print last 50 lines of log file
  - peek at top of large csv file without opening it
  - head and tail command linux examples
  - skip first header line of csv file in bash
  - view specific line range from a huge file
  - get bottom lines of a file terminal
category: text-processing
difficulty: beginner
platforms: [ unix ]
commands: [ head, tail ]
relatedTasks: [ how-watch-live-log-file, how-view-file-contents, how-count-lines-words-files, how-split-large-file-into-chunks ]
status: draft
---

## Short answer
Run `head -n 20 <file>` to print the first 20 lines, or `tail -n 50 <file>` to print the last 50 lines without loading the entire file into memory.

```bash
head -n 20 data.csv && tail -n 50 app.log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print the first 20 lines of a file (for example, to inspect CSV column headers and sample rows):
   ```bash
   head -n 20 data.csv
   ```
   > Outputs lines 1 through 20 of `data.csv` and exits immediately.

2. Print the last 50 lines of a file (for example, recent entries in a log):
   ```bash
   tail -n 50 app.log
   ```
   > Seeks near the end of `app.log` and prints its final 50 lines.

3. Print a slice from the middle of a file (lines 100 through 120):
   ```bash
   head -n 120 app.log | tail -n 21
   ```
   > Reads up to line 120 and outputs only lines 100 through 120.

#### Variations
- Skip the first header line of a CSV and print everything from line 2 onward (portable across Linux and macOS): `tail -n +2 data.csv`
- Print the first 100 bytes instead of lines (useful for inspecting binary or minified single-line files): `head -c 100 bundle.min.js`
- Print everything except the last 5 lines (GNU/Linux `head` only; macOS BSD `head` rejects negative counts): `head -n -5 file.txt`
- Preview the first 5 lines of multiple files without filename header banners: `head -qn 5 *.conf`

## How it works
`head` reads from the beginning of a file or pipe and stops as soon as it prints the requested line count (default 10). `tail` seeks directly to the end of a regular file and scans backward for the requested number of newlines (default 10), making both commands nearly instantaneous even on multi-gigabyte files.

## Common mistakes
- **Linux and macOS:** Passing negative counts like `head -n -5` on macOS, which fails with `illegal line count`; negative line counts are a GNU coreutils extension not supported by BSD `head`.
- **Linux and macOS:** Expecting `tail -n +1` to skip the first line; `+N` means *start at line N*, so `+2` skips 1 header line while `+1` prints the whole file.
- **Linux and macOS:** Running `head` or `tail` on a minified one-line JSON or JS file and flooding the terminal because the entire file is a single line; use `head -c 500` to cap output by bytes instead.

## See also
- [head](/command/head)
- [tail](/command/tail)
- [How do I watch a log file update in real time as my app runs?](/how/how-watch-live-log-file)
- [How do I read a short text file or scroll through a large file without flooding my terminal?](/how/how-view-file-contents)
