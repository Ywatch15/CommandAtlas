---
slug: how-fix-acl-mask-blocking-effective-permissions
question: I granted a user write access via ACL, but they still get "Permission denied"—how do I check and fix the ACL effective mask?
alsoAsked:
- acl write permission not working permission denied
- fix effective mask with setfacl
- check acl mask using getfacl
- user still denied write access despite acl
- setfacl -m m:rwx mask
category: processes
difficulty: advanced
platforms: [unix]
commands: [getfacl, setfacl]
relatedTasks: [how-backup-and-restore-folder-acls, how-protect-file-from-accidental-deletion]
status: draft
---

## Short answer
Inspect the ACL with `getfacl <path>` to check the `mask::` line, and raise the effective mask with `setfacl -m m::rwx <path>` (or `m::rx` for read/execute).
- **Linux and macOS:** `getfacl /path/to/file && setfacl -m m::rwx /path/to/file`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect current ACL entries and the `mask` entry with `getfacl`:
   ```bash
   getfacl /path/to/file
   ```
   > Prints user, group, and `mask::` permissions; if `mask::` lacks `w` (`r-x` instead of `rwx`), effective permissions for named users/groups are capped.
2. Update the ACL mask so write access is permitted in the effective mask:
   ```bash
   setfacl -m m::rwx /path/to/file
   ```
   > Sets the ACL mask to `rwx` on `/path/to/file` and exits with status `0`.
3. Re-check `getfacl` to confirm `#effective:` permissions now include `w`:
   ```bash
   getfacl /path/to/file
   ```
   > Shows updated `mask::rwx` and `#effective:rw-` (or `rwx`) for the target user entry.
#### Variations
- Recalculate and set mask recursively across a directory when needed: `setfacl -R -m m::rwx /path/to/dir`
- Set a read-only effective mask (`r--` or `r-x`) instead of `rwx` if write access is not intended: `setfacl -m m::r-x /path/to/file`
#### Gotchas
- Windows NTFS ACLs do not use a POSIX `mask` entry in the same way; Windows evaluates explicit Deny/Allow ACEs and inheritance directly via `Get-Acl`/`Set-Acl` or `icacls`.

## How it works
On POSIX ACLs, the `mask` entry acts as a ceiling on the maximum effective permissions granted to named users, owning group, and named groups. Even if a user entry says `rwx`, a `mask::r-x` entry masks out write (`w`) so the `#effective:` permission becomes `r-x`.

## Common mistakes
- **Linux and macOS:** Granting `setfacl -m u:alice:rw file.txt` while `mask` is still `r--`, then wondering why `alice` cannot write until `mask` is updated.
- **Linux and macOS:** Running `chmod` on a file with ACLs without realizing `chmod` updates the group/mask bits and can lower the effective ACL mask.

## See also
- [getfacl](/command/getfacl)
- [setfacl](/command/setfacl)
- [Before changing permissions across a large directory, how do I back up all existing ACLs so I can restore them if something breaks?](/how/how-backup-and-restore-folder-acls)
