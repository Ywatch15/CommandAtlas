---
slug: how-grant-one-user-folder-access
question: How do I give one specific user read and write access to a folder without changing its owner or group?
alsoAsked:
- grant one user read write permission on folder
- setfacl give single user access without changing owner
- add user to folder permissions linux macos
- grant user modify permission on folder in powershell
- icacls grant specific user read write access command prompt cmd
- give deploy or www-data user access to directory
- share folder with one extra user safely
category: permissions
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [setfacl, getfacl]
relatedTasks: [how-make-new-files-inherit-acl-rules, how-remove-acl-entries-from-folder, how-check-who-has-access-to-file, how-fix-acl-mask-blocking-effective-permissions]
status: draft
---

## Short answer
Add a named user ACL entry so that user gets read/write access while the folder's existing owner and group stay unchanged.
- **Linux:** `sudo setfacl -R -m u:<user>:rwX <folder>` (**macOS:** `chmod +a "<user> allow read,write,execute,append,delete,add_file,add_subdirectory,delete_child" <folder>`)
- **PowerShell:** `icacls <folder> /grant "<user>:(OI)(CI)M"`
- **Command Prompt:** `icacls <folder> /grant "<user>:(OI)(CI)M"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect existing permissions and ACLs on the folder first on Linux:
   ```bash
   getfacl /srv/shared
   ```
   > Shows the current owner, group and any existing ACL entries.
2. Grant the specific user (`alex`) read/write access on existing files and read/write/traverse on directories (uppercase `X` prevents making plain files executable):
   ```bash
   sudo setfacl -R -m u:alex:rwX /srv/shared
   ```
   > Adds `user:alex:rwx` on directories and `user:alex:rw-` on regular files while leaving the folder's owner and group untouched.
3. Verify the new entry and confirm no `#effective:` mask is blocking write access:
   ```bash
   getfacl /srv/shared
   ```
   > Shows `user:alex:rwx` under the active ACL entries.
#### Variations
- Grant read-only access to one user on Linux: `sudo setfacl -R -m u:alex:rX /srv/shared`
- On macOS (which does not use `setfacl`), grant a user read/write access on a folder with `chmod +a`: `chmod +a "alex allow list,search,add_file,add_subdirectory,delete_child,read,write,append" ./shared`
#### Gotchas
- `setfacl -R -m` only applies to *existing* files and folders; if `alex` also needs access to *future* files created inside `/srv/shared`, add a default ACL (`-d`) as well.
- POSIX ACLs require a supporting filesystem (`ext4`, `xfs`, `btrfs`); FAT32 and exFAT do not support `setfacl`.

### Windows PowerShell
#### Steps
1. Grant a specific user Modify (`M` — read, write, create and delete) permission on the folder and its contents using PowerShell's `FileSystemAccessRule`:
   ```powershell
   $acl = Get-Acl .\shared
   $rule = New-Object System.Security.AccessControl.FileSystemAccessRule("alex", "Modify", "ContainerInherit,ObjectInherit", "None", "Allow")
   $acl.AddAccessRule($rule)
   Set-Acl -Path .\shared -AclObject $acl
   ```
   > Adds an inherited `Modify` rule for `alex` without altering the folder owner or removing other users' permissions.
2. Verify `alex` now appears in the folder's access list:
   ```powershell
   (Get-Acl .\shared).Access | Where-Object {$_.IdentityReference -like "*alex*"}
   ```
   > Displays the new `Allow` `Modify` rule for `alex`.
#### Variations
- Shorter equivalent using built-in `icacls` inside PowerShell: `icacls .\shared /grant "alex:(OI)(CI)M"`
#### Gotchas
- Use `Modify` (`M`) rather than `FullControl` (`F`) when you only want the user to read, edit and create files—`FullControl` also allows them to change permissions and take ownership.

### Windows Command Prompt (cmd)
#### Steps
1. Grant `alex` inherited Modify (`M`) access on the folder:
   ```bat
   icacls shared /grant "alex:(OI)(CI)M"
   ```
   > Grants `alex` read/write/create/delete rights on `shared`, its subfolders (`CI`) and its files (`OI`) without changing the owner.
2. Confirm the rule was applied:
   ```bat
   icacls shared
   ```
   > Prints `alex:(OI)(CI)(M)` alongside the existing ACL entries.
#### Gotchas
- Run Command Prompt as administrator if you do not currently own the folder or lack `Change Permissions` rights.

## How it works
Access Control Lists let you attach extra per-user or per-group rules directly to a file or directory without altering its single owner or primary group. On Linux, `setfacl` writes POSIX ACL entries into filesystem extended attributes; on Windows, `Set-Acl` and `icacls` append an Access Control Entry (ACE) to the folder's NTFS discretionary ACL (DACL).

## Common mistakes
- **Linux:** Using lowercase `rwx` instead of uppercase `rwX` with `setfacl -R`, which marks every `.txt` and `.json` file executable; always use `rwX` recursively.
- **Linux:** Granting access to `/srv/shared/sub` while the user lacks execute (`x`) traversal permission on a parent folder like `/srv/shared`; the user needs at least `--x` on every parent directory in the path.

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [I granted a user access to a folder, but newly created files inside don't inherit it—how do I set default ACL inheritance?](/how/how-make-new-files-inherit-acl-rules)
- [How do I revoke a single user's ACL permission or strip all custom ACLs back to normal permissions?](/how/how-remove-acl-entries-from-folder)
- [How do I inspect the exact permissions and access control list (ACL) on a file or folder?](/how/how-check-who-has-access-to-file)
