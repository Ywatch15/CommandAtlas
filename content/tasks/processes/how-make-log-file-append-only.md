---
slug: how-make-log-file-append-only
question: How do I make a log file append-only so programs can add new lines but nobody can erase or tamper with old entries?
alsoAsked:
- make log file append only in linux
- chattr +a append only log
- prevent log truncation or deletion linux
- check append flag with lsattr
- append only attribute on log file
category: processes
difficulty: advanced
platforms: [unix]
commands: [chattr, lsattr]
relatedTasks: [how-protect-file-from-accidental-deletion, how-fix-operation-not-permitted-even-as-root]
status: draft
---

## Short answer
Inspect current attributes with `lsattr` and apply the append-only flag (`+a`) with `chattr` on supported Linux filesystems.
- **Linux and macOS:** `sudo chattr +a /var/log/app.log`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check existing attributes on the target log file:
   ```bash
   lsattr /var/log/app.log
   ```
   > Displays current attribute flags for `/var/log/app.log`.
2. Set the append-only attribute (`+a`) with `chattr`:
   ```bash
   sudo chattr +a /var/log/app.log
   ```
   > Allows appending new data to `/var/log/app.log` while blocking overwriting, truncating, or deleting existing content.
3. Verify the `a` flag is set:
   ```bash
   lsattr /var/log/app.log
   ```
   > Shows `a` in the attribute output for `/var/log/app.log`.
#### Variations
- Remove the append-only attribute when rotating or maintaining the log: `sudo chattr -a /var/log/app.log`
- Check attributes across multiple log files in a directory: `lsattr /var/log/*.log`
#### Gotchas
- Windows has no `chattr +a` equivalent; log integrity on Windows typically relies on restricted ACLs (`icacls` / `Get-Acl`) and centralized log forwarding.

## How it works
The append-only (`a`) inode flag instructs the kernel on supporting filesystems to permit opening the file only with `O_APPEND` for writing, preventing existing bytes from being overwritten or truncated and blocking unlinking/renaming of the entry.

## Common mistakes
- **Linux and macOS:** Forgetting to clear `+a` (`sudo chattr -a`) before log rotation or file cleanup tools run, causing log rotation to fail with `Operation not permitted`.
- **Linux and macOS:** Assuming `+a` works on every filesystem or network mount; check filesystem support and test appending first.

## See also
- [chattr](/command/chattr)
- [lsattr](/command/lsattr)
- [How do I lock a critical config file so not even an administrator can accidentally overwrite or delete it?](/how/how-protect-file-from-accidental-deletion)
- [I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?](/how/how-fix-operation-not-permitted-even-as-root)
