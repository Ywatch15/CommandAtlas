---
slug: how-change-file-owner-and-group
question: Files created with sudo belong to root—how do I change ownership of a folder back to my user?
alsoAsked:
  - change owner of directory recursively linux
  - chown user and group of folder
  - fix root owned files in home directory
  - chown -R $USER command explained
  - change only group ownership of a file linux
  - operation not permitted when running chown
  - transfer folder ownership to www-data or nginx
category: permissions
difficulty: intermediate
platforms: [ unix ]
commands: [ chown, ls, whoami ]
relatedTasks: [ how-check-who-am-i-and-groups, how-set-permissions-files-vs-folders, how-fix-permission-denied-script ]
status: draft
---

## Short answer
Inspect the current path first with `ls -ld`, then run `sudo chown -R "$USER":"$(id -gn)" <folder>` to recursively reassign both owner and primary group back to your user.

```bash
sudo chown -R "$USER":"$(id -gn)" ./my-project
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check current ownership and verify you are targeting the exact intended directory:
   ```bash
   ls -ld ./my-project && ls -la ./my-project | head -n 15
   ```
   > Displays the current owner and group (for example, `root root`) and confirms the directory path before running recursive changes.

2. Recursively change both owner and primary group to your current user:
   ```bash
   sudo chown -R "$USER":"$(id -gn)" ./my-project
   ```
   > Reassigns ownership of `./my-project` and all files and subdirectories inside it; prints no output on success (add `-c` on GNU/Linux to print only changed entries).

3. Verify the updated ownership:
   ```bash
   ls -ld ./my-project
   ```
   > Shows your username and group (for example, `alex alex`) in columns 3 and 4.

#### Variations
- Assign a folder to a specific web server user and group (such as Nginx/Apache on Debian/Ubuntu): `sudo chown -R www-data:www-data /var/www/app`
- Change only the group while keeping the existing owner unchanged: `sudo chown -R :developers ./shared-repo` (or `sudo chgrp -R developers ./shared-repo`)
- Change ownership of a symbolic link itself rather than the file it points to: `sudo chown -h "$USER":"$(id -gn)" ./my-symlink`
- Change ownership only for files currently owned by `root` inside a mixed directory (GNU/Linux only): `sudo chown -R --from=root "$USER":"$(id -gn)" ./my-project`

## How it works
Every file and directory stores a numeric owner UID and group GID in its inode metadata. Regular users cannot give away or reclaim root-owned files for security reasons, so `sudo chown` invokes the `chown(2)` syscall as `root` to update those IDs. Passing `-R` walks the directory tree recursively without following symbolic links by default (`-P`).

## Common mistakes
- **Linux and macOS:** Running `sudo chown -R "$USER" /` or `sudo chown -R "$USER" /var` due to a typo or unquoted empty variable (`sudo chown -R "$USER" "$TARGET_DIR"`)—**warning:** recursively chowning system directories breaks `sudo`, SSH, and system daemons immediately. Always verify the exact path with `ls -ld "$TARGET_DIR"` before running `sudo chown -R`, and pass `--preserve-root` on GNU/Linux.
- **Linux and macOS:** Passing `-L` with `sudo chown -R` (`chown -RL`), which follows symlinks inside the folder and accidentally changes ownership of system files outside your project; leave the default no-dereference behavior (`-P`).
- **Linux and macOS:** Using the deprecated dot separator (`chown user.group file`), which breaks on usernames containing dots; always use a colon (`user:group`).

## See also
- [chown](/command/chown)
- [How do I check my current username, user ID, and which permission groups I belong to?](/how/how-check-who-am-i-and-groups)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
