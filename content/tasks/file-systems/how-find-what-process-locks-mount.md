---
slug: how-find-what-process-locks-mount
question: Linux says "target is busy" when unmounting—how do I find what process is using the mount and release it?
alsoAsked:
  - umount target is busy find locking process
  - lsof +f and fuser -vm check busy mount point
  - why won't linux let me unmount drive after closing files
  - find shell cwd or background daemon keeping partition busy
  - check nested submounts keeping mount point busy mount
  - release busy drive safely before umount
  - fuser -km danger warning vs graceful kill
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ lsof, fuser, umount ]
relatedTasks: [ how-unmount-drive-safely, how-reclaim-space-from-deleted-open-files, how-mount-partition-or-usb-drive ]
status: draft
---

## Short answer
Move your own shell out of the mount (`cd ~`), then run `sudo lsof +f -- /mnt/usb` or `sudo fuser -vm /mnt/usb` to list every process holding a file, executable, or working directory on that mount before closing them and running `sudo umount`.

```bash
cd ~ && sudo lsof +f -- /mnt/usb
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Move your current shell out of the mounted folder first:
   ```bash
   cd ~
   ```
   > Ensures your own terminal is not holding `cwd` inside `/mnt/usb`.

2. List every process holding an open file descriptor, binary, or working directory on that filesystem:
   ```bash
   sudo lsof +f -- /mnt/usb
   ```
   > Prints each blocking `COMMAND`, `PID`, `USER`, `FD` (`cwd`, `4w`, `3r`, `mem`), and path on `/mnt/usb`.

3. Cross-check with `fuser` for a compact per-PID summary of access types:
   ```bash
   sudo fuser -vm /mnt/usb
   ```
   > Shows `USER`, `PID`, `ACCESS` (`c` current directory, `f` open file, `e` running executable, `m` mmap'd file), and command name.

4. Close those programs gracefully (or send `sudo kill <PID>` after verifying what each PID is doing), then unmount cleanly:
   ```bash
   sudo umount /mnt/usb
   ```
   > Detaches `/mnt/usb` cleanly once all references are closed.

#### Variations
- Check whether a nested submount or active swap file is keeping the mount busy when `lsof` and `fuser` return empty: `mount -R /mnt/usb && swapon --show`
- Prompt interactively before sending `SIGTERM` to locking processes with `fuser`: `sudo fuser -kim -TERM /mnt/usb`
- Force-unmount an unreachable stale **NFS** network mount only (does not unmount busy local USB drives): `sudo umount -f /mnt/nfs`

## How it works
The Linux kernel tracks a reference count on every active mount (`vfsmount`). Any process with an open file descriptor, memory-mapped file, or current working directory (`cwd`) on that filesystem—as well as any nested child mount or active swap file—keeps that reference count above zero so `umount` fails safely with `EBUSY` (`target is busy`).

## Common mistakes
- **Linux and macOS:** Running `sudo fuser -km /mnt/usb` without `-i` or checking `fuser -vm` first—**warning:** `fuser -km` immediately sends uncatchable `SIGKILL` (`-9`) to every process using the mount (including databases, file copies, or editors), risking data loss. Always inspect with `sudo fuser -vm` or `sudo lsof +f --` first.
- **Linux and macOS:** Using `sudo umount -l /mnt/usb` (lazy unmount) and immediately unplugging a USB drive—**warning:** lazy unmount only hides the mount path while processes keep writing to the device; pulling the drive can corrupt files.
- **Linux and macOS:** Running `lsof /mnt/usb` without `sudo`, which hides processes owned by `root` or service users (such as file indexers, Samba/NFS servers, or Docker containers).

## See also
- [lsof](/command/lsof)
- [fuser](/command/fuser)
- [umount](/command/umount)
- [How do I safely flush writes and unmount a drive or mount point?](/how/how-unmount-drive-safely)
- [df shows full disk space even after deleting big files—how do I find open unlinked files and free the space?](/how/how-reclaim-space-from-deleted-open-files)
