---
slug: icacls
name: icacls
aliases:
  - integrity control access control list
category: permissions
tags:
  - windows
  - permissions
  - ntfs
  - acl
  - security
difficulty: intermediate
supportedOS:
  - windows
supportedShells:
  - powershell
  - cmd
intentPhrases:
  - fix ssh key permissions windows
  - backup and restore ntfs permissions
  - grant folder access windows command line
  - disable inheritance icacls
relatedCommands:
  - get-acl
  - set-acl
  - takeown
  - chmod
alternatives:
  - get-acl
  - set-acl
status: draft
---

## What is it?

`icacls` is the built-in Windows command-line utility for viewing, modifying, backing up, and restoring NTFS Discretionary Access Control Lists (DACLs) and integrity levels on files and directories.

## Why does it exist?

Windows NTFS permissions support granular per-user and per-group Allow/Deny rules, inheritance flags, and integrity levels that cannot be represented by Unix `rwx` bits. `icacls` provides a fast, scriptable CLI across both Command Prompt and PowerShell for automating ACL repairs, locking down SSH keys, and saving/restoring permission trees.

## Syntax

```bat
icacls <name> [/grant[:r] Sid:perm[...]] [/remove[:g|d] Sid[...]] [/inheritance:e|d|r] [/save <aclfile> [/t]] [/restore <aclfile>]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `/grant:r` | Replaces existing explicit permissions for the specified user/group with new ones. | `icacls key.pem /grant:r "%USERNAME%":(R)` |
| `/inheritance:r` | Disables inheritance and removes all inherited ACEs from the object. | `icacls key.pem /inheritance:r` |
| `/inheritance:d` | Disables inheritance while copying inherited ACEs as explicit entries. | `icacls folder /inheritance:d` |
| `/remove` | Removes all ACEs for the specified user or group. | `icacls folder /remove "BUILTIN\Users"` |
| `/t` | Applies the operation recursively to all matching files and subdirectories. | `icacls C:\data /grant "Alice:(OI)(CI)M" /t` |
| `/save` / `/restore` | Exports ACLs to a file or restores saved ACLs to a target directory. | `icacls C:\data /save acls.txt /t` |

## Examples

```bat
icacls "%USERPROFILE%\.ssh\id_ed25519" /inheritance:r /grant:r "%USERNAME%":(R)
```

> Strips all inherited NTFS permissions from a private SSH key and grants read-only `(R)` access strictly to your user account so OpenSSH accepts the key.

```bat
icacls "C:\Projects\App" /save acl-backup.txt /t
```

> Backs up all NTFS ACLs across `C:\Projects\App` into `acl-backup.txt` before making bulk permission changes.

```bat
icacls "C:\Projects\App" /grant "Developers:(OI)(CI)M" /t
```

> Grants Modify (`M`) permission with Object Inherit (`OI`) and Container Inherit (`CI`) to the `Developers` group recursively.

## Real-World Scenarios

**Fixing "UNPROTECTED PRIVATE KEY FILE" on Windows**

```powershell
icacls "$env:USERPROFILE\.ssh\id_ed25519" /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

> Windows OpenSSH rejects private keys if `BUILTIN\Users` or `Authenticated Users` have inherited read access. Removing inheritance and granting `(R)` only to your account resolves the error immediately.

## When should it NOT be used?

- **On Linux or macOS:** **Reason:** `icacls` is Windows-only and operates on NTFS security descriptors. **Use instead:** `chmod`, `chown`, or `setfacl`.
- **Granting `Everyone:F` to fix permission errors:** **Reason:** Equivalent to `chmod 777` on Unix; exposes files to every local account. **Use instead:** Grant permissions only to the specific user or group required.

## Alternatives

- **`Get-Acl` / `Set-Acl`:** Native PowerShell cmdlets for inspecting and programmatically modifying `.NET` `FileSecurity` objects.
- **`takeown`:** Reclaims NTFS ownership of files or folders when current ACLs block access even to administrators.

## How it works internally

`icacls` calls Windows Win32 Security APIs (`GetNamedSecurityInfo` and `SetNamedSecurityInfo`) to read and write the `DACL` inside each NTFS file's `$SECURITY_DESCRIPTOR` metadata, encoding SIDs and inheritance masks (`OI`, `CI`, `IO`) in SDDL format for `/save` and `/restore`.

## Performance Notes

- Single-file ACL updates complete in milliseconds.
- Recursive `/t` operations on deep directory trees rewrite security descriptors per item; prefer setting inheritable `(OI)(CI)` permissions on the parent folder when possible.

## Security Notes

- Always prefer `/inheritance:r` + `/grant:r` over `/remove` alone when locking down sensitive files so inherited group permissions cannot leak access.
- Never run `icacls /t` on `C:\` or `C:\Windows`; altering system ACLs can break OS services and Windows Update.

## Common Mistakes

- **Omitting `/inheritance:r` when locking down keys:** Running `/grant:r` alone leaves inherited `Users` or `Administrators` entries intact.
- **Wrong target path on `icacls /restore`:** `/restore` expects the *parent* directory of the saved relative paths recorded by `/save`.

## Best Practices

- Back up directory ACLs with `icacls <dir> /save backup.txt /t` before running bulk recursive ACL changes.
- Use `(OI)(CI)` inheritance flags on folders so newly created files and subfolders inherit the intended permissions automatically.

## Interview Questions

**Q:** What do `(OI)` and `(CI)` mean in `icacls` permission strings?
**A:** `(OI)` (Object Inherit) causes files inside the folder to inherit the permission entry, and `(CI)` (Container Inherit) causes subfolders to inherit it.

## Practice Problems

**Problem:** Lock down `C:\keys\deploy.pem` so only the current user has Read `(R)` access and no inherited permissions remain.
**Hint:** Combine `/inheritance:r` and `/grant:r`.
**Solution:** `icacls "C:\keys\deploy.pem" /inheritance:r /grant:r "%USERNAME%":(R)`

## References

- [Microsoft Learn — icacls](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls)
