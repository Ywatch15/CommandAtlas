---
slug: how-make-file-read-only
question: How do I make an important file read-only so I don't accidentally edit or overwrite it?
alsoAsked:
- make a file read only from terminal
- lock file against accidental edits chmod 444
- prevent overwriting a config file
- set read-only attribute in powershell
- make file read only in command prompt attrib +r
- chmod a-w vs chattr +i difference
- protect file from being modified on linux macos windows
category: permissions
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [chmod, chattr]
relatedTasks: [how-make-file-writable-again, how-protect-file-from-accidental-deletion, how-use-symbolic-vs-numeric-permissions]
status: draft
---

## Short answer
Remove write permissions (or set the read-only flag) so editors and tools refuse to overwrite the file by accident.
- **Linux and macOS:** `chmod a-w <file>`
- **PowerShell:** `Set-ItemProperty -Path <file> -Name IsReadOnly -Value $true`
- **Command Prompt:** `attrib +R <file>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Remove write permission for owner, group and others while keeping read permissions intact:
   ```bash
   chmod a-w notes.txt
   ```
   > Clears all `w` bits (changing `-rw-r--r--` to `-r--r--r--`) and prints no output on success.
2. Verify the file is now read-only:
   ```bash
   ls -l notes.txt
   ```
   > Displays `-r--r--r--` with no `w` in any permission column.
3. For stronger protection on Linux (`ext4`, `xfs`, `btrfs`) so even `root` or `rm` cannot alter or delete the file, set the immutable attribute:
   ```bash
   sudo chattr +i notes.txt
   ```
   > Locks `notes.txt` at the filesystem attribute level; on macOS, use `chflags uchg notes.txt` instead.
#### Variations
- Set read-only strictly for the owner only (`r--------`, mode `400`): `chmod 400 secret.txt`
#### Gotchas
- `chmod a-w` stops accidental edits, but you can still delete the file if you have write permission on its *parent folder*—use `chattr +i` (Linux) or `chflags uchg` (macOS) if you want to block deletion too.

### Windows PowerShell
#### Steps
1. Enable the `IsReadOnly` attribute on the file:
   ```powershell
   Set-ItemProperty -Path .\notes.txt -Name IsReadOnly -Value $true
   ```
   > Sets the Windows read-only attribute on `notes.txt` without changing its NTFS owner or ACLs.
2. Confirm the `R` flag appears in the file's `Mode` column:
   ```powershell
   Get-Item .\notes.txt | Select-Object Name, Mode, IsReadOnly
   ```
   > Prints `IsReadOnly : True` and shows `r` in the `Mode` string (for example, `-ar---`).
#### Gotchas
- The Windows read-only attribute stops casual overwrites in editors and `Set-Content`, but tools passed `-Force` (such as `Remove-Item -Force`) can override it unless NTFS ACLs deny write/delete.

### Windows Command Prompt (cmd)
#### Steps
1. Set the read-only attribute (`+R`) on the file:
   ```bat
   attrib +R notes.txt
   ```
   > Marks `notes.txt` read-only and prints no output on success.
2. Verify the `R` attribute is set:
   ```bat
   attrib notes.txt
   ```
   > Displays `R` to the left of the file path.
#### Gotchas
- `del /F notes.txt` bypasses the `+R` read-only flag; for strict multi-user protection, restrict write access with `icacls` instead.

## How it works
Unix `chmod a-w` clears the write (`w`) mode bits stored in the file's inode so standard `open(..., O_WRONLY)` calls fail with `EACCES`. Windows `IsReadOnly` / `attrib +R` sets the DOS/NTFS read-only file attribute flag, signaling shells and editors not to overwrite or delete the file without an explicit force flag.

## Common mistakes
- **Linux and macOS:** Running `chmod -R a-w folder/` on a whole directory and locking yourself out of creating or renaming files inside it; apply `chmod a-w` to specific files rather than recursively to active folders.
- **Linux and macOS:** Assuming `chmod 444` prevents `rm notes.txt`; `rm` checks write permission on the *containing directory* and only asks for confirmation before deleting a read-only file.

## See also
- [chmod](/command/chmod)
- [chattr](/command/chattr)
- [A file says "read-only" or "access denied" when I try to save changes—how do I make it writable again?](/how/how-make-file-writable-again)
- [How do I lock a critical config file so not even an administrator can accidentally overwrite or delete it?](/how/how-protect-file-from-accidental-deletion)
