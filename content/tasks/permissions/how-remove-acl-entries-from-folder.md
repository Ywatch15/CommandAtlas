---
slug: how-remove-acl-entries-from-folder
question: How do I revoke a single user's ACL permission or strip all custom ACLs back to normal permissions?
alsoAsked:
- remove ACL permission for one user setfacl -x
- strip all ACL entries from folder setfacl -b
- remove plus sign + from ls -l permissions
- delete default ACL entries setfacl -k
- remove user from folder ACL in powershell
- remove user permissions with icacls /remove in command prompt cmd
- reset folder permissions back to defaults
category: permissions
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [setfacl, getfacl]
relatedTasks: [how-grant-one-user-folder-access, how-make-new-files-inherit-acl-rules, how-check-who-has-access-to-file, how-backup-and-restore-folder-acls]
status: draft
---

## Short answer
Inspect current ACL entries first, then remove either one specific user's entry (`-x` / `/remove`) or strip all custom ACLs cleanly (`-b` / `/reset`).
- **Linux:** `sudo setfacl -R -x u:<user> -x d:u:<user> <folder>` (or `sudo setfacl -R -b <folder>` to remove all ACLs)
- **PowerShell:** `icacls <folder> /remove:g "<user>" /T`
- **Command Prompt:** `icacls <folder> /remove:g "<user>" /T`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect existing ACL rules before removing anything on Linux:
   ```bash
   getfacl /srv/shared
   ```
   > Lists all active and `default:` entries so you verify the exact username or group name to revoke.
2. Revoke both the active and default ACL entries for a single user (`alex`) while leaving all other ACL rules intact:
   ```bash
   sudo setfacl -R -x u:alex -x d:u:alex /srv/shared
   ```
   > Removes `user:alex` and `default:user:alex` across `/srv/shared` without touching other users' rules.
3. Or strip *all* extended and default ACL entries across the folder to return to plain Unix permissions:
   ```bash
   sudo setfacl -R -b /srv/shared
   ```
   > Removes every extended ACL entry; `ls -ld /srv/shared` will no longer show a trailing `+`.
#### Variations
- Remove only *default* inheritance ACLs while keeping active ACLs on Linux: `sudo setfacl -R -k /srv/shared`
- On macOS (which does not use `setfacl`), remove all extended ACL entries on a folder with `chmod -N ./shared` (or remove entry index `0` with `chmod -a# 0 ./shared`).
#### Gotchas
- On Linux, removing a user with `setfacl -x u:alex` does *not* remove their `default:user:alex` entry unless you also pass `-x d:u:alex`.

### Windows PowerShell
#### Steps
1. Check whether the user's permission is explicit or inherited (`IsInherited`):
   ```powershell
   (Get-Acl .\shared).Access | Where-Object {$_.IdentityReference -like "*alex*"} | Format-Table IdentityReference, FileSystemRights, AccessControlType, IsInherited
   ```
   > Shows exact entries for `alex`; inherited rules must be changed on the parent folder (or after breaking inheritance).
2. Remove all explicit ACL entries for `alex` on `.\shared`:
   ```powershell
   $acl = Get-Acl .\shared
   $acl.PurgeAccessRules([System.Security.Principal.NTAccount]"$env:COMPUTERNAME\alex")
   Set-Acl -Path .\shared -AclObject $acl
   ```
   > Removes explicit rules for `alex` on `.\shared` (for domain accounts, replace `$env:COMPUTERNAME` with your domain name; for recursive removal across subfolders, use `icacls .\shared /remove:g "alex" /T`).
#### Variations
- Reset all custom explicit ACLs on `.\shared` back to parent-inherited defaults (verify path first): `icacls .\shared /reset /T`
#### Gotchas
- **Warning:** Running `icacls /reset /T` replaces *all* explicit custom permissions across the entire folder tree with inherited parent rules; back up ACLs first (`icacls .\shared /save acl-backup.txt /T`) if you are unsure what custom rules exist.

### Windows Command Prompt (cmd)
#### Steps
1. Preview current ACL entries on the folder first:
   ```bat
   icacls shared
   ```
   > Shows every explicit and inherited `(I)` entry.
2. Revoke explicit grant entries for a single user across the folder tree:
   ```bat
   icacls shared /remove:g "alex" /T
   ```
   > Removes explicit Allow rules for `alex` on `shared` and its contents (`/remove` without `:g` removes both Allow and Deny rules).
3. Verify `alex` is no longer listed:
   ```bat
   icacls shared
   ```
   > Confirms `alex` has been removed (if `alex` still appears with `(I)`, remove `alex` from the parent folder instead).
#### Gotchas
- **Warning:** Never run `icacls shared /reset /T` without backing up first (`icacls shared /save acl-backup.txt /T`) if custom service accounts depend on explicit rules inside `shared`.

## How it works
Removing a single ACL entry deletes only that principal's rule from the file's extended attributes or NTFS DACL, while stripping/resetting removes all extended rules and reverts the folder to standard Unix mode bits (Linux/macOS) or parent-inherited NTFS defaults (Windows).

## Common mistakes
- **Linux:** Running `setfacl -x u:alex` and forgetting `d:u:alex`, leaving `alex` still receiving access on every newly created file.
- **Windows:** Running `icacls shared /remove "alex"` when `alex`'s entry is marked `(I)` (inherited from a parent folder); `icacls /remove` ignores inherited entries until you remove `alex` at the parent folder or disable inheritance.

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [How do I give one specific user read and write access to a folder without changing its owner or group?](/how/how-grant-one-user-folder-access)
- [Before changing permissions across a large directory, how do I back up all existing ACLs so I can restore them if something breaks?](/how/how-backup-and-restore-folder-acls)
