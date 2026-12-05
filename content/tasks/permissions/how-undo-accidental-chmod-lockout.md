---
slug: how-undo-accidental-chmod-lockout
question: I accidentally removed permissions on a folder and locked myself out—how do I restore access safely?
alsoAsked:
- locked myself out of folder with chmod 000 or 644
- restore execute permission on locked directory
- permission denied when trying to open folder I own
- undo bad chmod on directory linux macos
- restore access to locked folder in powershell
- reset folder permissions in command prompt icacls
- accidentally denied myself access to a folder
category: permissions
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [chmod]
relatedTasks: [how-set-permissions-on-files-vs-folders, how-change-folder-owner-recursively, how-stop-using-chmod-777-safely, how-use-symbolic-vs-numeric-permissions]
status: draft
---

## Short answer
Re-grant owner read/write/traverse permissions on the folder (on Windows, reclaim ownership first if needed, then reset or grant your user access).
- **Linux and macOS:** `chmod -R u+rwX <folder>`
- **PowerShell (Admin):** `takeown /F <folder> /R /D Y; icacls <folder> /grant "$($env:USERNAME):(OI)(CI)F" /T`
- **Command Prompt (Admin):** `takeown /F <folder> /R /D Y && icacls <folder> /grant "%USERNAME%":(OI)(CI)F /T`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect the folder's current mode and owner without needing to enter it:
   ```bash
   ls -ld ./locked-dir
   ```
   > Shows permissions such as `d---------` or `drw-r--r--` and confirms you own the folder (if `root` owns it, prefix step 2 with `sudo`).
2. Restore owner read, write and directory-execute permissions recursively without making plain files executable:
   ```bash
   chmod -R u+rwX ./locked-dir
   ```
   > Unlocks `./locked-dir` and any locked subfolders in pre-order before descending into them, while leaving non-executable files non-executable.
3. Verify you can list and enter the folder again:
   ```bash
   ls -ld ./locked-dir && ls -la ./locked-dir | head -n 15
   ```
   > Confirms `drwx...` on `./locked-dir` and lists its contents without `Permission denied`.
#### Variations
- Unlock only the outer folder without recursing into nested items: `chmod u+rwx ./locked-dir`
- After unlocking, normalize permissions cleanly to `755` on folders and `644` on plain files: `find ./locked-dir -type d -exec chmod 755 {} + && find ./locked-dir -type f -exec chmod 644 {} +`
#### Gotchas
- **Warning:** Do not panic and run `chmod -R 777 ./locked-dir`—that makes every file world-writable and executable and breaks strict tools like SSH. Use `u+rwX` (or `700`/`600` for private folders).

### Windows PowerShell
#### Steps
1. Open PowerShell as administrator and reclaim ownership of the locked folder tree:
   ```powershell
   takeown /F .\locked-dir /R /D Y
   ```
   > Sets your current user account as owner of `.\locked-dir` and all subfolders/files so Windows lets you modify its ACL again.
2. Remove any explicit `Deny` rule blocking your user and grant inherited Full Control:
   ```powershell
   icacls .\locked-dir /remove:d "$env:USERNAME" /T
   icacls .\locked-dir /grant "$($env:USERNAME):(OI)(CI)F" /T
   ```
   > Clears accidental Deny entries for your account and restores inherited Full Control (`F`) across the directory tree (`/T`).
3. Confirm you can list the folder contents again:
   ```powershell
   Get-ChildItem .\locked-dir
   ```
   > Displays the files and subfolders inside `.\locked-dir` without `Access to the path is denied`.
#### Variations
- Reset all custom ACLs on the folder back to default inherited permissions from its parent folder: `icacls .\locked-dir /reset /T`
#### Gotchas
- **Warning:** Verify the exact folder path before running `/T` recursive commands; never run `takeown /R` or `icacls /reset /T` on `C:\` or `C:\Windows`.

### Windows Command Prompt (cmd)
#### Steps
1. Open an administrator Command Prompt and take ownership of the locked folder:
   ```bat
   takeown /F locked-dir /R /D Y
   ```
   > Reassigns ownership across `locked-dir` to your account.
2. Clear any explicit Deny entry for your user and grant Full Control:
   ```bat
   icacls locked-dir /remove:d "%USERNAME%" /T && icacls locked-dir /grant "%USERNAME%":(OI)(CI)F /T
   ```
   > Removes accidental Deny rules and grants your user inherited Full Control on `locked-dir` and everything inside it.
3. Verify access is restored:
   ```bat
   dir locked-dir
   ```
   > Lists the folder contents normally.
#### Gotchas
- An explicit Windows `Deny` rule overrides `Allow` rules even after you take ownership, which is why `/remove:d` (or `/reset /T`) is needed if you locked yourself out with a Deny entry.

## How it works
On Unix, `chmod(2)` checks inode ownership rather than access inside the locked folder, so the owner (or `root`) can always restore `u+rwx` on a `000` directory. On Windows, the `SeTakeOwnershipPrivilege` held by administrators lets `takeown` reclaim a locked security descriptor so `icacls` can clear Deny entries and restore access.

## Common mistakes
- **Linux and macOS:** Running `find ./locked-dir -type d -exec chmod 755 {} +` *before* unlocking the outer directory; `find` cannot descend into a directory missing `+x`, so always run `chmod -R u+rwX` first.
- **Windows:** Running `icacls /grant` without removing an accidental `Deny` rule; in NTFS, explicit `Deny` entries take precedence over `Allow` entries.

## See also
- [chmod](/command/chmod)
- [How do I set read/write permissions on files and traversal permissions on folders recursively without breaking folder access?](/how/how-set-permissions-on-files-vs-folders)
- [How do I change the owner and group of an entire folder and everything inside it safely?](/how/how-change-folder-owner-recursively)
- [Someone told me to run chmod 777 to fix a permission error—what safer permissions should I use instead?](/how/how-stop-using-chmod-777-safely)
