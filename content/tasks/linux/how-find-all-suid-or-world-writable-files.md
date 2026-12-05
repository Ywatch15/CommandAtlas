---
slug: how-find-all-suid-or-world-writable-files
question: How do I audit a Linux machine for security risks like world-writable files or SUID root binaries?
alsoAsked:
  - find all SUID and SGID binaries on linux
  - audit world writable files and directories without sticky bit
  - linux privilege escalation permission audit find
  - find files owned by no user or deleted user linux
  - find -perm -4000 vs -perm /4000 explained
  - check risky file permissions across filesystem safely
  - security scan for writable directories on linux server
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ find ]
relatedTasks: [ how-set-permissions-files-vs-folders, how-change-file-owner-and-group, how-recover-from-accidental-chmod-on-dir, how-find-files-by-name ]
status: draft
---

## Short answer
Use read-only `find / -xdev` audits to list SUID/SGID executables (`-perm -4000 -o -perm -2000`), world-writable files (`-perm -0002`), and world-writable directories lacking the sticky bit (`! -perm -1000`).

```bash
sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -ls 2>/dev/null
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Audit all SUID (`4000`) and SGID (`2000`) executables on the root filesystem without crossing into virtual or mounted filesystems:
   ```bash
   sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -ls 2>/dev/null
   ```
   > Lists binaries that run with elevated owner/group privileges (such as `/usr/bin/sudo`, `/usr/bin/passwd`, `/usr/bin/su`) so you can spot any unexpected SUID script, editor, or custom binary.

2. Find all world-writable regular files (writable by *any* local user):
   ```bash
   sudo find / -xdev -type f -perm -0002 -ls 2>/dev/null
   ```
   > Prints any regular file with the `o+w` bit set—legitimate Linux servers should normally return zero results here.

3. Find world-writable directories that are missing the sticky bit (`t`), where any user could delete or rename another user's files:
   ```bash
   sudo find / -xdev -type d -perm -0002 ! -perm -1000 -ls 2>/dev/null
   ```
   > Excludes properly configured sticky shared directories like `/tmp` and `/var/tmp` (`drwxrwxrwt`, mode `1777`) and highlights only risky unprotected directories.

4. Audit orphaned files left behind by deleted user or group accounts:
   ```bash
   sudo find / -xdev \( -nouser -o -nogroup \) -ls 2>/dev/null
   ```
   > Lists files whose numeric UID or GID no longer maps to any entry in `/etc/passwd` or `/etc/group`.

#### Variations
- Audit every local physical filesystem (such as separate `/var`, `/home`, or `/opt` partitions) explicitly: `sudo find / /var /home /opt -xdev -type f -perm -0002 -ls 2>/dev/null`
- Use GNU `find` shorthand to match *either* SUID or SGID in one flag (`-perm /6000` is GNU-only; use `-perm -4000 -o -perm -2000` for portability on macOS/BSD): `sudo find / -xdev -type f -perm /6000 -ls 2>/dev/null`
- Also audit Linux file capabilities (modern binaries like `ping` or `node` often grant elevated privileges via capabilities rather than SUID): `sudo getcap -r / 2>/dev/null`
- Save a baseline snapshot of legitimate SUID binaries to diff against later: `sudo find / -xdev -type f -perm -4000 2>/dev/null | sort > suid-baseline.txt`

## How it works
In `find`, `-perm -mode` checks that *all* specified permission bits are set (regardless of other bits), while `-xdev` restricts traversal to the starting mount point so `find` skips pseudo-filesystems (`/proc`, `/sys`, `/dev`) and remote NFS mounts. SUID (`4000`) runs a binary with its file owner's UID (often `root`), while the sticky bit (`1000`) on a world-writable directory restricts file deletion strictly to each file's owner and `root`.

## Common mistakes
- **Linux and macOS:** Stripping SUID bits blindly from every binary returned by Step 1 (`chmod -s`)—**warning:** removing SUID from standard system tools like `/usr/bin/sudo`, `/usr/bin/su`, or `/usr/bin/passwd` immediately breaks privilege elevation and can lock you out of `root` access! Always verify whether a binary belongs to an official system package (`dpkg -S <path>` on Debian/Ubuntu or `rpm -qf <path>` on RHEL/Fedora) before changing anything.
- **Linux and macOS:** Running `find / -perm -0002` without `-xdev` and `-type f`, which floods output with harmless character devices and symlinks inside `/proc` and `/dev` (every symlink reports `777` permissions by design).
- **Linux and macOS:** Fixing a world-writable directory like `/tmp` by running `chmod 755 /tmp` instead of `chmod 1777 /tmp`, which breaks apps that expect `/tmp` to be world-writable with the sticky bit set.

## See also
- [find](/command/find)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
- [I accidentally removed execute permissions on a folder and locked myself out—how do I restore safe permissions?](/how/how-recover-from-accidental-chmod-on-dir)
- [Files created with sudo belong to root—how do I change ownership of a folder back to my user?](/how/how-change-file-owner-and-group)
