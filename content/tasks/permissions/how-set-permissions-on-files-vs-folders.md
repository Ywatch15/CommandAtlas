---
slug: how-set-permissions-on-files-vs-folders
question: How do I set read/write permissions on files and traversal permissions on folders recursively without breaking folder access?
alsoAsked:
- set 755 on directories and 644 on files recursively
- chmod folders and files differently in linux macos
- why does chmod -R 644 lock me out of folders
- chmod capital X flag explained u=rwX,go=rX
- recursively fix web directory permissions safely
- set 700 on folders and 600 on files recursively
- apply permissions to directories without making files executable
category: permissions
difficulty: intermediate
platforms: [unix]
commands: [chmod]
relatedTasks: [how-undo-accidental-chmod-lockout, how-remove-execute-permission-from-files, how-use-symbolic-vs-numeric-permissions, how-stop-using-chmod-777-safely]
status: draft
---

## Short answer
Use `chmod -R u=rwX,go=rX <folder>` to preserve existing executable scripts, or run separate `find` passes for directories (`755`) and regular files (`644`).
- **Linux and macOS:** `find ./site -type d -exec chmod 755 {} + && find ./site -type f -exec chmod 644 {} +`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Preview the current permissions up to two levels deep so you confirm the right folder and spot any scripts that must stay executable:
   ```bash
   find ./site -maxdepth 2 -ls
   ```
   > Lists existing modes and paths inside `./site` without changing anything.
2. Set `755` (`rwxr-xr-x`) on all directories so users and services can traverse into them:
   ```bash
   find ./site -type d -exec chmod 755 {} +
   ```
   > Updates every directory to `755` in safe batches.
3. Set `644` (`rw-r--r--`) on all regular files so they are readable without being marked executable:
   ```bash
   find ./site -type f -exec chmod 644 {} +
   ```
   > Updates every regular file to `644`.
4. Verify the resulting permissions on both folders and files:
   ```bash
   ls -la ./site
   ```
   > Shows `drwxr-xr-x` on subdirectories and `-rw-r--r--` on regular files.
#### Variations
- Keep existing scripts executable while making all folders traversable using uppercase `X`: `chmod -R u=rwX,go=rX ./site`
- Apply private owner-only permissions (`700` on folders, `600` on files): `find ./private -type d -exec chmod 700 {} + && find ./private -type f -exec chmod 600 {} +`
- Exclude `.sh` scripts from the `644` file pass: `find ./site -type f ! -name "*.sh" -exec chmod 644 {} +`
#### Gotchas
- Windows NTFS does not have Unix-style separate directory traversal vs file execute octal modes; `icacls <folder> /grant "User:(OI)(CI)M"` automatically applies appropriate folder and file rights via inheritance flags (`OI` for files, `CI` for folders).

## How it works
In Unix permissions, the execute (`x`) bit has two distinct meanings: on a regular file it allows running the file as a program, while on a directory it allows traversing (`cd` and accessing items inside). Separating `-type d` and `-type f` (or using uppercase `X`, which applies `x` only to directories and files already carrying an `x` bit) respects both rules cleanly.

## Common mistakes
- **Linux and macOS:** Running `chmod -R 644 ./site` directly—**warning:** stripping `x` from directories immediately blocks entering or reading files inside `./site`. If that happens, unlock with `chmod -R u+rwX ./site`.
- **Linux and macOS:** Running `find ./repo -type f -exec chmod 644 {} +` inside a project containing `.git/hooks/*` or `node_modules/.bin/*`, which strips execute permissions from hooks and CLI tools; use `chmod -R u=rwX,go=rX` or exclude executable paths.

## See also
- [chmod](/command/chmod)
- [I accidentally removed permissions on a folder and locked myself out—how do I restore access safely?](/how/how-undo-accidental-chmod-lockout)
- [A bunch of plain text or media files got marked executable by mistake—how do I strip execute permissions safely?](/how/how-remove-execute-permission-from-files)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
