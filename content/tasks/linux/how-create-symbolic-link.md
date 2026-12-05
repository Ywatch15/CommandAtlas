---
slug: how-create-symbolic-link
question: How do I create a shortcut (symbolic link) pointing to another file or folder and update it safely?
alsoAsked:
  - create symlink in linux terminal
  - ln -s argument order target vs link name
  - update existing symlink to point to new folder
  - delete a symbolic link without deleting target folder
  - soft link vs hard link linux
  - check where a symlink points linux
  - ln -sfn command explained
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ ls, rm ]
relatedTasks: [ how-find-and-remove-broken-symlinks, how-delete-files-and-folders-safely, how-find-which-binary-runs ]
status: draft
---

## Short answer
Run `ln -s <target-path> <link-name>` using the real target first and the new shortcut name second, and use `ln -sfn <new-target> <existing-link>` to repoint an existing symlink cleanly.

```bash
ln -s /opt/releases/v2.1 /var/www/current
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Create a symbolic link using an absolute path for the target so the link never breaks if moved or created from another directory:
   ```bash
   ln -s /opt/releases/v2.1 /var/www/current
   ```
   > Creates the symlink `/var/www/current` pointing to `/opt/releases/v2.1` and prints no output on success.

2. Verify the symlink target and confirm it is not broken:
   ```bash
   ls -ld /var/www/current
   ```
   > Displays permissions starting with `l` (`lrwxrwxrwx`) followed by `/var/www/current -> /opt/releases/v2.1`.

3. Safely repoint the existing symlink to a new version directory (without nesting the link inside the old directory):
   ```bash
   ln -sfn /opt/releases/v2.2 /var/www/current
   ```
   > Atomically replaces `/var/www/current` so it now points to `/opt/releases/v2.2`; `-n` (alias `-h` on BSD/macOS) prevents `ln` from following the existing symlink into `/opt/releases/v2.1`.

4. Remove a symbolic link without touching the target directory (never include a trailing slash):
   ```bash
   rm /var/www/current
   ```
   > Deletes only the symlink pointer itself while leaving `/opt/releases/v2.2` and its files completely intact.

#### Variations
- Print the exact target stored in a symlink (or resolve chained symlinks with `-f`): `readlink /var/www/current`
- Create a symlink inside the current directory using the target's basename automatically: `ln -s /etc/nginx/sites-available/app.conf .`
- Create a symlink cleanly on both Linux and macOS when replacing a symlinked directory: `ln -sfn /opt/releases/v2.2 /var/www/current` (both GNU `ln` and BSD/macOS `ln` accept `-n` as no-dereference)

## How it works
A symbolic link (`-s`) is a lightweight filesystem entry storing a path string pointing to another file or directory, even across different filesystems. Unlike a hard link (plain `ln` without `-s`, which shares an inode on the same filesystem and cannot link directories), a symlink simply redirects path lookups to its target.

## Common mistakes
- **Linux and macOS:** Reversing the argument order (`ln -s link-name target`), which creates a broken link in the wrong place; remember the exact same order as `cp` and `mv`: **existing source first, new link second**.
- **Linux and macOS:** Running `ln -sf /new/dir /var/www/current` without `-n` when `/var/www/current` already points to a directory; without `-n`, `ln` follows the existing symlink and creates a nested link at `/opt/releases/v2.1/dir` instead of replacing `/var/www/current`.
- **Linux and macOS:** Running `rm -rf /var/www/current/` with a trailing slash to delete a directory symlink—**warning:** adding `-r` and a trailing `/` can dereference the symlink and permanently delete files inside the target directory! Always inspect with `ls -ld <link>` first and remove symlinks with plain `rm /var/www/current` (no `-r`, no trailing `/`).
- **Linux and macOS:** Using a relative path from the wrong working directory (`cd /tmp && ln -s ./file /var/www/link`), which creates a broken link because relative symlink targets are resolved relative to the *symlink's own directory* (`/var/www`), not your current shell directory.

## See also
- [rm](/command/rm)
- [How do I locate broken symbolic links in a directory tree and preview them before removing them?](/how/how-find-and-remove-broken-symlinks)
- [How do I delete a file or a non-empty folder without accidentally wiping the wrong thing?](/how/how-delete-files-and-folders-safely)
