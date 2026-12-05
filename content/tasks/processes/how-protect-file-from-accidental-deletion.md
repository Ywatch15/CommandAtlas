---
slug: how-protect-file-from-accidental-deletion
question: How do I lock a critical config file so not even an administrator can accidentally overwrite or delete it?
alsoAsked:
- lock config file from deletion in linux
- prevent accidental overwrite of important file
- chattr +i protect file from root
- check if file has immutable flag with lsattr
- stop file deletion on linux
category: processes
difficulty: intermediate
platforms: [unix]
commands: [chattr, lsattr]
relatedTasks: [how-fix-operation-not-permitted-even-as-root, how-make-log-file-append-only, how-backup-and-restore-folder-acls]
status: draft
---

## Short answer
Set the immutable attribute (`+i`) on the file using `chattr` after inspecting current attributes with `lsattr`.
- **Linux and macOS:** `sudo chattr +i /path/to/critical.conf` (Linux filesystems supporting extended inode attributes)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect the file's current attributes with `lsattr`:
   ```bash
   lsattr /path/to/critical.conf
   ```
   > Prints attribute flags (such as `e`) beside the file path and exits with status `0`.
2. Lock the file against modification, truncation, rename, or deletion with `chattr +i`:
   ```bash
   sudo chattr +i /path/to/critical.conf
   ```
   > Sets the immutable flag on the inode so writes, renames, links, and deletions fail even for root until unlocked.
3. Verify the `i` flag is active:
   ```bash
   lsattr /path/to/critical.conf
   ```
   > Shows `i` in the flag column for `/path/to/critical.conf`.
#### Variations
- Lock all files inside a directory recursively when supported: `sudo chattr -R +i /path/to/dir`
- Unlock the file later when you need to edit or replace it: `sudo chattr -i /path/to/critical.conf`
#### Gotchas
- Windows has no direct `chattr +i` equivalent; NTFS permissions (`icacls` or `Get-Acl`/`Set-Acl`) manage access control, and macOS uses `chflags uchg` rather than Linux `chattr`.

## How it works
`chattr` updates filesystem-specific inode flags via `ioctl` on supported Linux filesystems such as `ext2`, `ext3`, and `ext4`. When the immutable (`i`) flag is set, the kernel rejects modifications and unlinking until the flag is cleared.

## Common mistakes
- **Linux and macOS:** Locking active configuration or package-managed files with `+i` and forgetting to run `chattr -i` before upgrades or config updates, causing unexpected write failures.
- **Linux and macOS:** Assuming `chattr` works on every filesystem type; support depends on the underlying filesystem driver.

## See also
- [chattr](/command/chattr)
- [lsattr](/command/lsattr)
- [I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?](/how/how-fix-operation-not-permitted-even-as-root)
- [How do I make a log file append-only so programs can add new lines but nobody can erase or tamper with old entries?](/how/how-make-log-file-append-only)
