---
slug: import-clixml
name: Import-Clixml
aliases:
  - import cli xml
category: permissions
tags:
  - powershell
  - windows
  - serialization
  - restore
  - xml
difficulty: intermediate
supportedOS:
  - linux
  - macos
  - windows
supportedShells:
  - powershell
intentPhrases:
  - import powershell xml object
  - restore clixml file powershell
  - read exported clixml backup
relatedCommands:
  - export-clixml
  - get-acl
  - set-acl
alternatives:
  - icacls
status: draft
---

## What is it?

`Import-Clixml` is a PowerShell cmdlet that reads a `CLIXML` file created by `Export-Clixml` and reconstructs PowerShell objects in memory.

## Why does it exist?

Teams export snapshots of ACLs, system state, or configuration objects with `Export-Clixml` so they can inspect, compare, or re-apply saved properties in a later PowerShell session without re-querying live systems.

## Syntax

```powershell
Import-Clixml [-Path] <String[]> [-IncludeTotalCount]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `-Path` | Path to one or more CLIXML files to import. | `Import-Clixml .\acl-backup.xml` |
| `-LiteralPath` | Exact file path without wildcard interpretation. | `Import-Clixml -LiteralPath '.\acl[1].xml'` |

## Examples

```powershell
$aclBackup = Import-Clixml .\acl-backup.xml
$aclBackup.Owner
```

> Loads a saved ACL snapshot from `.\acl-backup.xml` and inspects the recorded `.Owner` property.

```powershell
$aclBackup.Access | Format-Table IdentityReference, FileSystemRights, AccessControlType -AutoSize
```

> Displays the saved access rules from the XML snapshot without touching live filesystem permissions.

## Real-World Scenarios

**Comparing Saved ACLs Against Current Permissions**

```powershell
$saved = Import-Clixml .\acl-backup.xml
$current = Get-Acl C:\Shared
Compare-Object $saved.Access $current.Access -Property IdentityReference, FileSystemRights
```

> Compares a baseline permission snapshot against live NTFS permissions to detect drift or unauthorized changes.

## When should it NOT be used?

- **Importing untrusted XML files:** **Reason:** Deserializing untrusted CLIXML can reconstruct unexpected object types. **Use instead:** Only import CLIXML files you generated or trust.
- **Direct NTFS tree restoration:** **Reason:** Deserialized objects are property bags without live `.NET` `FileSecurity` methods. **Use instead:** `icacls <dir> /restore <file>`.

## Alternatives

- **`Export-Clixml`:** Creates the CLIXML files read by `Import-Clixml`.
- **`icacls`:** Provides native `/save` and `/restore` for NTFS ACL trees.

## How it works internally

`Import-Clixml` invokes PowerShell's `PSSerializer` deserializer to parse XML elements back into `PSObject` instances (rehydrating primitive types, arrays, and nested properties).

## Performance Notes

- Loading very large CLIXML files loads the entire object array into memory at once.

## Security Notes

- Treat CLIXML files like code inputs: do not run `Import-Clixml` on untrusted files from external sources.

## Common Mistakes

- **Expecting live `.NET` methods on deserialized objects:** Rehydrated objects have `Deserialized.*` type names and expose properties rather than live Win32 methods.

## Best Practices

- Use `Import-Clixml` for offline auditing, diffing, and reading saved metadata; use `icacls /restore` or explicit `Set-Acl` + SDDL strings when restoring NTFS ACLs.

## Interview Questions

**Q:** Why do objects returned by `Import-Clixml` have `Deserialized.` prefixed to their type name?
**A:** `Import-Clixml` reconstructs property snapshots (`PSObject` data) rather than live `.NET` runtime instances with active handles or methods.

## Practice Problems

**Problem:** Load `.\acl-backup.xml` and print its `.Sddl` property.
**Hint:** Assign `Import-Clixml` to a variable and read `.Sddl`.
**Solution:** `(Import-Clixml .\acl-backup.xml).Sddl`

## References

- [Microsoft Learn — Import-Clixml](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-clixml)
