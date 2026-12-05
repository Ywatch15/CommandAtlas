---
slug: how-recover-from-accidental-chmod-on-dir
question: I accidentally removed execute permissions on a folder and locked myself out—how do I restore safe permissions?
alsoAsked:
  - accidentally ran chmod 644 on a folder and locked myself out
  - restore execute permission on directory linux
  - cannot cd into folder permission denied after chmod
  - fix chmod 000 on directory recursively linux
  - chmod -R u+rwX restore folder traversal safely
  - undo bad chmod on project directory
  - check and repair directory permissions with stat and chmod
category: permissions
difficulty: advanced
platforms: [ unix ]
commands: [ chmod, ls, find ]
relatedTasks: [ how-set-permissions-files-vs-folders, how-fix-permission-denied-script, how-change-file-owner-and-group, how-check-what-file-type-or-metadata ]
status: draft
---

## Short answer
Because permission changes check inode ownership rather than directory access, restore owner traversal on the locked folder immediately with `chmod u+rwx <dir>`, or recover a recursively broken tree with `chmod -R u+rwX <dir>`.

```bash
chmod -R u+rwX ./locked-dir
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect the folder's current mode and owner using `stat` (works even when you cannot enter or list the folder):
   ```bash
   stat -c '%a %A %U:%G %n' ./locked-dir
   ```
   > Prints the numeric mode, symbolic permissions, and owner (for example, `644 drw-r--r-- alex:alex ./locked-dir`; on macOS/BSD, run `stat -f '%Lp %Sp %Su:%Sg %N' ./locked-dir`).

2. Restore read, write, and execute permissions for the owner on the top directory (and recursively on every locked subdirectory) without making plain files executable:
   ```bash
   chmod -R u+rwX ./locked-dir
   ```
   > Applies `rwx` to directories in pre-order before descending into them, and `rw` to regular files while preserving any files that were already executable.

3. Reapply standard clean permissions across directories (`755`) and regular files (`644`) once traversal works again:
   ```bash
   find ./locked-dir -type d -exec chmod 755 {} + && find ./locked-dir -type f -exec chmod 644 {} +
   ```
   > Restores `rwxr-xr-x` on every folder and `rw-r--r--` on every regular file (skip the second command if the directory contains scripts or binaries that need to remain executable).

4. Verify you can enter and list the folder normally:
   ```bash
   ls -ld ./locked-dir && ls -la ./locked-dir | head -n 15
   ```
   > Confirms `drwxr-xr-x` on `./locked-dir` and lists its contents without `Permission denied` errors.

#### Variations
- Unlock a single folder without touching anything inside it: `chmod u+rwx ./locked-dir`
- Restore strict owner-only permissions on a locked `~/.ssh` folder and its keys: `chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_* && chmod 644 ~/.ssh/*.pub`
- Unlock a folder owned by `root` (such as a system or web directory): `sudo chmod -R u+rwX /var/www/site`
- Recover if someone accidentally removed execute permission from `/usr/bin/chmod` itself on Linux: `sudo python3 -c 'import os; os.chmod("/usr/bin/chmod", 0o755)'` (or invoke the dynamic linker directly: `sudo /lib64/ld-linux-x86-64.so.2 /usr/bin/chmod 755 /usr/bin/chmod`)

## How it works
On Unix filesystems, changing a directory's mode with `chmod` requires owning that directory's inode (or being `root`) and having execute (`x`) permission on its *parent* directories—not on the locked directory itself. With uppercase `X`, `chmod -R u+rwX` grants execute permission to every directory as it enters it so it can unlock deeply nested folders that `find` could not traverse while locked.

## Common mistakes
- **Linux and macOS:** Running `find ./locked-dir -type d -exec chmod 755 {} +` *before* unlocking the outer directory with `chmod u+rwx ./locked-dir`; `find` fails immediately with `Permission denied` when it cannot descend into locked subfolders—always unlock with `chmod -R u+rwX` first.
- **Linux and macOS:** Panicking and running `chmod -R 777 ./locked-dir` to escape the lockout—**warning:** `777` makes every file world-writable and executable by any local user or compromised service, and breaks SSH keys (`~/.ssh` refuses to work if group- or world-accessible). Use `u+rwX` or `755`/`644` (or `700`/`600` for private folders) instead.
- **Linux and macOS:** Running `sudo chmod -R 755 /` or `sudo chmod -R 755 /etc` after an accident—**warning:** bulk-rewriting permissions on system directories strips SUID bits, exposes `/etc/shadow`, and breaks `sudo` and SSH logins. Check exact paths with `stat` first and never run recursive `chmod` on system roots.

## See also
- [chmod](/command/chmod)
- [find](/command/find)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
- [Linux says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-fix-permission-denied-script)
