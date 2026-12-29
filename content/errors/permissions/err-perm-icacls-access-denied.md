---
slug: err-perm-icacls-access-denied
title: "<x>: Access is denied."
tool: icacls
category: permissions
platforms: [powershell, cmd]
difficulty: beginner
signatures:
- "<x>: Access is denied."
- "Access is denied."
- "Set-Acl : Attempted to perform an unauthorized operation."
alsoSeenAs:
- windows icacls access is denied
- powershell set-acl unauthorized operation
- cannot change windows folder permissions access denied
- takeown needed before icacls on windows
commands: [icacls, takeown, get-acl, set-acl]
relatedTasks: [how-change-owner-and-group-recursively, how-check-and-change-umask]
relatedErrors: [err-perm-operation-not-permitted, err-permission-denied]
status: draft
---

## What it means
Windows denied your request to view, modify, or replace NTFS permissions on the file or folder because your terminal is not elevated as Administrator, or your account is neither the file's owner nor granted `Full Control` (`F`) / `Change Permissions` (`WDAC`).

## Likely causes
1. You ran `icacls` or `Set-Acl` in a standard (non-elevated) PowerShell or Command Prompt window.
2. The file or folder is owned by `NT SERVICE\TrustedInstaller`, `SYSTEM`, or a deleted/previous Windows user account.
3. Explicit `Deny` ACEs on the file or inherited parent permissions block your account from modifying the ACL.
4. A running process or antivirus lock is actively restricting the file.

## How to fix it

### 1. Open an elevated Administrator terminal and inspect the current ACL
```powershell
icacls "C:\path\to\folder"
```
> Run from PowerShell or `cmd` opened with **Run as administrator**. Prints every principal and permission mask (`(F)`, `(M)`, `(RX)`, or `(DENY)`). You can also inspect ownership with `(Get-Acl "C:\path\to\folder").Owner`.

### 2. Take ownership if the file is orphaned or owned by another user
```powershell
takeown /F "C:\path\to\folder" /A /R /D Y
```
> Assigns ownership to the local `Administrators` group (`/A`) recursively (`/R`, omit `/R /D Y` for a single file). Only run this on user/data folders—avoid taking ownership of `C:\Windows` or `C:\Program Files` system files.

### 3. Grant your user or Administrators explicit permissions
```powershell
icacls "C:\path\to\folder" /grant "$($env:USERNAME):(OI)(CI)F" /T
```
> Grants your account Full Control (`F`) inherited by subfolders (`OI`) and files (`CI`). In `cmd`, replace `$($env:USERNAME)` with `%USERNAME%`.

### 4. Verify the updated ACL
```powershell
Get-Acl "C:\path\to\folder" | Format-List Owner, AccessToString
```
> Confirms ownership and shows your account with `FullControl` in the access list.

## Platform notes
- **PowerShell vs cmd:** Always quote paths containing spaces. In PowerShell, use `icacls.exe` if you need unambiguous parsing of special flags, or use `Get-Acl` / `Set-Acl` for object-based scripting.
- **Safety note:** Never run `takeown` and `icacls /grant` recursively against `C:\Windows`, `C:\Program Files`, or the root of `C:\`—doing so can break Windows security boundaries and updates.

## Prevent it
- Back up existing NTFS permissions before major ACL edits with `icacls "C:\path\to\folder" /save acl-backup.txt /T` so you can restore them if needed (`/restore`).

## See also
- [icacls](/command/icacls)
- [takeown](/command/takeown)
- [get-acl](/command/get-acl)
- [set-acl](/command/set-acl)
