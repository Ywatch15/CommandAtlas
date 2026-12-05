---
slug: how-manage-fine-grained-acl-permissions
question: How do I grant one specific user read/write access to a folder without changing its owner or group?
alsoAsked:
  - give one user write access to directory without changing owner linux
  - setfacl and getfacl examples linux
  - grant www-data or deploy user permission with ACL
  - set default ACL so new files inherit permissions linux
  - remove ACL permissions from folder setfacl -x -b
  - what does the plus sign mean in ls -l permissions
  - why does chmod break setfacl effective permissions
category: permissions
difficulty: advanced
platforms: [ unix ]
commands: [ setfacl, getfacl, ls ]
relatedTasks: [ how-change-file-owner-and-group, how-set-permissions-files-vs-folders, how-add-user-to-sudo-or-docker-group, how-check-who-am-i-and-groups ]
status: draft
---

## Short answer
Inspect current ACLs with `getfacl <path>`, grant a specific user access with `sudo setfacl -R -m u:<user>:rwX <folder>`, and add a default ACL (`-d`) so future files created inside that folder inherit the same rule.

```bash
sudo setfacl -R -m u:deploy:rwX -m d:u:deploy:rwX /srv/shared
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect existing standard permissions and any ACL entries already present on the directory:
   ```bash
   getfacl /srv/shared
   ```
   > Displays the owner, group, standard `user::`/`group::`/`other::` entries, and any extended user or default ACL rules.

2. Grant user `deploy` read/write access recursively on existing files and execute/traverse access on directories (using uppercase `X` so plain files do not become executable):
   ```bash
   sudo setfacl -R -m u:deploy:rwX /srv/shared
   ```
   > Adds `user:deploy:rwx` on directories and `user:deploy:rw-` on non-executable files while leaving the folder's original owner and group untouched.

3. Set a *default* ACL on the directory (and existing subdirectories) so every newly created file or folder automatically inherits `deploy`'s access:
   ```bash
   sudo setfacl -R -d -m u:deploy:rwX /srv/shared
   ```
   > Attaches `default:user:deploy:rwx` inheritance rules to directories under `/srv/shared`.

4. Verify the applied rules and notice the `+` indicator in `ls -ld`:
   ```bash
   ls -ld /srv/shared && getfacl /srv/shared
   ```
   > Shows a trailing `+` on permissions (for example, `drwxrwxr-x+`) and lists both active and `default:` ACL entries with no `#effective:` restrictions.

#### Variations
- Grant read-only access to a specific group without changing the folder's primary group: `sudo setfacl -R -m g:auditors:rX -m d:g:auditors:rX /var/log/myapp`
- Remove ACL permissions for one specific user only (both active and default): `sudo setfacl -R -x u:deploy -x d:u:deploy /srv/shared`
- Strip all extended ACL entries completely and return to plain Unix permissions: `sudo setfacl -R -b /srv/shared`
- Save and restore ACLs cleanly across a directory tree as a backup: `getfacl -R /srv/shared > shared.acl` (restore with `sudo setfacl --restore=shared.acl`)

## How it works
Standard Unix permissions only model three buckets: one owner, one group, and everyone else. POSIX Access Control Lists (`setfacl`/`getfacl`) store additional per-user (`u:<name>`) and per-group (`g:<name>`) entries in filesystem extended attributes (`xattr`). Active ACLs govern existing files, while default ACLs (`d:`) serve as templates inherited by newly created files and subdirectories.

## Common mistakes
- **Linux and macOS:** Setting only `-m u:deploy:rwX` without `-d -m u:deploy:rwX`; existing files become writable by `deploy`, but the very next file created in `/srv/shared` loses `deploy`'s ACL access unless a default ACL (`d:`) is also set.
- **Linux and macOS:** Using lowercase `rwx` instead of uppercase `rwX` with `setfacl -R`, which unnecessarily marks every `.txt`, `.json`, and `.html` file executable; always use `rwX` recursively.
- **Linux and macOS:** Running `chmod g-w /srv/shared` after configuring ACLs; on files with ACLs, `chmod` modifies the ACL **mask** entry rather than the owning group, silently capping all named ACL users' effective permissions (shown as `#effective:r-x` in `getfacl`). Re-run `setfacl -m m::rwx` (or adjust with `setfacl` instead of `chmod`) if the mask gets tightened.
- **Linux and macOS:** Trying to use `setfacl` on macOS or FAT32/exFAT partitions; macOS uses `chmod +a` for ACLs, and FAT/exFAT do not support POSIX ACLs at all (Linux `ext4`, `xfs`, and `btrfs` support them natively).

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [Files created with sudo belong to root—how do I change ownership of a folder back to my user?](/how/how-change-file-owner-and-group)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
