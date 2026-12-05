---
slug: get-acl
name: Get-Acl
aliases:
  - get access control list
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
  - check file owner powershell
  - inspect folder permissions powershell
  - view ntfs acl powershell
relatedCommands:
  - set-acl
  - icacls
  - export-clixml
  - takeown
alternatives:
  - icacls
status: draft
---

## What is it?

`Get-Acl` is a PowerShell cmdlet that retrieves the security descriptor—including the owner, group, and access control rules—for a file, directory, or registry key.

## Why does it exist?

Inspecting NTFS permissions in PowerShell scripts requires structured objects rather than plain text parsing. `Get-Acl` returns a `.NET` `FileSecurity` or `DirectorySecurity` object whose `.Owner`, `.Access`, and `.Sddl` properties can be filtered, audited, or piped directly into `Set-Acl` or `Export-Clixml`.

## Syntax

```powershell
Get-Acl [[-Path] <String[]>] [-Audit] [-Filter <String>]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `-Path` | Specifies the file, folder, or registry path to inspect (supports wildcards). | `Get-Acl -Path .\config.json` |
| `-LiteralPath` | Specifies an exact path without interpreting wildcard characters (`[`, `]`, `*`). | `Get-Acl -LiteralPath '.\data[1].txt'` |
| `-Audit` | Includes System Access Control List (SACL) audit rules (requires elevation). | `Get-Acl -Path C:\Logs -Audit` |
| `-Filter` | Filters objects using the provider's native filter syntax. | `Get-Acl -Path C:\App\* -Filter *.exe` |

## Examples

```powershell
(Get-Acl .\report.log).Owner
```

> Prints the current NTFS owner (for example, `BUILTIN\Administrators` or `MACHINE\User`) of `report.log`.

```powershell
(Get-Acl .\shared-folder).Access | Format-Table IdentityReference, FileSystemRights, AccessControlType, IsInherited -AutoSize
```

> Formats every access rule on `shared-folder`, showing which accounts have Allow/Deny rights and whether the rule is inherited.

```powershell
Get-Acl -Path "C:\path\to\dir" | Export-Clixml .\acl-backup.xml
```

> Exports the directory's security descriptor to XML so it can be inspected or restored later.

## Real-World Scenarios

**Auditing Who Can Modify a Sensitive Folder**

```powershell
(Get-Acl C:\App\Secrets).Access | Where-Object { $_.FileSystemRights -match 'Write|FullControl|Modify' }
```

> Filters the folder's ACL down to accounts with write-capable permissions so you can spot overly broad access quickly.

## When should it NOT be used?

- **On Linux or macOS:** **Reason:** `Get-Acl` relies on Windows NTFS/Registry security descriptors. **Use instead:** `ls -l` or `getfacl`.
- **When you need fast bulk recursive ACL backup:** **Reason:** `icacls /save /t` is faster and preserves raw SDDL trees cleanly. **Use instead:** `icacls`.

## Alternatives

- **`icacls`:** Built-in Windows CLI tool for viewing, granting, saving, and restoring ACLs across directory trees.
- **`Set-Acl`:** Companion PowerShell cmdlet that applies modified security descriptors back to files or folders.

## How it works internally

`Get-Acl` invokes the PowerShell provider's `GetSecurityDescriptor` interface, wrapping the Win32 `SECURITY_DESCRIPTOR` in a `.NET` `System.Security.AccessControl.ObjectSecurity` instance exposing `.Owner`, `.Access`, and `.GetSecurityDescriptorSddlForm()`.

## Performance Notes

- Reading a single item's ACL is instantaneous, though piping thousands of items recursively with `Get-ChildItem -Recurse | Get-Acl` creates one `.NET` security object per file.

## Security Notes

- Reading DACL entries requires `ReadPermissions` (`READ_CONTROL`) on the target; if ownership and permissions were completely stripped, reclaim ownership with `takeown` as administrator first.

## Common Mistakes

- **Expecting `(Get-Acl)` alone to show all rules clearly:** Default table formatting truncates `.AccessToString`; expand `.Access` or pipe to `Format-List`.
- **Using `-Path` on filenames containing `[` or `]`:** PowerShell treats brackets as wildcards unless you pass `-LiteralPath`.

## Best Practices

- Inspect `(Get-Acl <path>).Access` before modifying ACLs so you know which rules are inherited vs explicit.
- Keep an SDDL string (`(Get-Acl <path>).Sddl`) or `icacls /save` backup before bulk changes.

## Interview Questions

**Q:** How do you inspect only the owner of a file in PowerShell?
**A:** Run `(Get-Acl -Path <file>).Owner`.

## Practice Problems

**Problem:** List every non-inherited access rule on `.\deploy` in a table.
**Hint:** Filter `(Get-Acl .\deploy).Access` where `IsInherited -eq $false`.
**Solution:** `(Get-Acl .\deploy).Access | Where-Object { -not $_.IsInherited } | Format-Table IdentityReference, FileSystemRights, AccessControlType`

## References

- [Microsoft Learn — Get-Acl](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-acl)
