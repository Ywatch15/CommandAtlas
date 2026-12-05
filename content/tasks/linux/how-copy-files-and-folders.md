---
slug: how-copy-files-and-folders
question: How do I copy a file or an entire folder with everything inside it?
alsoAsked:
  - copy directory recursively in linux
  - cp omitting directory error fix
  - copy file and keep permissions and timestamps
  - duplicate folder in terminal linux
  - copy files without overwriting existing ones
  - cp -r vs cp -a linux
  - backup a config file before editing linux
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ cp, ls ]
relatedTasks: [ how-move-or-rename-files, how-sync-folders-incrementally, how-copy-files-over-ssh, how-delete-files-and-folders-safely ]
status: draft
---

## Short answer
Use `cp -i <source> <dest>` for a single file, or `cp -a <source-dir> <dest-dir>` to recursively copy an entire folder while preserving permissions, symlinks, and timestamps.

```bash
cp -a project-dir project-dir-backup
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Copy a single file safely (prompting before overwriting an existing destination):
   ```bash
   cp -iv config.yaml config.yaml.bak
   ```
   > Copies `config.yaml` to `config.yaml.bak`, asks for confirmation if `config.yaml.bak` already exists, and prints the copied path.

2. Copy an entire directory and all of its contents, preserving metadata and symbolic links:
   ```bash
   cp -av src-folder/ backup-folder/
   ```
   > Copies `src-folder` recursively into `backup-folder` and prints each copied file path.

3. Verify the destination directory contents:
   ```bash
   ls -la backup-folder
   ```
   > Confirms all expected files, subfolders, and permissions are present in the copy.

#### Variations
- Copy without ever overwriting existing files at the destination: `cp -rn src-folder dest-folder`
- Copy multiple files into an existing target directory: `cp -iv app.js utils.js config.json dist/`
- Copy only files newer than the destination (GNU/Linux `cp` only): `cp -ru src-folder dest-folder` (on macOS or across networks, prefer `rsync -au`)
- Note the trailing-slash difference between Linux and macOS: on macOS/BSD, `cp -R src/ dest` copies the *contents* of `src` into `dest`, whereas on GNU/Linux `cp -r src/ dest` copies the `src` folder itself into `dest` if `dest` already exists; omit the trailing slash on `src` or use `cp -a src/. dest/` for identical behavior on both systems.

## How it works
Plain `cp` only copies regular files and skips directories. Adding `-r` (or `-R`) walks subdirectories recursively, while `-a` (archive mode) enables recursion and preserves symlinks as symlinks rather than duplicating their targets, along with file modes and modification times.

## Common mistakes
- **Linux and macOS:** Running `cp folder1 folder2` without `-r` or `-a`, which fails with `cp: -r not specified; omitting directory 'folder1'`.
- **Linux and macOS:** Overwriting an important existing file silently because `cp` overwrites destinations by default—**warning:** `cp` replaces existing destination files with no undo. Check the destination with `ls -la <dest>` first, and use `-i` (interactive prompt) or `-n` (no-clobber).
- **Linux and macOS:** Running `cp folder/* dest/` and missing hidden dotfiles like `.env` or `.gitignore`; copy the directory itself with `cp -a folder/. dest/` instead so dotfiles are included.

## See also
- [cp](/command/cp)
- [How do I rename a file or move it into another folder?](/how/how-move-or-rename-files)
- [How do I mirror a folder locally or over SSH while transferring only changed files and previewing deletions?](/how/how-sync-folders-incrementally)
- [How do I securely copy files or folders between my machine and a remote Linux server?](/how/how-copy-files-over-ssh)
