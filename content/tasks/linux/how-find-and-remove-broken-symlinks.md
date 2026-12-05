---
slug: how-find-and-remove-broken-symlinks
question: How do I locate broken symbolic links in a directory tree and preview them before removing them?
alsoAsked:
  - find dangling or broken symlinks in linux
  - delete dead symbolic links safely with find
  - find -xtype l vs find -L -type l
  - locate broken shortcuts in /usr/local/bin or project folder
  - preview dead symlinks before deleting linux macos
  - clean up dangling symlinks recursively
  - check where broken symbolic links point
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ find, rm ]
relatedTasks: [ how-create-symbolic-link, how-delete-files-and-folders-safely, how-find-files-by-name, how-run-command-on-many-found-files ]
status: draft
---

## Short answer
Preview every broken symbolic link portably on both Linux and macOS with `find -L <dir> -type l -ls`, and remove them only after verifying the list by adding `-delete` at the end.

```bash
find -L /path/to/dir -type l -ls
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find and inspect all broken (dangling) symlinks and see where each one tried to point—without deleting anything:
   ```bash
   find -L ./my-dir -type l -ls
   ```
   > Lists only broken symbolic links (along with `-> missing-target` paths) on both GNU/Linux and macOS/BSD.

2. Verify the exact count of broken links before removing them:
   ```bash
   find -L ./my-dir -type l -print | wc -l
   ```
   > Prints the total number of broken symlinks matched so you catch unexpected hits (such as links pointing onto a temporarily unmounted drive).

3. After confirming every listed link is genuinely obsolete, delete them cleanly:
   ```bash
   find -L ./my-dir -type l -delete
   ```
   > Unlinks only the broken symlink entries (never touching any valid symlink or real file) and prints no output on success.

#### Variations
- Use GNU `find`'s dedicated broken-link test on Linux (avoids following valid directory symlinks into outside trees): `find ./my-dir -xtype l -ls`
- Remove broken symlinks interactively one by one (confirming each deletion): `find -L ./my-dir -type l -exec rm -iv {} +`
- Limit the scan to the top directory only (for example, auditing `/usr/local/bin` without recursing): `find -L /usr/local/bin -maxdepth 1 -type l -ls`

## How it works
Passing `-L` tells `find` to dereference (follow) symbolic links when checking file types. For any *valid* symlink pointing to an existing file or folder, `find -L` sees its type as `f` or `d`. If a symlink's target does not exist (or forms a circular loop), dereferencing fails and `find` falls back to reporting its type as `l`—so `-type l` under `-L` isolates broken symlinks cleanly.

## Common mistakes
- **Linux and macOS:** Putting `-delete` *before* `-type l` (`find -L ./my-dir -delete -type l`)—**warning:** `find` evaluates arguments left-to-right, so placing `-delete` first will immediately delete every file in `./my-dir`! Always preview with `-ls` first and place `-delete` last.
- **Linux and macOS:** Deleting "broken" symlinks that point to an external USB drive, encrypted home folder, or NFS share that is simply **not mounted right now**; inspect the `-> target` path in `-ls` output before deleting anything.
- **Linux and macOS:** Running `find -L ./my-dir -type l` when `./my-dir` contains valid symlinks pointing to huge external directories (like `/` or `/mnt/archive`), which causes `-L` to traverse into those linked folders; on GNU/Linux prefer `find ./my-dir -xtype l` (which does not follow directory symlinks), or cap depth with `-maxdepth`.

## See also
- [find](/command/find)
- [rm](/command/rm)
- [How do I create a shortcut (symbolic link) pointing to another file or folder and update it safely?](/how/how-create-symbolic-link)
- [How do I delete a file or a non-empty folder without accidentally wiping the wrong thing?](/how/how-delete-files-and-folders-safely)
