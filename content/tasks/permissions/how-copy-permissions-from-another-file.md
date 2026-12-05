---
slug: how-copy-permissions-from-another-file
question: How do I copy the exact permission settings or ownership from one reference file onto another?
alsoAsked:
- copy permissions from one file to another linux
- chmod --reference and chown --reference explained
- clone file permissions and ACLs to another file
- copy ACL permissions from reference file in powershell
- copy permissions from file A to file B on macos
- duplicate NTFS permissions using Get-Acl and Set-Acl
- match file mode and owner to another file
category: permissions
difficulty: intermediate
platforms: [unix, powershell]
commands: [chmod, chown, getfacl, setfacl]
relatedTasks: [how-check-who-has-access-to-file, how-backup-and-restore-folder-acls, how-change-file-owner-to-myself]
status: draft
---

## Short answer
Clone mode bits, ownership or full ACLs directly from a reference file onto a target file.
- **Linux:** `chmod --reference=<ref> <target>` and `sudo chown --reference=<ref> <target>` (or `getfacl <ref> | setfacl --set-file=- <target>` for ACLs)
- **PowerShell:** `Get-Acl -Path <ref> | Set-Acl -Path <target>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Copy standard Unix permission bits from a reference file onto a target file on GNU/Linux:
   ```bash
   chmod --reference=good.conf new.conf
   ```
   > Sets `new.conf` to the exact same octal mode as `good.conf` without looking up numeric codes.
2. Copy owner and group from the reference file on GNU/Linux:
   ```bash
   sudo chown --reference=good.conf new.conf
   ```
   > Matches `new.conf`'s owner and group to `good.conf`.
3. Copy full POSIX ACLs (including named user/group rules and masks) on Linux:
   ```bash
   getfacl good.conf | setfacl --set-file=- new.conf
   ```
   > Pipes the complete ACL definition from `good.conf` directly onto `new.conf`.
4. On macOS (BSD `chmod` and `chown` do not support `--reference`), read the octal mode via `stat` and apply it:
   ```bash
   chmod "$(stat -f '%Lp' good.conf)" new.conf
   ```
   > Reads `good.conf`'s octal permissions (`644`, `600`, etc.) and applies them to `new.conf`.
#### Variations
- Copy ownership on macOS using BSD `stat`: `sudo chown "$(stat -f '%u:%g' good.conf)" new.conf`
#### Gotchas
- `chmod --reference` and `chown --reference` are GNU coreutils extensions and will fail on macOS with `illegal option`.

### Windows PowerShell
#### Steps
1. Preview the reference file's ACL before copying it:
   ```powershell
   (Get-Acl .\good.conf).Access | Format-Table IdentityReference, FileSystemRights, AccessControlType -AutoSize
   ```
   > Confirms the exact permissions you are about to apply to `new.conf`.
2. Copy the full NTFS security descriptor (ACL rules) from `good.conf` onto `new.conf`:
   ```powershell
   Get-Acl -Path .\good.conf | Set-Acl -Path .\new.conf
   ```
   > Replaces `new.conf`'s ACL with `good.conf`'s ACL; run PowerShell as administrator if the reference file has a different owner.
3. Verify both files now show matching access rules:
   ```powershell
   (Get-Acl .\new.conf).Access | Format-Table IdentityReference, FileSystemRights, AccessControlType -AutoSize
   ```
   > Confirms `new.conf` matches `good.conf`.
#### Gotchas
- Command Prompt has no built-in one-step command to copy one file's ACL directly onto a differently named file (`icacls /save` ties saved entries to the original filename).
- `Get-Acl | Set-Acl` also attempts to copy the *owner*; if you are not running as administrator and the reference file is owned by someone else, `Set-Acl` can fail with `The security identifier is not allowed to be the owner of this object`.

## How it works
Reference-copy tools read the mode bits, owner/group IDs or full ACL object from the source file's metadata and write that exact structure onto the target file in one operation, eliminating manual transcription errors.

## Common mistakes
- **Linux:** Running `chmod --reference` expecting it to copy extended ACLs (`setfacl`) too; `chmod --reference` only copies standard Unix permission bits—use `getfacl <ref> | setfacl --set-file=- <target>` when `+` ACLs are present.
- **macOS:** Copying a GNU/Linux `chmod --reference` command onto macOS and hitting an option error; use `chmod "$(stat -f '%Lp' ref)" target` on macOS.

## See also
- [chmod](/command/chmod)
- [chown](/command/chown)
- [getfacl](/command/getfacl)
- [setfacl](/command/setfacl)
- [How do I inspect the exact permissions and access control list (ACL) on a file or folder?](/how/how-check-who-has-access-to-file)
- [Before changing permissions across a large directory, how do I back up all existing ACLs so I can restore them if something breaks?](/how/how-backup-and-restore-folder-acls)
