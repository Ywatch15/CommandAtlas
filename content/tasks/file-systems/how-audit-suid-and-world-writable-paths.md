---
slug: how-audit-suid-and-world-writable-paths
question: How do I find SUID/SGID binaries and world-writable files or directories on a filesystem?
alsoAsked:
  - find SUID and SGID files on linux filesystem
  - find world writable files and directories without sticky bit
  - audit filesystem permissions for security risks linux find
  - find world writable files -perm -0002 explained
  - find directories missing sticky bit 1777 linux
  - check SUID binaries on one filesystem -xdev
  - find files with no valid user or group linux
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ find ]
relatedTasks: [ how-recover-locked-directory-permissions, how-find-files-by-size-and-type ]
status: draft
---

## Short answer
Run read-only `find / -xdev` audits to list SUID/SGID executables (`-perm -4000 -o -perm -2000`), world-writable files (`-perm -0002`), and world-writable directories without the sticky bit (`! -perm -1000`).

```bash
sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -ls 2>/dev/null
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all SUID (`4000`) and SGID (`2000`) regular files on the root filesystem without crossing into other mounts (`-xdev`):
   ```bash
   sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -ls 2>/dev/null
   ```
   > Prints every SUID/SGID executable with its mode, owner, group, and path so you can spot unexpected or non-standard binaries.

2. Find any world-writable regular files (`o+w`, mode bit `0002`) on that filesystem:
   ```bash
   sudo find / -xdev -type f -perm -0002 -ls 2>/dev/null
   ```
   > Lists regular files writable by any user (ideally empty on a properly hardened server).

3. Find world-writable directories that lack the sticky bit (`1000`), where any user can rename or delete files they do not own:
   ```bash
   sudo find / -xdev -type d -perm -0002 ! -perm -1000 -ls 2>/dev/null
   ```
   > Skips properly protected sticky shared directories like `/tmp` and `/var/tmp` (`1777`, `drwxrwxrwt`) and surfaces unprotected writable folders.

#### Variations
- Also audit additional mounted partitions (such as `/var` or `/home`): `sudo find / /var /home -xdev -type f -perm -0002 -ls 2>/dev/null`
- Check for files with orphaned UIDs or GIDs not present in `/etc/passwd` or `/etc/group`: `sudo find / -xdev \(-nouser -o -nogroup\) -ls 2>/dev/null`
- Remove world-writable bits from a flagged file after confirming it should not be world-writable: `sudo chmod o-w <path>`

## How it works
`-perm -mode` requires every bit in `mode` to be present on the file's mode bits (`4000` SUID, `2000` SGID, `1000` sticky, `0002` world-writable). Combining `-xdev` keeps the scan on the starting filesystem so `find` does not waste time inside `/proc`, `/sys`, or mounted external drives.

## Common mistakes
- **Linux and macOS:** Stripping SUID bits blindly from every binary listed in Step 1—**warning:** removing SUID from legitimate system binaries such as `/usr/bin/sudo` or `/usr/bin/passwd` breaks essential system functions and can lock you out of `root` access. Always verify package ownership (`dpkg -S <path>` or `rpm -qf <path>`) before altering SUID binaries.
- **Linux and macOS:** Running `find / -perm -0002` without `-xdev` and `-type f`, which includes symbolic links (whose mode always appears as `777` in `ls` even though symlink permissions are not enforced) and `/proc`/`/dev` entries.
- **Linux and macOS:** Setting `chmod 755` on a shared temporary folder that requires world-writable sticky access (`chmod 1777`).

## See also
- [find](/command/find)
- [How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?](/how/)
- [How do I recover when `chmod` removes execute permissions on a folder and locks me out?](/how/how-recover-locked-directory-permissions)
- [How do I find files larger than a specific size (such as `+500M`) on a single filesystem?](/how/how-find-files-by-size-and-type)
