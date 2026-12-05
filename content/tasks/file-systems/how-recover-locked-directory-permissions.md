---
slug: how-recover-locked-directory-permissions
question: How do I recover when `chmod` removes execute permissions on a folder and locks me out?
alsoAsked:
  - locked out of folder after chmod 644 or 000 linux
  - restore execute bit on directory with chmod -R u+rwX
  - cannot enter or list directory permission denied after chmod
  - inspect locked directory mode and owner with ls
  - unlock nested folders when find gets permission denied
  - fix chmod mistake on project folder safely
  - recover locked directory without 777
category: permissions
difficulty: advanced
platforms: [ unix ]
commands: [ chmod, ls, find ]
relatedTasks: [ how-change-owner-and-group-recursively, how-audit-suid-and-world-writable-paths ]
status: draft
---

## Short answer
Because `chmod` checks inode ownership rather than directory traversal permissions, unlock the tree immediately with `chmod -R u+rwX <folder>` (or `chmod u+rwx <folder>` for a single directory).

```bash
chmod -R u+rwX ./locked-folder
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check the locked folder's current mode and owner using `ls` (does not require entering or listing the directory):
   ```bash
   ls -c '%a %A %U:%G %n' ./locked-folder
   ```
   > Prints the numeric mode, symbolic permissions, and owner (on macOS/BSD, run `ls -f '%Lp %Sp %Su:%Sg %N' ./locked-folder`).

2. Restore owner read/write/execute on directories and read/write on files recursively without making plain files executable:
   ```bash
   chmod -R u+rwX ./locked-folder
   ```
   > Grants `rwx` to the owner on directories as `chmod` traverses them and `rw` on regular files while preserving already-executable files.

3. Reapply clean `755` / `644` permissions if desired once traversal is restored:
   ```bash
   find ./locked-folder -type d -exec chmod 755 {} + && find ./locked-folder -type f -exec chmod 644 {} +
   ```
   > Normalizes folder permissions to `755` and regular file permissions to `644`.

4. Verify you can traverse and list the directory normally:
   ```bash
   ls -c '%a %A %U:%G %n' ./locked-folder && find ./locked-folder -maxdepth 2 -ls
   ```
   > Confirms `755` (`drwxr-xr-x`) and lists files without `Permission denied`.

#### Variations
- Unlock only the outer folder without recursing into subdirectories: `chmod u+rwx ./locked-folder`
- Unlock a folder owned by `root`: `sudo chmod -R u+rwX /srv/locked-folder`
- Repair a locked `~/.ssh` directory safely without opening keys to group/others: `chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_* 2>/dev/null; chmod 644 ~/.ssh/*.pub 2>/dev/null`

## How it works
Permission bits on a directory govern *path lookup and listing inside* that directory, whereas `chmod(2)` checks whether the caller owns the target inode (or has `CAP_FOWNER` / `root`) and can traverse *parent* directories. Passing `-R u+rwX` updates directories before descending into them so nested locked subdirectories can still be entered and repaired.

## Common mistakes
- **Linux and macOS:** Running `find ./locked-folder -type d -exec chmod 755 {} +` *before* unlocking the top directory; `find` cannot descend into a directory missing `+x` and fails with `Permission denied`—run `chmod -R u+rwX` first.
- **Linux and macOS:** Running `chmod -R 777` to escape a lockout—**warning:** `777` grants write and execute rights to every local user or compromised service and breaks strict tools like SSH. Use `u+rwX` or `755`/`644` (or `700`/`600` for private folders).
- **Linux and macOS:** Running recursive `sudo chmod` on system directories (`/`, `/etc`, `/usr`, `/var`)—**warning:** bulk permission changes on system paths can break `sudo`, SSH, or SUID binaries. Check `ls` first and restrict repairs to the specific affected directory.

## See also
- [chmod](/command/chmod)
- [ls](/command/ls)
- [find](/command/find)
- [How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?](/how/)
- [How do I change file and folder ownership (`chown`) safely without following symlinks or touching system paths?](/how/how-change-owner-and-group-recursively)
