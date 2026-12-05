---
slug: how-change-file-owner-to-myself
question: Files I created as an administrator belong to root or system—how do I change ownership back to my user?
alsoAsked:
- change file owner back to my user
- take ownership of root owned file linux macos
- chown file to current user and group
- take ownership of file in powershell
- takeown file in command prompt cmd
- fix permission denied on file created with sudo
- reclaim ownership of a file owned by administrator
category: permissions
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [chown]
relatedTasks: [how-change-folder-owner-recursively, how-change-only-group-ownership, how-make-file-writable-again]
status: draft
---

## Short answer
Use an elevated prompt to reassign the file's owner back to your account.
- **Linux and macOS:** `sudo chown "$USER":"$(id -gn)" <file>`
- **PowerShell (Admin):** `takeown /F <file>` (or update via `Set-Acl`)
- **Command Prompt (Admin):** `takeown /F <file>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check who currently owns the file:
   ```bash
   ls -l report.log
   ```
   > Shows the current owner and group in columns 3 and 4 (for example, `root root` on Linux or `root wheel` on macOS).
2. Reassign both owner and primary group to your current user:
   ```bash
   sudo chown "$USER":"$(id -gn)" report.log
   ```
   > Updates the inode's UID and GID to match your logged-in account and prints no output on success.
3. Verify the updated ownership:
   ```bash
   ls -l report.log
   ```
   > Displays your username and primary group next to `report.log`.
#### Variations
- Change only the owner and leave the existing group unchanged: `sudo chown "$USER" report.log`
#### Gotchas
- Non-root users cannot give away or take over files owned by `root`; `sudo` is required.

### Windows PowerShell
#### Steps
1. Check the file's current owner:
   ```powershell
   (Get-Acl .\report.log).Owner
   ```
   > Prints the current owner (for example, `BUILTIN\Administrators` or `NT AUTHORITY\SYSTEM`).
2. Take ownership for your current user in an administrator PowerShell window:
   ```powershell
   $acl = Get-Acl .\report.log
   $acl.SetOwner([System.Security.Principal.NTAccount]"$env:USERDOMAIN\$env:USERNAME")
   Set-Acl -Path .\report.log -AclObject $acl
   ```
   > Updates the NTFS security descriptor owner to your account; if `Get-Acl` itself is blocked by `Access denied`, run `takeown /F .\report.log` as administrator instead.
3. Confirm your user is now the owner:
   ```powershell
   (Get-Acl .\report.log).Owner
   ```
   > Prints your `DOMAIN\Username` or `COMPUTERNAME\Username`.
#### Gotchas
- Taking ownership on Windows does not automatically grant Full Control if an explicit Deny rule or stripped ACL blocks your user; grant yourself access with `icacls .\report.log /grant "$($env:USERNAME):F"` if editing still fails.

### Windows Command Prompt (cmd)
#### Steps
1. Take ownership of the file in an administrator Command Prompt:
   ```bat
   takeown /F report.log
   ```
   > Reassigns ownership to your currently logged-in user and prints `SUCCESS: The file (or folder): "..." now owned by user "..."`.
2. If you still cannot edit the file, grant your user full permissions:
   ```bat
   icacls report.log /grant "%USERNAME%":F
   ```
   > Adds an explicit Full Control (`F`) entry for your username.
#### Gotchas
- `takeown` requires an elevated (Run as administrator) prompt when reclaiming files owned by `SYSTEM` or another user.

## How it works
Filesystems track a single owner identity on every file (numeric UID on Unix inodes, Security Identifier / SID on Windows NTFS). Changing ownership requires administrative privilege so regular users cannot hijack system files or bypass disk quotas.

## Common mistakes
- **Linux and macOS:** Running `sudo chown "$USER" file` without `:"$(id -gn)"`, which leaves the file's group stuck as `root` or `wheel`.
- **Windows:** Taking ownership of core OS files inside `C:\Windows` or `C:\Program Files\WindowsApps`—**warning:** altering ownership on Windows system files can break Windows updates and security isolation. Only reclaim ownership on your own project or data files.

## See also
- [chown](/command/chown)
- [How do I change the owner and group of an entire folder and everything inside it safely?](/how/how-change-folder-owner-recursively)
- [How do I change only the group assigned to a file or folder without changing its owner?](/how/how-change-only-group-ownership)
