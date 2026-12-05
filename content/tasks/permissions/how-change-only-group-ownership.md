---
slug: how-change-only-group-ownership
question: How do I change only the group assigned to a file or folder without changing its owner?
alsoAsked:
- change group ownership of file or folder linux macos
- chgrp command explained with examples
- chown :group syntax change group only
- assign folder to developers or www-data group
- recursive chgrp without following symlinks
- operation not permitted when running chgrp
- check which groups I can assign with chgrp
category: permissions
difficulty: beginner
platforms: [unix]
commands: [chgrp, chown]
relatedTasks: [how-change-file-owner-to-myself, how-change-folder-owner-recursively, how-allow-group-collaborate-in-shared-folder]
status: draft
---

## Short answer
Use `chgrp <group> <path>` (or `chown :<group> <path>`) to update only the group on a file or directory while leaving its owner untouched.
- **Linux and macOS:** `chgrp -RP developers ./shared-project`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check current owner, group and which groups your user belongs to:
   ```bash
   ls -ld ./shared-project && id -Gn
   ```
   > Shows the folder's current `owner group` (columns 3 and 4) and every group your account belongs to.
2. Change only the group on a single file:
   ```bash
   chgrp developers ./config.yaml
   ```
   > Updates the file's group to `developers` while preserving the existing owner.
3. Recursively update only the group across a folder without following symbolic links (`-P`):
   ```bash
   sudo chgrp -RP developers ./shared-project
   ```
   > Reassigns group ownership across `./shared-project` and its contents; verify afterward with `ls -ld ./shared-project`.
#### Variations
- Perform the exact same group-only change using `chown` with a leading colon: `sudo chown -RP :developers ./shared-project`
- Change the group of a symbolic link itself rather than its target: `chgrp -h developers ./my-link`
#### Gotchas
- Windows NTFS does not use a single Unix-style primary group permission slot for day-to-day folder sharing; instead, grant a Windows group access directly in the folder's ACL using `icacls <folder> /grant "GroupName:(OI)(CI)M"`.
- As a non-root user on Unix, you can only `chgrp` files *you own* to groups *you belong to*; assigning any other group or changing files owned by someone else requires `sudo`.

## How it works
Every Unix inode stores a separate numeric owner (`UID`) and group (`GID`). `chgrp` (and `chown :<group>`) invokes `chown(2)` passing `-1` for the UID so the kernel leaves the owner unchanged and updates only the GID.

## Common mistakes
- **Linux and macOS:** Forgetting the leading colon in `chown developers ./shared-project`, which changes the *owner* to a user named `developers` instead of changing the *group*; use `chgrp developers` or `chown :developers`.
- **Linux and macOS:** Changing the group of a shared folder with `chgrp` but forgetting to add group write (`chmod g+w`) or the `setgid` bit (`chmod g+s`), leaving teammates unable to edit files or creating new files under their personal group instead of `developers`.

## See also
- [chgrp](/command/chgrp)
- [chown](/command/chown)
- [Multiple people share a project folder, but new files keep getting created with the wrong group—how do I make new files inherit the folder's group?](/how/how-allow-group-collaborate-in-shared-folder)
- [How do I change the owner and group of an entire folder and everything inside it safely?](/how/how-change-folder-owner-recursively)
