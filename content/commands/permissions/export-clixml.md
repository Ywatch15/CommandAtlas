---
slug: export-clixml
name: Export-Clixml
aliases:
  - export cli xml
category: permissions
tags:
  - powershell
  - windows
  - serialization
  - backup
  - xml
difficulty: intermediate
supportedOS:
  - linux
  - macos
  - windows
supportedShells:
  - powershell
intentPhrases:
  - export powershell object to xml
  - save acl object to xml powershell
  - serialize powershell output clixml
relatedCommands:
  - import-clixml
  - get-acl
  - set-acl
alternatives:
  - icacls
status: draft
---

## What is it?

`Export-Clixml` is a PowerShell cmdlet that serializes `.NET` objects into a structured XML file (`CLIXML`) on disk so their properties and types can be inspected or re-imported later with `Import-Clixml`.

## Why does it exist?

Plain text exports (`Out-File`) flatten objects into console tables, losing property structure, nested collections, and data types. `Export-Clixml` preserves object structure across PowerShell sessions for configuration snapshots, credential/object persistence, and permission audits.

## Syntax

```powershell
Export-Clixml [-Path] <String> -InputObject <PSObject> [-Depth <Int32>] [-Encoding <Encoding>] [-Force]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `-Path` | Destination XML file path. | `Get-Acl .\dir | Export-Clixml .\acl.xml` |
| `-Depth` | Maximum object nesting depth to serialize (default `2`). | `Export-Clixml .\data.xml -Depth 5` |
| `-Encoding` | Character encoding for the output XML file. | `Export-Clixml .\data.xml -Encoding utf8` |
| `-NoClobber` | Prevents overwriting an existing file at `-Path`. | `Export-Clixml .\data.xml -NoClobber` |

## Examples

```powershell
Get-Acl -Path "C:\path\to\dir" | Export-Clixml .\acl-backup.xml
```

> Exports the directory's ACL snapshot to `.\acl-backup.xml` for auditing or backup.

```powershell
Get-Process | Export-Clixml .\processes.xml
```

> Saves full process objects (including nested properties) so they can be queried offline later with `Import-Clixml`.

## Real-World Scenarios

**Saving a Pre-Change Permission Audit Snapshot**

```powershell
Get-ChildItem C:\Shared -Recurse | Get-Acl | Export-Clixml C:\Backups\shared-acls.xml -Depth 4
```

> Captures structured owner and access-rule metadata across a folder tree before performing a migration or cleanup.

## When should it NOT be used?

- **When you need human-friendly or cross-tool data exchange:** **Reason:** CLIXML is verbose PowerShell-specific XML. **Use instead:** `ConvertTo-Json` or `Export-Csv`.
- **As a sole NTFS ACL disaster-recovery backup:** **Reason:** Deserialized objects lose live `.NET` methods. **Use instead:** `icacls <dir> /save <file> /t` for native Windows ACL backup and restore.

## Alternatives

- **`Import-Clixml`:** Reads CLIXML files back into PowerShell objects.
- **`icacls`:** Uses native SDDL `/save` and `/restore` for reliable NTFS ACL tree backups.

## How it works internally

`Export-Clixml` uses PowerShell's `PSSerializer` to walk each input object's public properties up to `-Depth` and emit strongly typed XML elements (`<Obj>`, `<Props>`, `<S>`, `<I32>`).

## Performance Notes

- Large object graphs with high `-Depth` values produce large XML files; keep `-Depth` as small as needed.

## Security Notes

- Exported XML files are unencrypted plain text (except `PSCredential` / `SecureString` objects protected with Windows DPAPI); restrict file permissions on backups containing sensitive metadata.

## Common Mistakes

- **Default `-Depth 2` truncating nested properties:** Increase `-Depth` when serializing deeply nested objects.

## Best Practices

- Pair `Export-Clixml` with `icacls /save` when backing up critical NTFS permissions so you have both readable audit objects and native restore capability.

## Interview Questions

**Q:** What is the difference between `Export-Clixml` and `Export-Csv`?
**A:** `Export-Csv` outputs flat single-level tables, whereas `Export-Clixml` preserves nested object properties and PowerShell type metadata.

## Practice Problems

**Problem:** Export the ACL of `.\logs` to `.\logs-acl.xml` with depth `4`.
**Hint:** Pipe `Get-Acl` into `Export-Clixml`.
**Solution:** `Get-Acl -Path .\logs | Export-Clixml -Path .\logs-acl.xml -Depth 4`

## References

- [Microsoft Learn — Export-Clixml](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-clixml)
