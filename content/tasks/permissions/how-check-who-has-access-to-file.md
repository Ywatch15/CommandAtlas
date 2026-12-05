---
slug: how-check-who-has-access-to-file
question: How do I inspect the exact permissions and access control list (ACL) on a file or folder?
alsoAsked:
- check who has permission to access a file or folder
- view ACL permissions on directory linux macos
- getfacl command explained with examples
- what does the plus sign + mean in ls -l
- inspect NTFS permissions in powershell Get-Acl
- check folder permissions in command prompt icacls
- see all users and groups with access to a file
category: permissions
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [getfacl]
relatedTasks: [how-grant-one-user-folder-access, how-fix-acl-mask-blocking-effective-permissions, how-backup-and-restore-folder-acls, how-fix-ssh-key-permissions-too-open]
status: draft
---

## Short answer
Inspect standard permissions alongside any extended ACL entries to see every user and group granted access.
- **Linux:** `getfacl <path>` (**macOS:** `ls -lde <path>`)
- **PowerShell:** `(Get-Acl <path>).Access | Format-Table IdentityReference, FileSystemRights, AccessControlType, IsInherited`
- **Command Prompt:** `icacls <path>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check basic permissions and look for a trailing `+` (which indicates extended ACL entries are present):
   ```bash
   ls -ld /srv/shared
   ```
   > Prints permissions such as `drwxrwxr-x+`; the `+` sign warns you that `ls -l` alone does not show all users with access.
2. Print the full POSIX ACL on Linux (owner, group, named users/groups, mask and default inheritance rules):
   ```bash
   getfacl /srv/shared
   ```
   > Displays `# file:`, `# owner:`, `# group:`, standard `user::`/`group::`/`other::` lines, any named `user:<name>:` / `group:<name>:` entries, `mask::`, and `default:` lines.
3. On macOS (which uses NFSv4-style ACLs instead of Linux `getfacl`), list extended ACL entries with `ls -lde`:
   ```bash
   ls -lde ./shared
   ```
   > Prints standard permissions plus numbered `0: user:... allow ...` ACL rules underneath.
#### Variations
- Inspect ACLs recursively across a directory on Linux (omitting comment headers with `-c`): `getfacl -Rc /srv/shared | head -n 40`
#### Gotchas
- `getfacl` is part of the `acl` package on Linux (`apt install acl` or `dnf install acl` if missing) and is not present on macOS.

### Windows PowerShell
#### Steps
1. Print the owner and a readable table of every user/group rule on the file or folder:
   ```powershell
   (Get-Acl .\shared).Owner
   (Get-Acl .\shared).Access | Format-Table IdentityReference, FileSystemRights, AccessControlType, IsInherited -AutoSize
   ```
   > Shows the NTFS owner followed by every Allow/Deny rule, exact rights (`FullControl`, `Modify`, `ReadAndExecute`) and whether each rule is inherited from a parent folder.
2. Inspect propagation and inheritance flags for folder rules:
   ```powershell
   (Get-Acl .\shared).Access | Select-Object IdentityReference, FileSystemRights, InheritanceFlags, PropagationFlags | Format-Table -AutoSize
   ```
   > Reveals whether each rule applies only to the folder or also to subfolders (`ContainerInherit`) and files (`ObjectInherit`).
#### Gotchas
- `Get-Acl` prints SDDL or truncated access strings if piped straight to `Format-Table`; expanding `.Access` gives a much clearer view.

### Windows Command Prompt (cmd)
#### Steps
1. Display all NTFS ACL entries for a file or folder:
   ```bat
   icacls shared
   ```
   > Prints one line per user or group with permission codes such as `(F)` Full Control, `(M)` Modify, `(RX)` Read & Execute, `(I)` Inherited, `(OI)` Object Inherit and `(CI)` Container Inherit.
2. Inspect permissions for everything one level inside a folder:
   ```bat
   icacls shared\*
   ```
   > Lists ACL entries for each child item inside `shared`.
#### Gotchas
- Reading ACLs on restricted system or other-user folders requires running Command Prompt as administrator.

## How it works
Standard `ls -l` only renders the 9 classic Unix mode bits. Extended ACL tools (`getfacl` on Linux, `ls -e` on macOS, `Get-Acl`/`icacls` on Windows) read the full Access Control List stored in filesystem extended attributes or NTFS security descriptors so you see every individual user, group, Deny rule and inheritance flag.

## Common mistakes
- **Linux:** Looking only at `ls -l` when a `+` is present and missing named ACL users or a restrictive `mask::` entry capping effective rights.
- **Windows:** Ignoring `(I)` (Inherited) vs explicit entries in `icacls` when troubleshooting why removing a permission did not take effect.

## See also
- [getfacl](/command/getfacl)
- [How do I give one specific user read and write access to a folder without changing its owner or group?](/how/how-grant-one-user-folder-access)
- [I granted a user write access via ACL, but they still get "Permission denied"—how do I check and fix the ACL effective mask?](/how/how-fix-acl-mask-blocking-effective-permissions)
- [Before changing permissions across a large directory, how do I back up all existing ACLs so I can restore them if something breaks?](/how/how-backup-and-restore-folder-acls)
