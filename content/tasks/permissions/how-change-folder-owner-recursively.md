---
slug: how-change-folder-owner-recursively
question: How do I change the owner and group of an entire folder and everything inside it safely?
alsoAsked:
- change owner of directory and all subfolders recursively
- chown -R user:group folder safely
- avoid following symlinks when running chown -R
- recursively take ownership of folder in powershell
- takeown /R folder in command prompt cmd
- fix ownership on whole project directory after sudo
- recursive chown warning system folders
category: permissions
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [chown]
relatedTasks: [how-change-file-owner-to-myself, how-change-only-group-ownership, how-change-symlink-ownership-without-changing-target]
status: draft
---

## Short answer
Verify the exact folder path first, then change ownership recursively without following symbolic links.
- **Linux and macOS:** `ls -ld <folder> && sudo chown -RP "$USER":"$(id -gn)" <folder>`
- **PowerShell (Admin):** `Get-Item <folder>` then `takeown /F <folder> /R /D Y`
- **Command Prompt (Admin):** `dir <folder>` then `takeown /F <folder> /R /D Y`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect the target folder and confirm its exact path and current owner before running any recursive command:
   ```bash
   ls -ld ./my-project && ls -la ./my-project | head -n 15
   ```
   > Verifies you are targeting `./my-project` and shows the current owner and group.
2. Recursively change owner and primary group without following symbolic links (`-P`):
   ```bash
   sudo chown -RP "$USER":"$(id -gn)" ./my-project
   ```
   > Reassigns `./my-project` and all nested files and folders to your user and primary group; prints no output on success.
3. Confirm the updated ownership:
   ```bash
   ls -ld ./my-project
   ```
   > Displays your username and group on `./my-project`.
#### Variations
- On GNU/Linux, print only entries whose ownership actually changed: `sudo chown -RPc "$USER":"$(id -gn)" ./my-project`
- Reassign a web folder to a service account: `sudo chown -RP www-data:www-data /var/www/site`
#### Gotchas
- **Warning:** Never run `sudo chown -R` with an unverified or empty variable (`sudo chown -R "$USER" "$TARGET"`), and never target `/`, `/etc` or `/usr`—recursively changing system directory ownership breaks `sudo` and OS services immediately. Always check `ls -ld` first (and add `--preserve-root` on GNU/Linux).

### Windows PowerShell
#### Steps
1. Verify the target folder path and current owner before recursing:
   ```powershell
   Get-Item .\my-project | Select-Object FullName && (Get-Acl .\my-project).Owner
   ```
   > Confirms the exact full path and displays the current NTFS owner.
2. Recursively take ownership of the folder and all subfolders/files in an administrator PowerShell window:
   ```powershell
   takeown /F .\my-project /R /D Y
   ```
   > Walks `.\my-project` recursively (`/R`), answers Yes to directory-read prompts (`/D Y`), and sets your user as owner.
3. Grant your user inherited Full Control across the folder tree if access is still denied:
   ```powershell
   icacls .\my-project /grant "$($env:USERNAME):(OI)(CI)F" /T
   ```
   > Applies Full Control (`F`) with Object Inherit (`OI`) and Container Inherit (`CI`) across all nested items (`/T`).
#### Gotchas
- **Warning:** Verify `Get-Item` first so you never run recursive `takeown` or `icacls /T` on `C:\` or `C:\Windows`.

### Windows Command Prompt (cmd)
#### Steps
1. Confirm the target folder path before making recursive changes:
   ```bat
   dir my-project
   ```
   > Verifies the folder contents so you do not target the wrong path.
2. Recursively take ownership in an administrator Command Prompt:
   ```bat
   takeown /F my-project /R /D Y
   ```
   > Sets your current user account as owner of `my-project` and every file and subfolder inside it.
3. Grant inherited Full Control across the tree if needed:
   ```bat
   icacls my-project /grant "%USERNAME%":(OI)(CI)F /T
   ```
   > Recursively grants your user Full Control over the folder and its contents.
#### Gotchas
- Run Command Prompt as administrator; otherwise `takeown /R` fails with `ERROR: Access is denied.` on folders owned by `SYSTEM` or other users.

## How it works
Recursive ownership tools walk the directory tree and update the owner metadata field on each directory and file entry. On Unix, `-P` (the default with `-R`) prevents `chown` from following symlinks outside the folder tree.

## Common mistakes
- **Linux and macOS:** Passing `-L` (`sudo chown -RL`), which follows symbolic links inside the project and can accidentally re-own system files outside the folder.
- **Windows:** Running `takeown /F my-project /R` without `/D Y`, causing it to pause repeatedly waiting for manual `Y`/`N` prompts on every unreadable subfolder.

## See also
- [chown](/command/chown)
- [Files I created as an administrator belong to root or system—how do I change ownership back to my user?](/how/how-change-file-owner-to-myself)
- [How do I change the ownership of a symbolic link itself without modifying the real file or folder it points to?](/how/how-change-symlink-ownership-without-changing-target)
