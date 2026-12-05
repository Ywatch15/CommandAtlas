---
slug: how-change-symlink-ownership-without-changing-target
question: How do I change the ownership of a symbolic link itself without modifying the real file or folder it points to?
alsoAsked:
- change owner of symlink without changing target
- chown symlink itself -h flag
- change ownership of symbolic link in linux
- chown -h user:group symlink
- update symlink owner not target file
category: processes
difficulty: advanced
platforms: [unix]
commands: [chown]
relatedTasks: [how-understand-and-check-setuid-permission, how-fix-operation-not-permitted-even-as-root]
status: draft
---

## Short answer
Pass `-h` (`--no-dereference`) to `chown` so it updates the symbolic link itself rather than following it to the target file or directory.
- **Linux and macOS:** `sudo chown -h newuser:newgroup my-symlink`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect current ownership of the symlink and its target before changing anything:
   ```bash
   ls -ld my-symlink && ls -Ld my-symlink
   ```
   > Shows the symlink's own owner/group (`ls -ld`) and the target's owner/group (`ls -Ld`).
2. Change ownership of the symbolic link itself using `-h`:
   ```bash
   sudo chown -h newuser:newgroup my-symlink
   ```
   > Updates the owner and group of `my-symlink` without modifying the target file or directory.
3. Confirm the symlink's ownership changed while the target stayed untouched:
   ```bash
   ls -ld my-symlink && ls -Ld my-symlink
   ```
   > Displays `newuser:newgroup` on `my-symlink` while keeping the target's original ownership.
#### Variations
- Change only the owner or only the group on the symlink: `sudo chown -h newuser my-symlink` or `sudo chown -h :newgroup my-symlink`
- Note that GNU/BSD `chown` generally defaults to `-h` when `-R` is not used, but passing `-h` explicitly makes your intent clear and safe.
#### Gotchas
- Windows has no direct `chown -h` equivalent; Windows symbolic links and NTFS ownership are managed via `icacls` / `takeown` or `Get-Acl` / `Set-Acl` in PowerShell.

## How it works
By default, `chown` on a file argument dereferences symbolic links and changes ownership of the target object instead of the link inode. Passing `-h` (`--no-dereference`) tells `chown` to operate directly on the symbolic link entry itself.

## Common mistakes
- **Linux and macOS:** Running `chown -hR` recursively across directories containing symlinks without checking whether you want symlink targets or only links affected.
- **Linux and macOS:** Assuming a symlink's permissions or ownership control access to the target file—access permissions are checked against the target file itself once resolved.

## See also
- [chown](/command/chown)
- [What does the "s" in file permissions mean, and how do I inspect or safely remove setuid on a program?](/how/how-understand-and-check-setuid-permission)
- [I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?](/how/how-fix-operation-not-permitted-even-as-root)
