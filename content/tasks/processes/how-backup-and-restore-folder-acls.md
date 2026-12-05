---
slug: how-backup-and-restore-folder-acls
question: Before changing permissions across a large directory, how do I back up all existing ACLs so I can restore them if something breaks?
alsoAsked:
- backup and restore folder acls linux
- getfacl and setfacl backup permissions
- save directory acl before chmod or setfacl
- backup ntfs permissions powershell get-acl set-acl
- backup folder permissions icacls cmd
category: processes
difficulty: advanced
platforms: [unix, powershell, cmd]
commands: [getfacl, setfacl]
relatedTasks: [how-fix-acl-mask-blocking-effective-permissions, how-protect-file-from-accidental-deletion]
status: draft
---

## Short answer
Export ACL entries before making changes, and import the saved ACL file if you need to roll back.
- **Linux and macOS:** `getfacl -R /path/to/dir > acl-backup.txt` and `setfacl --restore=acl-backup.txt` (Linux ACLs)
- **PowerShell:** `Get-Acl -Path "C:\path\to\dir" | Export-Clixml .\acl-backup.xml`
- **Command Prompt:** `icacls "C:\path\to\dir" /save acl-backup.txt /t`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Back up recursive ACLs for the target directory to a text file:
   ```bash
   getfacl -R /path/to/dir > acl-backup.txt
   ```
   > Writes file ownership, base permissions, and extended ACL entries across `/path/to/dir` into `acl-backup.txt`.
2. Restore the saved ACLs if permission changes cause issues:
   ```bash
   setfacl --restore=acl-backup.txt
   ```
   > Reapplies the recorded ACL entries from `acl-backup.txt` and exits with status `0`.
#### Variations
- Inspect the first lines of `acl-backup.txt` with `head -n 30 acl-backup.txt` to verify paths and entries before restoring.
- Note that macOS uses native extended ACLs (`chmod`/`ls -le`) rather than GNU/Linux `getfacl`/`setfacl`.
#### Gotchas
- `setfacl --restore` restores ACL entries relative to the recorded paths; ensure the directory paths still exist and you have permissions to apply them.

### Windows PowerShell
#### Steps
1. Export ACL objects for the target path using `Get-Acl`:
   ```powershell
   Get-Acl -Path "C:\path\to\dir" | Export-Clixml .\acl-backup.xml
   ```
   > Saves the serialized security descriptor object to `.\acl-backup.xml`.
2. Restore the saved ACL from the XML file with `Set-Acl`:
   ```powershell
   $acl = Import-Clixml .\acl-backup.xml
   Set-Acl -Path "C:\path\to\dir" -AclObject $acl
   ```
   > Reapplies the saved access control list to `C:\path\to\dir`.
#### Variations
- `pwsh` also runs on Linux and macOS, though Windows NTFS `Get-Acl`/`Set-Acl` security descriptors are Windows-specific.
- Include `-Recurse` on `Get-ChildItem` if you want to inspect or capture child items individually rather than only the root folder.
#### Gotchas
- `Set-Acl` can fail with an access error if your current session lacks permission to modify DACLs or take ownership on protected paths.

### Windows Command Prompt (cmd)
#### Steps
1. Save ACLs across the directory tree using built-in `icacls`:
   ```bat
   icacls "C:\path\to\dir" /save acl-backup.txt /t
   ```
   > Saves ACLs for matching files and subdirectories (`/t`) into `acl-backup.txt`.
2. Restore saved ACLs from the backup file (run as administrator if needed for restricted folders):
   ```bat
   icacls "C:\path\to\dir" /restore acl-backup.txt
   ```
   > Restores ACL entries recorded in `acl-backup.txt` onto `C:\path\to\dir`.
#### Variations
- Run `cmd` as administrator when backing up or restoring system or restricted directories.
- Omit `/t` if you only want the top-level directory entry without traversing subdirectories.
#### Gotchas
- `/restore` targets the parent directory of the saved items; double-check the path argument before running.

## How it works
Access Control Lists (ACLs) store fine-grained per-user or per-group permissions beyond basic owner/group/other bits. Exporting and importing ACL definitions snapshots those rules so you can revert unintended changes.

## Common mistakes
- **Linux and macOS:** Overwriting `acl-backup.txt` with a new `getfacl` redirect after already breaking permissions, losing your original backup.
- **Command Prompt:** Running `icacls /restore` against the wrong folder path, applying old permissions to an unintended directory.

## See also
- [getfacl](/command/getfacl)
- [setfacl](/command/setfacl)
- [I granted a user write access via ACL, but they still get "Permission denied"—how do I check and fix the ACL effective mask?](/how/how-fix-acl-mask-blocking-effective-permissions)
