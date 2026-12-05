---
slug: how-fix-operation-not-permitted-even-as-root
question: I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?
alsoAsked:
- operation not permitted as root on file
- cannot delete file with sudo rm -rf
- remove immutable flag chattr -i
- check attributes with lsattr when permission denied
- unlock locked file even as root
category: processes
difficulty: intermediate
platforms: [unix]
commands: [lsattr, chattr]
relatedTasks: [how-protect-file-from-accidental-deletion, how-make-log-file-append-only, how-understand-and-check-setuid-permission]
status: draft
---

## Short answer
Inspect file attributes with `lsattr` first, and if the immutable (`i`) or append-only (`a`) attribute is set, clear it with `chattr -i` (or `chattr -a`) before editing or deleting.
- **Linux and macOS:** `lsattr <file> && sudo chattr -i <file>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check existing inode attributes on the file with `lsattr`:
   ```bash
   lsattr /path/to/file
   ```
   > Displays attribute flags for `/path/to/file`; look for `i` (immutable) or `a` (append-only).
2. Remove the immutable attribute (`-i`) if present:
   ```bash
   sudo chattr -i /path/to/file
   ```
   > Clears the immutable flag so normal file edits, renames, or deletions can proceed.
3. Verify the flag is gone before performing your edit or deletion:
   ```bash
   lsattr /path/to/file
   ```
   > Confirms `i` is no longer listed in the attributes output.
#### Variations
- Remove an append-only flag if `a` is set instead of `i`: `sudo chattr -a /path/to/file`
- Inspect attributes on a directory itself rather than its contents: `lsattr -d /path/to/dir`
#### Gotchas
- Windows has no `lsattr`/`chattr` equivalent; on Windows, check permissions or ownership via `icacls` or `Get-Acl` if an operation is denied.

## How it works
Even with root (`UID 0`) privileges, the Linux kernel enforces the immutable (`i`) inode flag on supported filesystems until an authorized process clears the flag with `chattr -i`.

## Common mistakes
- **Linux and macOS:** Running `sudo rm -rf` blindly when `Operation not permitted` is caused by an immutable flag; check `lsattr` first and remove only the blocking attribute after confirming the file should be changed or removed.
- **Linux and macOS:** Forgetting that other factors (such as read-only mounts or security modules) can also return `Operation not permitted` if `lsattr` shows no `i` or `a` flag.

## See also
- [lsattr](/command/lsattr)
- [chattr](/command/chattr)
- [How do I lock a critical config file so not even an administrator can accidentally overwrite or delete it?](/how/how-protect-file-from-accidental-deletion)
- [How do I make a log file append-only so programs can add new lines but nobody can erase or tamper with old entries?](/how/how-make-log-file-append-only)
