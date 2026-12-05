---
slug: how-make-new-files-inherit-acl-rules
question: I granted a user access to a folder, but newly created files inside don't inherit it—how do I set default ACL inheritance?
alsoAsked:
- new files not inheriting setfacl permissions linux
- set default ACL on directory setfacl -d
- make future files inherit folder ACL permissions
- enable ACL inheritance on folder in powershell
- icacls OI CI inheritance flags command prompt cmd
- default ACL vs access ACL linux explained
- inherit permissions for new files and subfolders
category: permissions
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [setfacl, getfacl]
relatedTasks: [how-grant-one-user-folder-access, how-remove-acl-entries-from-folder, how-check-who-has-access-to-file, how-allow-group-collaborate-in-shared-folder]
status: draft
---

## Short answer
Set a **default** ACL rule on the directory on Linux (`setfacl -d`), or include Object Inherit (`OI`) and Container Inherit (`CI`) flags on Windows so newly created files and subfolders automatically receive the rule.
- **Linux:** `sudo setfacl -R -m u:<user>:rwX -m d:u:<user>:rwX <folder>`
- **PowerShell:** `icacls <folder> /grant "<user>:(OI)(CI)M"`
- **Command Prompt:** `icacls <folder> /grant "<user>:(OI)(CI)M"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Apply both the active access ACL (for existing items) and the default ACL (`d:`, for future files and subfolders) on Linux:
   ```bash
   sudo setfacl -R -m u:alex:rwX -m d:u:alex:rwX /srv/shared
   ```
   > Updates existing entries and attaches `default:user:alex:rwx` to `/srv/shared` and every subdirectory inside it.
2. Verify that `default:` lines appear in `getfacl`:
   ```bash
   getfacl /srv/shared
   ```
   > Shows both `user:alex:rwx` and `default:user:alex:rwx` (along with `default:mask::rwx`).
3. Create a brand-new test file and confirm it inherits `alex`'s access automatically:
   ```bash
   touch /srv/shared/test-inherit.txt && getfacl /srv/shared/test-inherit.txt && rm /srv/shared/test-inherit.txt
   ```
   > Displays `user:alex:rwx #effective:rw-` on the newly created file (regular files omit `x` at creation time, so `rw-` is expected).
#### Variations
- Apply default inheritance to a group instead of a single user on Linux: `sudo setfacl -R -m g:developers:rwX -m d:g:developers:rwX /srv/shared`
- On macOS (which uses `chmod +a` instead of `setfacl`), add `file_inherit,directory_inherit`: `chmod +a "alex allow list,search,add_file,add_subdirectory,delete_child,read,write,append,file_inherit,directory_inherit" ./shared`
#### Gotchas
- On Linux, `setfacl -d` can only be set on *directories* (setting a default ACL directly on a regular file fails).

### Windows PowerShell
#### Steps
1. Re-enable NTFS inheritance on the folder if it was previously disabled, and add an inheriting rule for `alex`:
   ```powershell
   $acl = Get-Acl .\shared
   $acl.SetAccessRuleProtection($false, $true)
   $rule = New-Object System.Security.AccessControl.FileSystemAccessRule("alex", "Modify", "ContainerInherit,ObjectInherit", "None", "Allow")
   $acl.AddAccessRule($rule)
   Set-Acl -Path .\shared -AclObject $acl
   ```
   > Ensures inheritance is active and marks `alex`'s `Modify` rule to propagate to both new subfolders (`ContainerInherit`) and new files (`ObjectInherit`).
2. Confirm `InheritanceFlags` shows `ContainerInherit, ObjectInherit`:
   ```powershell
   (Get-Acl .\shared).Access | Where-Object {$_.IdentityReference -like "*alex*"} | Select-Object IdentityReference, FileSystemRights, InheritanceFlags
   ```
   > Verifies the inheritance flags are attached to `alex`'s rule.
#### Gotchas
- Moving a file *into* a folder on the *same* NTFS volume keeps the file's original ACL rather than inheriting the destination folder's ACL; copying (or creating a new file) applies the destination's inherited rules.

### Windows Command Prompt (cmd)
#### Steps
1. Ensure inheritance is enabled on the folder and grant `alex` with `(OI)` (files) and `(CI)` (subfolders):
   ```bat
   icacls shared /inheritance:e && icacls shared /grant "alex:(OI)(CI)M"
   ```
   > Enables inheritance if disabled and attaches an inheriting `Modify` entry for `alex`.
2. Verify the `(OI)(CI)(M)` flags appear in `icacls`:
   ```bat
   icacls shared
   ```
   > Prints `alex:(OI)(CI)(M)`.
#### Gotchas
- Omitting `(OI)(CI)` (`icacls shared /grant "alex:M"`) grants access to *this folder only*, so newly created files inside `shared` will not inherit `alex`'s permission.

## How it works
Access ACLs govern existing objects, whereas inheritance templates (`default:` ACLs on Linux, `file_inherit`/`directory_inherit` on macOS, `(OI)(CI)` on Windows) tell the filesystem what permissions to copy automatically onto every newly created child file and subdirectory.

## Common mistakes
- **Linux:** Running `setfacl -d -m u:alex:rwX /srv/shared` without `-R` when subdirectories already exist; new files in `/srv/shared` inherit the rule, but new files created inside existing subfolders will not unless `-R` applies the default ACL to existing subdirectories too.
- **Linux:** Moving (`mv`) an existing file from `/tmp` into `/srv/shared` and wondering why it did not inherit the default ACL; `mv` preserves the file's original inode and ACL, whereas creating a new file or copying (`cp`) triggers default ACL inheritance.

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [How do I give one specific user read and write access to a folder without changing its owner or group?](/how/how-grant-one-user-folder-access)
- [How do I revoke a single user's ACL permission or strip all custom ACLs back to normal permissions?](/how/how-remove-acl-entries-from-folder)
