---
slug: set-acl
name: Set-Acl
aliases:
  - set access control list
category: permissions
tags:
  - powershell
  - windows
  - permissions
  - acl
  - security
difficulty: intermediate
supportedOS:
  - windows
supportedShells:
  - powershell
intentPhrases:
  - change file owner powershell
  - apply ntfs permissions powershell
  - restore acl from object powershell
relatedCommands:
  - get-acl
  - icacls
  - import-clixml
  - takeown
alternatives:
  - icacls
status: draft
---

## What is it?

`Set-Acl` is a PowerShell cmdlet that writes a modified `.NET` security descriptor (`FileSecurity`, `DirectorySecurity`, or `RegistrySecurity`) back to a file, folder, or registry key.

## Why does it exist?

While `icacls` handles common command-line grants, PowerShell automation often constructs or clones `FileSystemAccessRule` objects in memory using `Get-Acl`. `Set-Acl` commits those updated owner and access rule changes atomically to the target filesystem or registry object.

## Syntax

```powershell
Set-Acl [-Path] <String[]> [-AclObject] <Object> [-WhatIf] [-Confirm]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `-Path` | Target file, directory, or registry key path. | `Set-Acl -Path .\report.log -AclObject $acl` |
| `-AclObject` | Security descriptor object (typically obtained from `Get-Acl`). | `Set-Acl -Path .\dir -AclObject $acl` |
| `-LiteralPath` | Exact target path without wildcard expansion. | `Set-Acl -LiteralPath '.\app[1].log' -AclObject $acl` |
| `-WhatIf` | Previews the ACL change without applying it. | `Set-Acl -Path .\dir -AclObject $acl -WhatIf` |

## Examples

```powershell
$acl = Get-Acl .\report.log
$acl.SetOwner([System.Security.Principal.NTAccount]"$env:USERDOMAIN\$env:USERNAME")
Set-Acl -Path .\report.log -AclObject $acl
```

> Updates the NTFS owner of `report.log` to your current user account in an administrator PowerShell session.

```powershell
$acl = Get-Acl .\app-data
$rule = New-Object System.Security.AccessControl.FileSystemAccessRule("BUILTIN\Users", "ReadAndExecute", "ContainerInherit,ObjectInherit", "None", "Allow")
$acl.SetAccessRule($rule)
Set-Acl -Path .\app-data -AclObject $acl
```

> Adds an inherited ReadAndExecute rule for `BUILTIN\Users` to `app-data`.

## Real-World Scenarios

**Cloning Permissions from a Template Folder**

```powershell
$templateAcl = Get-Acl C:\Templates\SecureFolder
Set-Acl -Path C:\Deploy\NewFolder -AclObject $templateAcl
```

> Copies the exact owner and DACL rules from an approved template folder onto a newly provisioned directory.

## When should it NOT be used?

- **When `Get-Acl` fails with Access Denied:** **Reason:** If you lack `READ_CONTROL` or `WRITE_DAC`, `Set-Acl` cannot read or write the descriptor. **Use instead:** Run `takeown /F <path>` as administrator first, then use `icacls` or `Set-Acl`.
- **On Linux or macOS:** **Reason:** `Set-Acl` is specific to Windows security descriptors. **Use instead:** `chmod`, `chown`, or `setfacl`.

## Alternatives

- **`icacls`:** Faster and simpler for quick CLI permission grants, inheritance resets, and `/save` + `/restore` backups.
- **`takeown`:** Dedicated CLI utility for reclaiming ownership of inaccessible files.

## How it works internally

`Set-Acl` invokes the PowerShell provider's `SetSecurityDescriptor` method, calling Win32 `SetNamedSecurityInfo` to persist the modified owner, group, DACL, or SACL to NTFS or the Windows Registry.

## Performance Notes

- Applying an ACL to a single object is fast; use `-WhatIf` before piping collections of files into `Set-Acl`.

## Security Notes

- Changing ownership to another user or modifying protected system objects requires an elevated PowerShell session with `SeRestorePrivilege` / `SeTakeOwnershipPrivilege`.

## Common Mistakes

- **Trying to restore an `Export-Clixml` deserialized object directly:** Deserialized `PSObject` wrappers from `Import-Clixml` can lose `.NET` `FileSecurity` methods; for backup/restore of NTFS trees, prefer `icacls /save` and `icacls /restore` or rehydrate via `SetSecurityDescriptorSddlForm`.
- **Modifying `$acl` without calling `Set-Acl`:** Mutating `$acl` in memory only updates the variable until `Set-Acl` writes it back.

## Best Practices

- Always preview destructive or bulk `Set-Acl` runs with `-WhatIf`.
- Test ACL scripts on a temporary directory before running against production paths.

## Interview Questions

**Q:** Why must you call `Set-Acl` after calling `$acl.SetAccessRule($rule)`?
**A:** `Get-Acl` returns an in-memory copy of the security descriptor; changes made to `$acl` are not written to disk until `Set-Acl` commits them.

## Practice Problems

**Problem:** Grant `NT AUTHORITY\Authenticated Users` ReadAndExecute on `.\public` using `Get-Acl` and `Set-Acl`.
**Hint:** Create a `FileSystemAccessRule` and pass `$acl` to `Set-Acl`.
**Solution:** `$acl = Get-Acl .\public; $acl.SetAccessRule((New-Object System.Security.AccessControl.FileSystemAccessRule("Authenticated Users","ReadAndExecute","Allow"))); Set-Acl .\public $acl`

## References

- [Microsoft Learn — Set-Acl](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/set-acl)
