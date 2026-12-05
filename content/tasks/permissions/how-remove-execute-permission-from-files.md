---
slug: how-remove-execute-permission-from-files
question: A bunch of plain text or media files got marked executable by mistake—how do I strip execute permissions safely?
alsoAsked:
- remove execute permission from files without breaking folders
- files copied from USB or Windows are all executable fix
- chmod -x on files only not directories
- strip +x bit from jpg pdf and txt files linux macos
- find executable regular files and remove x bit
- why are all my copied files green in ls
- safely remove execute bit from regular files recursively
category: permissions
difficulty: beginner
platforms: [unix]
commands: [chmod]
relatedTasks: [how-make-script-executable, how-set-permissions-on-files-vs-folders, how-undo-accidental-chmod-lockout]
status: draft
---

## Short answer
Strip execute bits strictly from regular files (`-type f`) with `find <dir> -type f -exec chmod a-x {} +` so you never strip the execute bit from directories.
- **Linux and macOS:** `find ./photos -type f -exec chmod a-x {} +`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Remove execute permission from a single plain file:
   ```bash
   chmod a-x notes.txt
   ```
   > Clears all execute bits (`-rwxr-xr-x` becomes `-rw-r--r--`) without touching read or write permissions.
2. Preview which regular files inside a folder currently have execute bits set before changing a whole tree:
   ```bash
   find ./photos -type f -perm -100 -ls
   ```
   > Lists only regular files (`-type f`) with the owner execute bit set so you can make sure no real scripts are included.
3. Strip execute permissions from all regular files in the folder while leaving every directory's execute bit untouched:
   ```bash
   find ./photos -type f -exec chmod a-x {} +
   ```
   > Removes `x` from every regular file in safe batches without locking you out of any subfolder.
#### Variations
- Exclude `.sh` scripts when stripping execute bits across a mixed project folder: `find ./project -type f ! -name "*.sh" -exec chmod a-x {} +`
- Strip execute bits only from specific extensions (such as `.jpg`, `.png`, `.pdf`): `find ./docs -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.pdf" \) -exec chmod a-x {} +`
#### Gotchas
- Windows has no Unix execute permission bit on data files; this issue commonly appears on Linux and macOS after copying files from FAT32, exFAT or NTFS USB drives (which default all files to mode `755` or `777`).

## How it works
`chmod a-x` clears only the execute bits (`u`, `g`, `o`) and leaves existing read and write bits intact. Restricting the operation to `-type f` via `find` guarantees that directories keep their `x` bit so folder traversal continues working normally.

## Common mistakes
- **Linux and macOS:** Running `chmod -R a-x ./photos` directly—**warning:** `-R` also removes `x` from `./photos` and every subfolder inside it, immediately locking you out with `Permission denied`! Always filter to regular files with `find ./photos -type f -exec chmod a-x {} +`.
- **Linux and macOS:** Running `find ./project -type f -exec chmod a-x {} +` on a codebase containing `.git/hooks/*`, `gradlew` or `node_modules/.bin/*`, which breaks executable scripts and build tools; preview with `find ./project -type f -perm -100` first.

## See also
- [chmod](/command/chmod)
- [My computer says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-make-script-executable)
- [How do I set read/write permissions on files and traversal permissions on folders recursively without breaking folder access?](/how/how-set-permissions-on-files-vs-folders)
- [I accidentally removed permissions on a folder and locked myself out—how do I restore access safely?](/how/how-undo-accidental-chmod-lockout)
