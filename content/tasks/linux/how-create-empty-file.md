---
slug: how-create-empty-file
question: How do I create an empty file or update a file's timestamp without opening an editor?
alsoAsked:
  - create blank file in linux terminal
  - touch command linux explained
  - make multiple empty files at once linux
  - update file modification time without changing content
  - create new file in bash without nano or vim
  - touch change timestamp without creating new file
  - make placeholder .gitkeep file in folder
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ ls ]
relatedTasks: [ how-create-nested-folders, how-check-what-file-type-or-metadata, how-find-files-modified-recently ]
status: draft
---

## Short answer
Run `touch <filename>` to create an empty 0-byte file if it does not exist, or refresh its access and modification timestamps to the current time if it already exists.

```bash
touch notes.txt
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Create a new empty file (or update its timestamp if it already exists):
   ```bash
   touch notes.txt
   ```
   > Creates a 0-byte file named `notes.txt` and prints no output on success.

2. Verify the file exists and check its size and timestamp:
   ```bash
   ls -l notes.txt
   ```
   > Prints a line showing size `0` and the current date and time next to `notes.txt`.

3. Update timestamps on an existing file *only*, without accidentally creating a blank file if you mistype the name:
   ```bash
   touch -c notes.txt
   ```
   > Updates `notes.txt` if present, or silently does nothing if the path does not exist.

#### Variations
- Create several empty files in one command: `touch index.html styles.css app.js`
- Create a numbered sequence of files using Bash/Zsh brace expansion: `touch test_{01..05}.log`
- Set a specific timestamp portably on both Linux and macOS (`[[CC]YY]MMDDhhmm[.ss]`): `touch -t 202611301430.00 notes.txt`
- Copy timestamps from another reference file: `touch -r template.txt notes.txt`

## How it works
`touch` calls the OS `utimensat` syscall to set a file's access (`atime`) and modification (`mtime`) timestamps to the current system clock. If the target path does not exist (and `-c` is not passed), `touch` creates an empty file first and never alters the contents of an existing file.

## Common mistakes
- **Linux and macOS:** Running `touch existing-dir/missing-subdir/file.txt` expecting `touch` to create missing parent directories; `touch` fails with `No such file or directory`, so run `mkdir -p existing-dir/missing-subdir` first.
- **Linux and macOS:** Confusing `touch existing.txt` with truncating (emptying) a file; `touch` never deletes content inside an existing file, whereas `: > existing.txt` truncates it to zero bytes (**warning:** `: > file` permanently erases file contents—inspect the file first).
- **Linux and macOS:** Using `touch -d "yesterday"` in scripts intended for macOS; human-readable `-d` strings are a GNU `touch` feature, whereas `-t` works identically on both GNU/Linux and macOS/BSD.

## See also
- [How do I create a new directory along with any missing parent folders in one command?](/how/how-create-nested-folders)
- [A file has no extension or looks corrupted—how do I check its real file type, size, and exact timestamps?](/how/how-check-what-file-type-or-metadata)
- [Something changed on the server in the last hour—how do I find all files modified recently?](/how/how-find-files-modified-recently)
