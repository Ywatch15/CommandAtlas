---
slug: how-allow-group-collaborate-in-shared-folder
question: Multiple people share a project folder, but new files keep getting created with the wrong group—how do I make new files inherit the folder's group?
alsoAsked:
- make new files inherit parent folder group linux
- setgid bit on directory chmod g+s explained
- shared team directory group permission setup linux
- what does lowercase s in group permissions drwxrwsr-x mean
- chmod 2775 shared folder explained
- teammates cannot edit files I created in shared directory
- setgid on existing subfolders recursively
category: permissions
difficulty: intermediate
platforms: [unix]
commands: [setgid, chgrp, chmod]
relatedTasks: [how-change-only-group-ownership, how-prevent-users-deleting-others-files-in-shared-dir, how-set-default-permissions-for-new-files, how-make-new-files-inherit-acl-rules]
status: draft
---

## Short answer
Assign the shared group with `chgrp`, grant group write access, and set the `setgid` bit (`chmod g+s` / `2775`) on the directory so every new file and subfolder automatically inherits the folder's group.
- **Linux and macOS:** `sudo chgrp -R developers /srv/project && sudo chmod g+rwxs /srv/project`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Assign the shared team group (`developers`) to the folder and its existing contents:
   ```bash
   sudo chgrp -RP developers /srv/project
   ```
   > Sets group ownership to `developers` without changing file owners.
2. Enable group write access and set the `setgid` bit (`g+s`) on the folder and every existing subdirectory inside it:
   ```bash
   sudo chmod -R g+rwX /srv/project && sudo find /srv/project -type d -exec chmod g+s {} +
   ```
   > Grants group read/write across files and directories and marks every directory with `setgid` (`drwxrwsr-x` or `2775`).
3. Verify the `s` flag appears in the group-execute position and test creating a new file:
   ```bash
   ls -ld /srv/project && touch /srv/project/test-group && ls -l /srv/project/test-group && rm /srv/project/test-group
   ```
   > Shows `drwxrws...` on `/srv/project` and confirms `test-group` is created with group `developers` even if your primary group is your personal username.
#### Variations
- Set `2770` (`drwxrws---`) on a private team directory so non-members cannot read anything inside: `sudo chmod 2770 /srv/project`
- Ensure teammates' newly created files are also group-writable automatically (even if their default `umask` is `022`) by pairing `setgid` with a default group ACL on Linux: `sudo setfacl -R -d -m g:developers:rwX /srv/project`
#### Gotchas
- On macOS (BSD semantics), newly created files already inherit the parent directory's group by default even without `g+s`, whereas on Linux `setgid` (`g+s`) is required to override the creator's primary group.
- Windows has no `setgid` bit; on Windows NTFS, simply grant the shared Windows group inherited Modify permissions on the folder (`icacls <folder> /grant "Developers:(OI)(CI)M"`).

## How it works
When the `setgid` bit (`2000` octal, shown as `s` in the group-execute slot) is set on a directory, the Linux kernel assigns the directory's GID—instead of the creating user's primary GID—to every newly created file and subdirectory inside it, and automatically copies the `setgid` bit onto new subdirectories.

## Common mistakes
- **Linux:** Setting `chmod g+s` on the folder without setting `umask 002` or a default group ACL (`setfacl -d -m g:developers:rwX`); new files inherit the `developers` group, but with default `umask 022` they are created `rw-r--r--` (read-only to teammates) until group write is also inherited.
- **Linux:** Running `chmod -R g+s /srv/project` instead of restricting `g+s` to directories (`find ... -type d`); applying `setgid` to regular *executables* has a completely different security effect (running binaries with group privileges). Always apply `g+s` only to directories.

## See also
- [setgid](/command/setgid)
- [chgrp](/command/chgrp)
- [chmod](/command/chmod)
- [How do I change only the group assigned to a file or folder without changing its owner?](/how/how-change-only-group-ownership)
- [In a shared folder where everyone can create files, how do I stop users from deleting or renaming each other's files?](/how/how-prevent-users-deleting-others-files-in-shared-dir)
- [I granted a user access to a folder, but newly created files inside don't inherit it—how do I set default ACL inheritance?](/how/how-make-new-files-inherit-acl-rules)
