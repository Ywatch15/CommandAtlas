---
slug: chflags
name: chflags
aliases:
  - change flags
category: permissions
tags:
  - macos
  - bsd
  - permissions
  - security
  - immutable
difficulty: intermediate
supportedOS:
  - macos
supportedShells:
  - bash
  - zsh
intentPhrases:
  - lock file on macos
  - make file immutable macos
  - remove uchg flag macos
  - unhide file in finder terminal
relatedCommands:
  - chattr
  - chmod
  - ls
alternatives:
  - chattr
  - chmod
status: draft
---

## What is it?

`chflags` (change flags) is a macOS and BSD utility used to set or clear extended filesystem flags on files and directories—such as the user immutable (`uchg`) flag, the system immutable (`schg`) flag, and the Finder `hidden` flag.

## Why does it exist?

Standard POSIX `rwx` permission bits cannot prevent the file owner (or `root`) from accidentally overwriting or deleting a file when the parent directory is writable. `chflags` exposes BSD inode flags so macOS users and administrators can lock files against modification or deletion (`uchg`), mark files append-only (`uappnd`), or hide items from Finder (`hidden`).

## Syntax

```bash
chflags [-fhv] [-R [-H | -L | -P]] flags file ...
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `uchg` / `nouchg` | Sets or clears the user immutable flag (prevents edits, renames, or deletion). | `chflags uchg config.plist` |
| `schg` / `noschg` | Sets or clears the system immutable flag (requires `sudo`; protected by SIP). | `sudo chflags schg /Library/Preferences/app.plist` |
| `uappnd` / `nouappnd` | Sets or clears the user append-only flag. | `chflags uappnd audit.log` |
| `hidden` / `nohidden` | Hides or unhides a file or folder in macOS Finder. | `chflags nohidden ~/Library` |
| `-R` | Applies flag changes recursively to directories and their contents. | `chflags -R nouchg ./locked-dir` |
| `-P` | With `-R`, does not follow symbolic links (default). | `chflags -RP nouchg ./project` |

## Examples

```bash
chflags uchg notes.txt
```

> Locks `notes.txt` with the user immutable flag so even the file owner cannot edit, rename, or delete it until `nouchg` is applied.

```bash
ls -lO notes.txt && chflags nouchg notes.txt
```

> Uses `ls -lO` on macOS to inspect active BSD flags, then clears `uchg` so `notes.txt` becomes editable again.

```bash
chflags nohidden ~/Library
```

> Clears the `hidden` flag on your `~/Library` folder so it remains visible in macOS Finder.

## Real-World Scenarios

**Unlocking a Locked Config File on macOS**

```bash
ls -lO /path/to/config.plist
chflags nouchg /path/to/config.plist
```

> When `rm` or an editor fails with `Operation not permitted` on macOS despite `chmod u+w`, `ls -lO` reveals `uchg` and `chflags nouchg` clears the lock cleanly.

## When should it NOT be used?

- **On Linux:** **Reason:** `chflags` is a BSD/macOS command and does not exist on standard Linux distributions. **Use instead:** `chattr` and `lsattr`.
- **For multi-user access control:** **Reason:** `chflags` sets file-level behavioral flags, not per-user permissions. **Use instead:** `chmod` or macOS ACLs (`chmod +a`).

## Alternatives

- **`chattr`:** Linux equivalent for setting immutable (`+i`) and append-only (`+a`) inode flags on ext2/ext3/ext4/xfs/btrfs.
- **`chmod`:** Standard POSIX permission utility for controlling read, write, and execute access by user, group, and others.

## How it works internally

`chflags` calls the BSD `chflags(2)` or `lchflags(2)` system call to modify the `st_flags` bitmask stored in the file's APFS or HFS+ inode. Before modifying or unlinking a file, the macOS VFS checks `st_flags` and returns `EPERM` (`Operation not permitted`) if `uchg` or `schg` is set.

## Performance Notes

- Updating flags on a single file is an instantaneous metadata operation.
- Recursive operations (`chflags -R`) scale linearly with the number of files traversed.

## Security Notes

- Any user who owns a file can clear `uchg` (`chflags nouchg`); only `root` can set or clear `schg` (and macOS System Integrity Protection restricts `schg` on system paths).

## Common Mistakes

- **Running `chattr +i` on macOS:** Getting `command not found`; use `chflags uchg` and `ls -lO` on macOS.
- **Forgetting `nouchg` before `rm -rf`:** Even `sudo rm -rf` fails with `Operation not permitted` on `uchg` files until `chflags -R nouchg` is run first.

## Best Practices

- Always inspect active flags with `ls -lO` before changing or removing locks.
- Prefer `uchg` for user-owned files so you do not need `sudo` to unlock them later.

## Interview Questions

**Q:** How do you diagnose and fix `Operation not permitted` when deleting a file you own on macOS?
**A:** Run `ls -lO <file>` to check for BSD flags such as `uchg` or `schg`. If `uchg` is present, unlock it with `chflags nouchg <file>` before deleting.

## Practice Problems

**Problem:** Lock `production.env` on macOS against accidental deletion, verify the flag, and then unlock it.
**Hint:** Use `chflags uchg`, `ls -lO`, and `chflags nouchg`.
**Solution:** `chflags uchg production.env && ls -lO production.env && chflags nouchg production.env`

## References

- [macOS chflags(1) Manual Page](https://ss64.com/mac/chflags.html)
