---
slug: how-make-file-writable-again
question: A file says "read-only" or "access denied" when I try to save changes—how do I make it writable again?
alsoAsked:
- remove read-only permission from file
- cannot save file read only fix terminal
- make file writable again chmod u+w
- remove read only flag in powershell
- remove read only attribute in command prompt attrib -r
- file still read only after chmod check chattr immutable
- unlock read-only file on linux macos windows
category: permissions
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [chmod, chattr]
relatedTasks: [how-make-file-read-only, how-fix-operation-not-permitted-even-as-root, how-change-file-owner-to-myself]
status: draft
---

## Short answer
Restore write permission for the owner (or clear the Windows read-only flag), and check for immutable attributes if edits still fail.
- **Linux and macOS:** `chmod u+w <file>`
- **PowerShell:** `Set-ItemProperty -Path <file> -Name IsReadOnly -Value $false`
- **Command Prompt:** `attrib -R <file>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check current permissions and who owns the file:
   ```bash
   ls -l notes.txt
   ```
   > Shows whether `w` is missing or whether the file belongs to another user (such as `root`).
2. Restore owner write permission:
   ```bash
   chmod u+w notes.txt
   ```
   > Adds the `w` bit for the file's owner (changing `-r--r--r--` back to `-rw-r--r--`).
3. If `chmod u+w` fails with `Operation not permitted` even with `sudo`, check for and clear an immutable attribute on Linux:
   ```bash
   lsattr notes.txt && sudo chattr -i notes.txt
   ```
   > Shows an `i` flag if immutable and removes it (on macOS, check `ls -lO notes.txt` for `uchg` and clear it with `chflags nouchg notes.txt`).
#### Variations
- Make a file writable by both owner and group: `chmod ug+w notes.txt`
#### Gotchas
- If the file is owned by `root` or another user, `chmod u+w` as your regular user fails with `Operation not permitted`; reclaim ownership with `sudo chown` first rather than opening permissions to everyone.

### Windows PowerShell
#### Steps
1. Clear the `IsReadOnly` attribute on the file:
   ```powershell
   Set-ItemProperty -Path .\notes.txt -Name IsReadOnly -Value $false
   ```
   > Removes the read-only attribute from `notes.txt`.
2. Verify the attribute is cleared:
   ```powershell
   Get-Item .\notes.txt | Select-Object Name, Mode, IsReadOnly
   ```
   > Prints `IsReadOnly : False`.
#### Gotchas
- If saving still returns `Access is denied`, the block is an NTFS ACL or ownership restriction rather than the `IsReadOnly` flag—inspect permissions with `Get-Acl .\notes.txt | Format-List`.

### Windows Command Prompt (cmd)
#### Steps
1. Remove the read-only attribute (`-R`):
   ```bat
   attrib -R notes.txt
   ```
   > Clears the `R` flag on `notes.txt` and prints no output on success.
2. Confirm `R` is no longer listed:
   ```bat
   attrib notes.txt
   ```
   > Prints the file path without `R` in the attribute column.
#### Gotchas
- If the file is open with an exclusive lock in another program (like Excel or Word) or blocked by NTFS permissions, `attrib -R` alone will not let you save until the other app closes it or you update NTFS permissions with `icacls`.

## How it works
Restoring write access either re-enables the owner's `w` permission bit in the Unix inode (and removes any filesystem immutable flag) or clears the Windows `FILE_ATTRIBUTE_READONLY` bit on the file entry.

## Common mistakes
- **Linux and macOS:** Running `chmod 777 notes.txt` just to make a text file editable; `chmod u+w notes.txt` (or `chmod 644 notes.txt`) is all you need without making the file world-writable or executable.
- **Linux:** Forgetting to check if the entire partition remounted read-only (`findmnt -T notes.txt` showing `ro`) after a filesystem error; `chmod` cannot make files writable on a read-only mount.

## See also
- [chmod](/command/chmod)
- [chattr](/command/chattr)
- [How do I make an important file read-only so I don't accidentally edit or overwrite it?](/how/how-make-file-read-only)
- [I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?](/how/how-fix-operation-not-permitted-even-as-root)
- [Files I created as an administrator belong to root or system—how do I change ownership back to my user?](/how/how-change-file-owner-to-myself)
