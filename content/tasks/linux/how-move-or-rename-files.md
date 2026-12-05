---
slug: how-move-or-rename-files
question: How do I rename a file or move it into another folder?
alsoAsked:
  - rename file in linux terminal
  - move folder into another directory linux
  - mv command rename directory
  - move multiple files to another folder linux
  - prevent mv from overwriting existing file
  - how to rename a file starting with a dash linux
  - move all txt files to backup folder
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ mv, ls ]
relatedTasks: [ how-copy-files-and-folders, how-delete-files-and-folders-safely, how-list-files-including-hidden ]
status: draft
---

## Short answer
Run `mv -i <source> <destination>` to rename a file or directory in place, or move it into an existing directory while prompting before overwriting anything.

```bash
mv -i old-name.txt new-name.txt
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check whether the destination path already exists before moving:
   ```bash
   ls -ld new-name.txt archive/
   ```
   > Shows whether `new-name.txt` would be overwritten and confirms whether `archive/` is an existing directory.

2. Rename a file in the current directory:
   ```bash
   mv -iv old-name.txt new-name.txt
   ```
   > Prompts if `new-name.txt` already exists, renames `old-name.txt`, and prints the move action.

3. Move one or more files into an existing directory:
   ```bash
   mv -iv report.pdf notes.txt archive/
   ```
   > Places both files inside `archive/` without changing their names; adding the trailing `/` forces `mv` to fail safely if `archive` does not exist instead of renaming the file to `archive`.

#### Variations
- Move files while refusing to overwrite any existing destination file: `mv -nv *.log archive/`
- Rename a file whose name starts with a hyphen (`-`): `mv -- -bad-name.txt good-name.txt`
- Specify the destination directory first when piping from `xargs` (GNU/Linux only): `mv -t archive/ file1.txt file2.txt` (macOS BSD `mv` does not support `-t`)

## How it works
Linux has no separate rename command because renaming and moving on the same filesystem are the exact same metadata operation (`rename(2)`), which updates directory pointers instantaneously without copying file bytes. When moving across different filesystems or mounts, `mv` copies the data to the destination and then unlinks the source.

## Common mistakes
- **Linux and macOS:** Typing a misspelled destination folder name (`mv report.pdf archve` without a trailing slash), which silently renames `report.pdf` into a file named `archve`; always include a trailing slash (`archive/`) when moving into a directory so `mv` errors out if the directory does not exist.
- **Linux and macOS:** Running `mv` without `-i` or `-n` over an existing file—**warning:** `mv` silently overwrites existing destination files with no trash bin or undo. Always check the destination with `ls` first or pass `-i`.
- **Linux and macOS:** Trying to batch-rename extensions with `mv *.txt *.md`, which does not work because the shell expands globs before `mv` sees them; use a shell loop (`for f in *.txt; do mv -i -- "$f" "${f%.txt}.md"; done`) instead.

## See also
- [mv](/command/mv)
- [How do I copy a file or an entire folder with everything inside it?](/how/how-copy-files-and-folders)
- [How do I delete a file or a non-empty folder without accidentally wiping the wrong thing?](/how/how-delete-files-and-folders-safely)
