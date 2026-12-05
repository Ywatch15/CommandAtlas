---
slug: how-list-files-including-hidden
question: How do I list all files in a folder, including hidden dotfiles and human-readable file sizes?
alsoAsked:
  - show hidden files in linux terminal
  - list directory contents with file sizes in MB and GB
  - ls command show dotfiles and permissions
  - see all files in current folder linux
  - how to view .env and .gitignore in terminal
  - ls -la vs ls -lh explained
  - sort files by size or date with ls
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ ls ]
relatedTasks: [ how-check-current-directory-and-move, how-find-biggest-folders-eating-disk, how-count-lines-words-files, how-check-what-file-type-or-metadata ]
status: draft
---

## Short answer
Run `ls -lah` to print a detailed listing of every file and directory, including hidden dotfiles, with sizes formatted in KB, MB, or GB.

```bash
ls -lah
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all files in the current directory with permissions, owners, timestamps, and human-readable sizes:
   ```bash
   ls -lah
   ```
   > Prints one entry per line including hidden files starting with `.`, such as `.env`, `.git`, `.` (current folder), and `..` (parent folder).

2. List hidden files without the `.` and `..` directory entries:
   ```bash
   ls -lAh
   ```
   > Prints the same detailed human-readable output while hiding the redundant `.` and `..` rows.

3. Sort the listing by most recently modified files first:
   ```bash
   ls -lAht
   ```
   > Places the newest modified files at the top so you can spot recent changes quickly.

#### Variations
- Sort entries from largest to smallest file size: `ls -lAhS`
- List entries in reverse chronological order so the newest files appear at the bottom near your prompt: `ls -lAhtr`
- Enable colorized output on GNU/Linux: `ls -lAh --color=auto` (on macOS/BSD, use `ls -lAhG`)
- Group folders above files on GNU/Linux: `ls -lAh --group-directories-first` (not supported by default macOS BSD `ls`)

## How it works
On Unix-like systems, filenames beginning with a dot (`.`) are hidden from default `ls` output by convention. Combining `-l` (long format), `-a` (all entries, or `-A` for almost-all), and `-h` (human-readable sizes) instructs `ls` to read each directory entry's metadata via `stat` and format byte counts into powers of 1024 (`K`, `M`, `G`).

## Common mistakes
- **Linux and macOS:** Expecting `ls -lh` on a directory row to show the total size of all files inside that folder; `ls` only shows the size of the directory metadata entry itself (often `4.0K`), so use `du -sh <folder>` for actual folder size.
- **Linux and macOS:** Parsing `ls` output inside shell scripts (such as `for f in $(ls)`), which breaks on filenames containing spaces or newlines; use shell globbing (`for f in *`) or `find` instead.
- **Linux and macOS:** Passing `-a` and assuming a command like `mv *` or `cp *` will also match hidden dotfiles; shell `*` globs skip dotfiles unless configured otherwise.

## See also
- [ls](/command/ls)
- [How do I see which folder I am in and move to another directory or jump back home?](/how/how-check-current-directory-and-move)
- [My disk is full and I do not know why—how do I find which folders and files are taking up the most space?](/how/how-find-biggest-folders-eating-disk)
- [How do I count how many lines are in a file or how many files are inside a folder?](/how/how-count-lines-words-files)
