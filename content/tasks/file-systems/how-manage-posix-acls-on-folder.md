---
slug: how-manage-posix-acls-on-folder
question: How do I grant a specific user or group read/write access and default inheritance using POSIX ACLs?
alsoAsked:
  - setfacl and getfacl grant one user access to folder linux
  - give specific user read write permission without changing owner
  - set default ACL so new files inherit permissions linux
  - remove ACL permissions setfacl -x and setfacl -b
  - plus sign + in ls -l permissions meaning linux
  - why does chmod restrict setfacl permissions mask
  - check ACL entries on file or directory getfacl
category: permissions
difficulty: advanced
platforms: [ unix ]
commands: [ setfacl, getfacl ]
relatedTasks: [ how-change-owner-and-group-recursively, how-inspect-inode-and-file-metadata ]
status: draft
---

## Short answer
Inspect existing ACLs with `getfacl <dir>`, grant a user or group access with `sudo setfacl -R -m u:<user>:rwX <dir>`, and add a default ACL (`-d`) so new files inside that directory inherit the rule automatically.

```bash
sudo setfacl -R -m u:deploy:rwX -m d:u:deploy:rwX /srv/shared
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect existing permissions and any ACL rules on the directory:
   ```bash
   getfacl /srv/shared
   ```
   > Prints the owning user, owning group, base permissions, and any named user/group or `default:` ACL entries.

2. Grant user `deploy` read/write access on existing files and read/write/execute on existing directories (uppercase `X` avoids marking plain files executable):
   ```bash
   sudo setfacl -R -m u:deploy:rwX /srv/shared
   ```
   > Adds `user:deploy:rwx` on directories and `user:deploy:rw-` on non-executable files while preserving existing owner and group ownership.

3. Apply a matching default ACL (`-d`) on `/srv/shared` and its subdirectories so newly created files and folders inherit `deploy`'s access:
   ```bash
   sudo setfacl -R -d -m u:deploy:rwX /srv/shared
   ```
   > Sets `default:user:deploy:rwx` inheritance entries on directories.

4. Verify the active and default ACL entries:
   ```bash
   getfacl /srv/shared
   ```
   > Shows the updated `user:deploy:...` and `default:user:deploy:...` entries along with the ACL `mask`.

#### Variations
- Grant a specific group read/write access and default inheritance: `sudo setfacl -R -m g:editors:rwX -m d:g:editors:rwX /srv/content`
- Remove ACL rules for one user only (active and default): `sudo setfacl -R -x u:deploy -x d:u:deploy /srv/shared`
- Remove all extended ACL entries completely and revert to standard Unix permission bits: `sudo setfacl -R -b /srv/shared`

## How it works
POSIX ACLs store extra access entries (`u:<name>:<perms>`, `g:<name>:<perms>`, and `default:...`) in filesystem extended attributes (`xattr`) on supported Linux filesystems such as `ext4`, `xfs`, and `btrfs`. A `mask` entry sets the maximum effective permissions for named users, owning group, and named groups, while `default:` entries on a directory are inherited by newly created children.

## Common mistakes
- **Linux and macOS:** Omitting `-d` when setting ACLs on a shared upload or build folder; existing files become accessible, but new files created afterward will not inherit the ACL rule without a `default:` entry.
- **Linux and macOS:** Running `chmod g-w` on a file or folder that has ACLs; on ACL-enabled files, `chmod` updates the ACL **mask** rather than the owning group, which can lower effective permissions (`#effective:...`) for named ACL users—use `setfacl` to adjust ACL entries or `setfacl -m m::rwx` to restore the mask.
- **Linux and macOS:** Expecting `setfacl` to work on FAT32/exFAT or on macOS (macOS uses `chmod +a` syntax instead).

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [How do I change file and folder ownership (`chown`) safely without following symlinks or touching system paths?](/how/how-change-owner-and-group-recursively)
- [How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?](/how/)
