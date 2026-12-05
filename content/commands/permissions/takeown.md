---
slug: takeown
name: takeown
aliases:
  - take ownership
category: permissions
tags:
  - windows
  - permissions
  - ownership
  - ntfs
  - security
difficulty: beginner
supportedOS:
  - windows
supportedShells:
  - powershell
  - cmd
intentPhrases:
  - take ownership of file windows
  - reclaim folder owned by system or admin
  - fix access denied takeown /f /r
relatedCommands:
  - icacls
  - get-acl
  - set-acl
  - chown
alternatives:
  - icacls
  - set-acl
status: draft
---

## What is it?

`takeown` is a built-in Windows command-line utility that lets an administrator reclaim NTFS ownership of a file or directory tree when access is blocked by another user or `SYSTEM` ownership.

## Why does it exist?

Even as a Windows Administrator, you cannot modify a file's ACL or read its contents if an explicit Deny or stripped DACL blocks you and `SYSTEM` or a deleted user owns the file. `takeown` exercises the `SeTakeOwnershipPrivilege` to assign ownership to your account (or `BUILTIN\Administrators`) so you can then grant permissions with `icacls`.

## Syntax

```bat
takeown [/S system [/U username [/P [password]]]] /F filename [/A] [/R [/D prompt]]
```

## Flags

| Flag | Description | Example |
| --- | --- | --- |
| `/F <path>` | Specifies the file or directory pattern to take ownership of. | `takeown /F report.log` |
| `/A` | Gives ownership to the `Administrators` group instead of your personal user. | `takeown /F C:\Shared /A /R /D Y` |
| `/R` | Operates recursively on all files and subdirectories under `/F`. | `takeown /F .\project /R /D Y` |
| `/D Y` | Automatically answers Yes (`Y`) to prompts when lacking list access on subfolders. | `takeown /F .\project /R /D Y` |

## Examples

```bat
takeown /F report.log
```

> Reassigns ownership of `report.log` to your currently logged-in user account.

```bat
takeown /F my-project /R /D Y
```

> Recursively takes ownership of `my-project` and every file and subfolder inside it without pausing for interactive prompts.

```bat
takeown /F C:\SharedData /A /R /D Y && icacls C:\SharedData /grant "Administrators:(OI)(CI)F" /t
```

> Assigns ownership to `Administrators` recursively and grants the group inherited Full Control.

## Real-World Scenarios

**Reclaiming a Project Folder Left Behind by Another Account**

```powershell
takeown /F .\old-build /R /D Y
icacls .\old-build /grant "$($env:USERNAME):(OI)(CI)F" /T
```

> After taking ownership of `.\old-build`, running `icacls /grant` ensures your account also has Full Control to edit or delete locked build artifacts.

## When should it NOT be used?

- **On `C:\Windows` or `C:\Program Files\WindowsApps`:** **Reason:** Taking ownership of core Windows OS files breaks system integrity, Windows Update, and store app sandboxing. **Use instead:** Leave OS-owned files untouched and only reclaim your own data or project directories.
- **On Linux or macOS:** **Reason:** `takeown` is Windows-only. **Use instead:** `sudo chown`.

## Alternatives

- **`icacls`:** Used right after `takeown` to grant explicit read/write/full permissions once ownership is reclaimed.
- **`Set-Acl`:** PowerShell cmdlet that can update `.Owner` when you already have `READ_CONTROL` access.

## How it works internally

`takeown` enables `SeTakeOwnershipPrivilege` in the elevated process token and calls Win32 security APIs to write the caller's SID (or `Administrators` SID with `/A`) into the NTFS `$SECURITY_DESCRIPTOR` owner field.

## Performance Notes

- Single-file ownership updates finish immediately; `/R` scales with total item count.

## Security Notes

- Taking ownership alone does not grant read/write access if existing DACL entries still block you; follow `takeown` with `icacls /grant` when needed.

## Common Mistakes

- **Running without administrator rights:** Fails with `ERROR: Access is denied.` on files owned by `SYSTEM` or other accounts.
- **Omitting `/D Y` with `/R`:** Causes `takeown` to hang waiting for `Y`/`N` confirmation on unreadable subdirectories.

## Best Practices

- Always verify the target path with `dir` or `Get-Item` before running `takeown /R /D Y`.
- Pair `takeown` with `icacls /grant` when you need both ownership and explicit Full Control.

## Interview Questions

**Q:** Why might you still get `Access is denied` right after running `takeown /F file.txt`?
**A:** `takeown` only changes the *owner* field; if the file's DACL does not grant your user read/write access, you must also run `icacls file.txt /grant "%USERNAME%":F`.

## Practice Problems

**Problem:** Reclaim ownership of `C:\Temp\orphaned` recursively for your user without interactive prompts.
**Hint:** Use `/F`, `/R`, and `/D Y`.
**Solution:** `takeown /F "C:\Temp\orphaned" /R /D Y`

## References

- [Microsoft Learn — takeown](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/takeown)
