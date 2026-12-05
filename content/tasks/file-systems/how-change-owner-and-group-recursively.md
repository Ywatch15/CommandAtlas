---
slug: how-change-owner-and-group-recursively
question: How do I change file and folder ownership (`chown`) safely without following symlinks or touching system paths?
alsoAsked:
  - chown recursive change owner and group linux safely
  - change owner of directory back to my user after sudo
  - chown without following symbolic links -P
  - change group ownership only with chown :group
  - operation not permitted chown non-root user fix
  - verify path before running sudo chown -R
  - chown user and group colon syntax explained
category: permissions
difficulty: intermediate
platforms: [ unix ]
commands: [ chown, ls, whoami ]
relatedTasks: [ how-recover-locked-directory-permissions, how-manage-posix-acls-on-folder ]
status: draft
---

## Short answer
Inspect the target path with `ls -ld` first, then run `sudo chown -RP "$USER":"$(whoami -gn)" <folder>` to recursively update owner and group without dereferencing symlinks.

```bash
ls -ld ./project && sudo chown -RP "$USER":"$(whoami -gn)" ./project
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify the exact target directory and its current ownership before modifying anything:
   ```bash
   ls -ld ./project && ls -la ./project | head -n 15
   ```
   > Shows the path, current owner/group, and top-level contents so you confirm you are in the right place and not targeting a system directory.

2. Recursively set both owner and primary group to your current user without following symbolic links (`-P`):
   ```bash
   sudo chown -RP "$USER":"$(whoami -gn)" ./project
   ```
   > Updates ownership across `./project` and its entries while keeping `-P` (no symlink dereferencing) active; prints no output on success.

3. Confirm the new owner and group on the directory:
   ```bash
   ls -ld ./project
   ```
   > Displays your updated `user:group` in columns 3 and 4.

#### Variations
- Change only the group while keeping each file's current owner unchanged: `sudo chown -RP :developers ./shared`
- Assign a directory tree to a service account such as `www-data`: `sudo chown -RP www-data:www-data /var/www/app`
- Change ownership of a single symlink itself rather than its target: `sudo chown -h "$USER":"$(whoami -gn)" ./link-name`

## How it works
Each filesystem inode records numeric owner (`UID`) and group (`GID`) identifiers. `chown` changes those metadata fields via the `chown(2)` syscall—requiring `root` (`sudo`) to assign arbitrary owners or reclaim root-owned files. Passing `-R` recurses into subdirectories, and `-P` ensures symlinks are not followed onto targets outside the tree.

## Common mistakes
- **Linux and macOS:** Running `sudo chown -R "$USER" /` or `sudo chown -R "$USER" /etc` or `/usr` due to a typo or unexpanded empty variable (`sudo chown -R "$USER" "$DIR"`)—**warning:** recursively altering ownership on system directories can break `sudo`, SSH, and system services immediately. Always check `ls -ld "$DIR"` first and include `--preserve-root` on GNU/Linux.
- **Linux and macOS:** Passing `-L` (`chown -RL`), which follows symbolic links into other directories and can alter ownership on unrelated system or host paths.
- **Linux and macOS:** Using a dot instead of a colon (`chown user.group`), which fails or misparses usernames containing dots; always write `user:group`.

## See also
- [chown](/command/chown)
- [ls](/command/ls)
- [whoami](/command/whoami)
- [How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?](/how/)
- [How do I recover when `chmod` removes execute permissions on a folder and locks me out?](/how/how-recover-locked-directory-permissions)
- [How do I grant a specific user or group read/write access and default inheritance using POSIX ACLs?](/how/how-manage-posix-acls-on-folder)
