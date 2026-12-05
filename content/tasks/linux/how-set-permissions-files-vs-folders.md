---
slug: how-set-permissions-files-vs-folders
question: How do I recursively set 755 on directories and 644 on files without breaking folder traversal?
alsoAsked:
  - chmod 755 directories and 644 files recursively
  - fix permissions on web root folder linux
  - why does chmod -R 644 break folders
  - find type d chmod 755 and type f chmod 644
  - chmod capital X flag explained
  - reset file and folder permissions safely linux
  - recursively fix permissions without making files executable
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, chmod, ls ]
relatedTasks: [ how-fix-permission-denied-script, how-change-file-owner-and-group, how-recover-from-accidental-chmod-on-dir, how-run-command-on-many-found-files ]
status: draft
---

## Short answer
Use two targeted `find` commands—one matching directories (`-type d`) for `755` and one matching regular files (`-type f`) for `644`—so directories stay traversable without making plain files executable.

```bash
find ./site -type d -exec chmod 755 {} + && find ./site -type f -exec chmod 644 {} +
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview which directories and files will be affected before changing any permissions:
   ```bash
   find ./site -maxdepth 2 -ls
   ```
   > Lists current permissions and paths up to two levels deep so you verify you are inside the intended folder and spot any scripts that should stay executable.

2. Set `755` (`rwxr-xr-x`) on all directories:
   ```bash
   find ./site -type d -exec chmod 755 {} +
   ```
   > Grants read/write/execute to the owner and read/execute to group and others on every directory so users and web servers can traverse them.

3. Set `644` (`rw-r--r--`) on all regular files:
   ```bash
   find ./site -type f -exec chmod 644 {} +
   ```
   > Grants read/write to the owner and read-only to group and others on every regular file without setting the execute bit.

4. Verify the resulting modes on both folders and files:
   ```bash
   ls -la ./site
   ```
   > Confirms directories show `drwxr-xr-x` and regular files show `-rw-r--r--`.

#### Variations
- Use symbolic uppercase `X` to add execute only to directories and files that are *already* executable (preserves existing script permissions): `chmod -R u=rwX,go=rX ./site`
- Exclude a `scripts/` folder or `.sh` files when setting `644` on files so scripts stay executable: `find ./site -type f ! -name "*.sh" -exec chmod 644 {} +`
- Set stricter private permissions (owner-only access, common for `~/.ssh` or secrets): `find ./private -type d -exec chmod 700 {} + && find ./private -type f -exec chmod 600 {} +`

## How it works
On Unix filesystems, the execute (`x`) bit has two different meanings: on a regular file it allows running the file as a program, while on a directory it allows entering (`cd`) and accessing files inside it. `find` separates `-type d` from `-type f` and batches paths into `chmod` via `-exec ... {} +` safely even when filenames contain spaces.

## Common mistakes
- **Linux and macOS:** Running `chmod -R 644 ./site` directly—**warning:** stripping the execute bit (`x`) from directories locks you out of entering or listing files inside `./site` with `Permission denied`. Always separate `-type d` (`755`) and `-type f` (`644`), or restore directories with `find ./site -type d -exec chmod 755 {} +`.
- **Linux and macOS:** Running `find ./project -type f -exec chmod 644 {} +` inside a repo containing executable hooks (`.git/hooks/*`), `node_modules/.bin/*`, or `.sh` scripts, which breaks `git` hooks and build scripts; preview with `find ./project -type f -perm -111` (macOS/Linux: `-perm +111` on older BSD or `-perm /111` on GNU) first and exclude executable paths.
- **Linux and macOS:** Running `chmod -R 777` as a shortcut—**warning:** `777` makes every file world-writable and executable by any local user or compromised process; stick to `755`/`644` (or `750`/`640` for private group access).

## See also
- [find](/command/find)
- [chmod](/command/chmod)
- [I accidentally removed execute permissions on a folder and locked myself out—how do I restore safe permissions?](/how/how-recover-from-accidental-chmod-on-dir)
- [Linux says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-fix-permission-denied-script)
