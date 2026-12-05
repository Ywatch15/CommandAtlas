---
slug: how-count-lines-words-files
question: How do I count how many lines are in a file or how many files are inside a folder?
alsoAsked:
  - count number of lines in a text file linux
  - how many files are in this directory linux
  - wc -l command explained
  - count words and characters in a file terminal
  - count all files recursively inside a folder
  - count matching lines from grep output
  - get total line count across multiple files
category: text-processing
difficulty: beginner
platforms: [ unix ]
commands: [ wc, ls, find ]
relatedTasks: [ how-list-files-including-hidden, how-view-first-or-last-lines, how-find-files-by-name, how-sort-and-deduplicate-lines ]
status: draft
---

## Short answer
Run `wc -l <file>` to count lines in a file, or `find <dir> -maxdepth 1 -type f | wc -l` to count regular files inside a folder.

```bash
wc -l app.log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Count the number of lines in a single file:
   ```bash
   wc -l app.log
   ```
   > Prints the line count followed by the filename (for example, `1482 app.log`).

2. Display line, word, and byte counts together:
   ```bash
   wc README.md
   ```
   > Prints three numbers in order—lines, words, and bytes—followed by `README.md`.

3. Count all non-hidden entries in the current folder:
   ```bash
   ls -1 | wc -l
   ```
   > Lists one entry per line and counts them (use `ls -1A | wc -l` to include hidden dotfiles while excluding `.` and `..`).

4. Count only regular files in the current folder recursively (including subdirectories):
   ```bash
   find . -type f | wc -l
   ```
   > Walks all subfolders and prints the total number of regular files.

#### Variations
- Count total lines across multiple matching files (includes a `total` row at the bottom): `wc -l src/*.js`
- Count Unicode characters instead of raw bytes (important for UTF-8 text): `wc -m notes.txt`
- Count how many lines match a pattern directly without piping to `wc`: `grep -c "ERROR" app.log`
- Count regular files accurately even if filenames contain newline characters (GNU/Linux and macOS): `find . -maxdepth 1 -type f -printf '.' 2>/dev/null | wc -c` on GNU/Linux, or `find . -maxdepth 1 -type f -exec printf '.' \; | wc -c` on both Linux and macOS

## How it works
`wc` (word count) reads files or piped standard input and tallies newline characters (`-l`), whitespace-delimited words (`-w`), and bytes (`-c`). When you pipe another command's output into `wc -l`, it counts how many lines that command emitted.

## Common mistakes
- **Linux and macOS:** Running `ls -l | wc -l` to count files in a folder; `ls -l` prints a `total <blocks>` summary line at the top, which makes your file count off by 1. Use `ls -1 | wc -l` or `find . -maxdepth 1 -type f | wc -l` instead.
- **Linux and macOS:** Assuming `wc -l` counts a final line that has no trailing newline character; `wc -l` strictly counts `\n` characters, so a 1-line file without a trailing newline reports `0`.
- **Linux and macOS:** Relying on `ls -1 | wc -l` when filenames might contain literal newline characters; use `find` with a single-character `-exec printf '.' \;` count for strict accuracy in scripts.

## See also
- [wc](/command/wc)
- [ls](/command/ls)
- [find](/command/find)
- [How do I list all files in a folder, including hidden dotfiles and human-readable file sizes?](/how/how-list-files-including-hidden)
- [How do I sort a text file, remove duplicate lines, and count how often each line appears?](/how/how-sort-and-deduplicate-lines)
