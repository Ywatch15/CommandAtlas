---
slug: how-prevent-users-deleting-others-files-in-shared-dir
question: In a shared folder where everyone can create files, how do I stop users from deleting or renaming each other's files?
alsoAsked:
- prevent users from deleting each other's files in shared folder
- sticky bit on directory chmod +t explained
- what does the t mean in drwxrwxrwt /tmp
- chmod 1777 vs 1770 sticky bit linux macos
- difference between lowercase t and uppercase T in ls -l
- stop teammates renaming files they don't own in shared dir
- remove sticky bit from directory chmod -t
category: permissions
difficulty: intermediate
platforms: [unix]
commands: [sticky-bit, chmod]
relatedTasks: [how-allow-group-collaborate-in-shared-folder, how-use-symbolic-vs-numeric-permissions, how-stop-using-chmod-777-safely]
status: draft
---

## Short answer
Set the sticky bit on the shared directory with `chmod +t <folder>` (octal `1777` for world-writable dropboxes like `/tmp`, or `1770` for group-only shared folders) so users can only delete or rename files they own.
- **Linux and macOS:** `sudo chmod +t /srv/dropbox`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect the shared directory's current permissions:
   ```bash
   ls -ld /srv/dropbox
   ```
   > Shows e.g. `drwxrwxrwx` (or `drwxrwx---`), where any user with write access to the directory could delete or rename any file inside—even files owned by someone else.
2. Enable the sticky bit (`+t`) on the directory:
   ```bash
   sudo chmod +t /srv/dropbox
   ```
   > Sets the restricted deletion flag (`1000` octal) without altering any existing read, write or execute bits.
3. Confirm the trailing `t` appears in `ls -ld`:
   ```bash
   ls -ld /srv/dropbox
   ```
   > Prints `drwxrwxrwt` (or `drwxrwx--T` if others have no execute bit—lowercase `t` means `o+x` is set, uppercase `T` means `o+x` is off).
#### Variations
- Set standard `/tmp`-style world-writable sticky permissions in one step: `sudo chmod 1777 /srv/dropbox`
- Combine sticky bit (`1`) and `setgid` (`2`) on a private group dropbox (`3770`): `sudo chmod 3770 /srv/team-dropbox`
- Remove the sticky bit later if no longer needed: `sudo chmod -t /srv/dropbox`
#### Gotchas
- Windows has no Unix sticky bit; on Windows NTFS, replicate this behavior by granting users `Write` / `Create Files` without `Delete Subfolders and Files` on the parent folder and granting `CREATOR OWNER` `Modify` access via `icacls`.

## How it works
Normally on Unix, deleting or renaming a file depends on write permission to its *parent directory*, not on owning the file itself. Setting the sticky bit (`1000` octal) on a directory instructs the kernel to allow unlinking or renaming an entry only if the caller owns the file, owns the directory, or is `root`.

## Common mistakes
- **Linux and macOS:** Assuming the sticky bit stops another user from *editing* a file inside the folder; the sticky bit only blocks *deleting or renaming* other users' files—to stop edits, ensure the files themselves are not group- or world-writable (`644` or `600`).
- **Linux and macOS:** Fixing a broken `/tmp` folder with `chmod 777 /tmp` instead of `chmod 1777 /tmp`, which leaves `/tmp` without sticky-bit protection.

## See also
- [sticky-bit](/command/sticky-bit)
- [chmod](/command/chmod)
- [Multiple people share a project folder, but new files keep getting created with the wrong group—how do I make new files inherit the folder's group?](/how/how-allow-group-collaborate-in-shared-folder)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
