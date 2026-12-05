---
slug: how-apply-permissions-to-files-vs-dirs
question: How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?
alsoAsked:
  - set 755 on folders and 644 on files recursively linux
  - find -type d chmod 755 and -type f chmod 644
  - why does chmod -R 644 break folders in linux
  - chmod capital X flag explained for folders and files
  - fix permissions on web directory or project files linux
  - set private 700 folders and 600 files recursively
  - preserve executable scripts when setting file permissions
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, chmod ]
relatedTasks: [ how-recover-locked-directory-permissions, how-change-owner-and-group-recursively, how-manage-posix-acls-on-folder, how-run-action-safely-on-found-files ]
status: draft
---

## Short answer
Run two separate `find` passes—one with `-type d -exec chmod 755 {} +` for directories and one with `-type f -exec chmod 644 {} +` for regular files—so folders remain traversable without making plain files executable.

```bash
find ./app -type d -exec chmod 755 {} + && find ./app -type f -exec chmod 644 {} +
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview current permissions and paths before modifying them:
   ```bash
   find ./app -maxdepth 2 -ls
   ```
   > Displays current modes and paths up to two levels deep so you confirm the target directory and spot any executable scripts to exclude.

2. Set `755` (`rwxr-xr-x`) on all directories so users and daemons can traverse into folders:
   ```bash
   find ./app -type d -exec chmod 755 {} +
   ```
   > Updates every directory mode to `755` in safe argument batches.

3. Set `644` (`rw-r--r--`) on all regular files so files are readable without setting the execute bit:
   ```bash
   find ./app -type f -exec chmod 644 {} +
   ```
   > Updates every regular file mode to `644` in safe argument batches.

4. Verify the updated modes on top-level entries:
   ```bash
   find ./app -maxdepth 1 -ls
   ```
   > Confirms directories show `drwxr-xr-x` and regular files show `-rw-r--r--`.

#### Variations
- Use uppercase `X` (`chmod -R u=rwX,go=rX`) to grant execute only to directories and files that are *already* executable: `chmod -R u=rwX,go=rX ./app`
- Set owner-only permissions (`700` on folders, `600` on files) for private directories: `find ./secrets -type d -exec chmod 700 {} + && find ./secrets -type f -exec chmod 600 {} +`
- Skip `.sh` scripts when applying `644` to regular files: `find ./app -type f ! -name "*.sh" -exec chmod 644 {} +`

## How it works
On Unix filesystems, the `x` bit on a directory controls traversal (`cd` and path lookup through that folder), whereas the `x` bit on a regular file controls direct execution. Splitting `-type d` and `-type f` with `find` applies the right permission semantics to each entry type and passes paths safely via `-exec ... {} +`.

## Common mistakes
- **Linux and macOS:** Running `chmod -R 644 ./app` directly—**warning:** removing `x` from directories blocks entering or traversing subfolders with `Permission denied`. Always separate `-type d` (`755`) and `-type f` (`644`), or unlock directories first with `chmod -R u+rwX`.
- **Linux and macOS:** Running `find ./repo -type f -exec chmod 644 {} +` over a repository containing `.git/hooks/*` or `node_modules/.bin/*` when those executables are needed, stripping their execute bits.
- **Linux and macOS:** Running `chmod -R 777` as a shortcut—**warning:** `777` allows any local user or process to write and execute files in the tree; use `755`/`644` or `750`/`640` instead.

## See also
- [find](/command/find)
- [chmod](/command/chmod)
- [How do I recover when `chmod` removes execute permissions on a folder and locks me out?](/how/how-recover-locked-directory-permissions)
- [How do I change file and folder ownership (`chown`) safely without following symlinks or touching system paths?](/how/how-change-owner-and-group-recursively)
- [How do I pass filenames with spaces or special characters from `find` into commands safely?](/how/how-run-action-safely-on-found-files)
