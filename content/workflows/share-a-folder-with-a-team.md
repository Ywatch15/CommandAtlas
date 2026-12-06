---
slug: share-a-folder-with-a-team
title: Share a Folder With a Team
category: permissions
difficulty: intermediate
tags: [permissions, groups, setgid, acl, collaboration]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: chgrp
    note: Assign the shared directory and its existing files to the team's Linux group.
  - command: chmod
    note: Grant group read, write, and directory traversal permissions while locking out other users.
  - command: setgid
    note: Set the setgid bit on directories so newly created files inherit the team group.
  - command: setfacl
    note: Add a default group ACL so new files remain group-writable regardless of each user's umask.
  - command: ls
    note: Verify the final mode bits, group ownership, and inheritance on a newly created test file.
relatedWorkflows: [lock-down-sensitive-files, grant-limited-admin-access, free-up-disk-space]
status: draft
---

## Overview
When multiple users work in the same directory, files created by one teammate often end up owned by their personal group or read-only to everyone else. This workflow configures group ownership, directory `setgid` inheritance, and default POSIX ACLs so every team member can seamlessly read and edit shared files. Targets Linux shells on ACL-capable filesystems (`ext4`, `xfs`, `btrfs`); requires `sudo`, the `acl` package, and an existing team group (such as `developers`).

## Workflow Execution

### Step 1: Assign the shared team group with `chgrp`
```bash
sudo chgrp -RP developers /srv/project
```
Recursively changes the group ownership of `/srv/project` and all nested files to `developers` without following symbolic links (`-P`) and without altering file owners. Prints no output on success.

Setting group ownership first establishes the shared identity that subsequent permission and inheritance rules apply to. Ensure every teammate has been added to the `developers` group (and logged back in so their session picks up the group).

### Step 2: Grant group read/write permissions with `chmod`
```bash
sudo chmod -R u+rwX,g+rwX,o-rwx /srv/project
```
Gives both the owner and the `developers` group read and write access on files, read/write/traverse (`X`) on directories, and strips all access from other local users (`o-rwx`). Uppercase `X` avoids marking plain text files executable.

Setting base permissions before `setgid` and ACLs ensures existing files are immediately editable by teammates and prevents exposing project data to unrelated accounts on the host.

### Step 3: Enable group inheritance on directories with `setgid`
```bash
sudo find /srv/project -type d -exec chmod g+s {} +
```
Sets the `setgid` bit (`2000` octal) on `/srv/project` and every subdirectory inside it, while leaving regular files untouched. Without `setgid`, any new file a teammate creates on Linux inherits their personal primary group instead of `developers`.

Restricting `chmod g+s` strictly to directories via `find ... -type d` is deliberate: setting `setgid` on regular executables grants elevated group privileges when run, which is not what you want in a shared project folder.

### Step 4: Enforce group write on future files with `setfacl`
```bash
sudo setfacl -R -m g:developers:rwX -m d:g:developers:rwX /srv/project
```
Applies both an active group ACL and a `default:` (`d:`) group ACL across `/srv/project`. Even when a teammate's shell uses the default `umask 022` (which normally strips group write on new files), the default ACL ensures every new file and folder remains group-writable for `developers`.

`setgid` alone only fixes *group ownership* of new files—it does not override a user's `umask`. Adding `setfacl -d` closes that gap so collaboration works without requiring every user to change their personal shell config.

### Step 5: Verify permissions and inheritance with `ls`
```bash
ls -ld /srv/project && touch /srv/project/.perm-test && ls -l /srv/project/.perm-test && rm /srv/project/.perm-test
```
Prints the folder's permissions (confirming `drwxrws---+`, where `s` is `setgid` and `+` indicates active ACLs), creates a temporary file, confirms it belongs to group `developers` with group write enabled, and cleans up the test file.

Testing with a real file immediately catches misconfigured `umask` masks or missing group memberships before the team starts committing work into the folder.

## References
- [chgrp command reference](/command/chgrp)
- [chmod command reference](/command/chmod)
- [setgid command reference](/command/setgid)
- [setfacl command reference](/command/setfacl)
- [ls command reference](/command/ls)
