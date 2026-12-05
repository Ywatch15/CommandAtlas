---
slug: how-fix-device-is-busy-when-unmounting
question: Linux says "target is busy" when I try to unmount a drive—how do I see what is locking it and unmount safely?
alsoAsked:
  - umount target is busy fix linux
  - find what process is using mounted usb drive
  - lsof and fuser check mounted filesystem locks
  - why won't linux let me unmount external hard drive
  - umount -l lazy unmount danger explained
  - close open files on mount point before umount
  - device is busy even though I closed everything linux
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ lsof, fuser, umount, ps ]
relatedTasks: [ how-list-disks-and-mount-usb-drive, how-check-which-process-keeps-file-open, how-stop-frozen-or-runaway-process ]
status: draft
---

## Short answer
First make sure your own shell is not inside the mount point (`cd ~`), then run `sudo fuser -vm /mnt/usb` or `sudo lsof +f -- /mnt/usb` to find every process holding files or working directories open there before retrying `sudo umount`.

```bash
cd ~ && sudo lsof +f -- /mnt/usb
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Move your current terminal out of the mount directory (being `cd`'d into `/mnt/usb` is the most common cause of `target is busy`):
   ```bash
   cd ~
   ```
   > Changes your shell's working directory to your home folder so your own terminal stops locking `/mnt/usb`.

2. List every process holding an open file, executable, or current working directory (`cwd`) on that mount point:
   ```bash
   sudo lsof +f -- /mnt/usb
   ```
   > Prints each locking `COMMAND`, `PID`, `USER`, `FD` (`cwd`, `rtd`, `4w`, etc.), and file path on `/mnt/usb`.

3. Cross-check with `fuser` if `lsof` is unavailable or you want a compact per-PID summary:
   ```bash
   sudo fuser -vm /mnt/usb
   ```
   > Shows each locking `USER`, `PID`, `ACCESS` flag (`c` current directory, `f` open file, `e` executable, `m` mapped library), and command name.

4. Close the listed applications cleanly (or send graceful `kill <PID>` after verifying with `ps -fp <PID>`), then unmount normally:
   ```bash
   sudo umount /mnt/usb
   ```
   > Flushes all pending writes to disk and detaches `/mnt/usb` cleanly with no output on success.

#### Variations
- Check whether a *nested submount* or loop device is keeping the mount busy when `lsof` and `fuser` show zero processes: `findmnt -R /mnt/usb`
- Check whether an active swap file lives on that drive: `swapon --show`
- Send a graceful `SIGTERM` interactively to locking processes with `fuser` (prompts before signaling each PID): `sudo fuser -kim -TERM /mnt/usb`
- Force-unmount an unreachable stale **NFS** network mount only (does not apply to local USB drives): `sudo umount -f /mnt/nfs-share`

## How it works
The Linux kernel refuses `umount` while any process holds an active reference to the mounted filesystem—including an open file descriptor, a memory-mapped file, a shell's `cwd`, a nested submount, or an active swap file. `lsof +f -- <mount>` and `fuser -vm <mount>` match every process's open references against that filesystem's device ID without recursively walking every subdirectory on disk.

## Common mistakes
- **Linux and macOS:** Jumping straight to `sudo umount -l /mnt/usb` (lazy unmount) and unplugging the USB stick—**warning:** `-l` immediately hides `/mnt/usb` from the directory tree while processes keep writing to the drive in the background; pulling the USB cable after `umount -l` can corrupt your filesystem! Always identify and stop locking processes first, and use normal `sudo umount`.
- **Linux and macOS:** Running `sudo fuser -km /mnt/usb` without `-i` or checking `fuser -vm` first—**warning:** `fuser -km` sends `SIGKILL` (`-9`) to every locking process immediately (including active databases, rsync jobs, or editors), risking data corruption. Always inspect with `sudo fuser -vm /mnt/usb` first.
- **Linux and macOS:** Running `lsof /mnt/usb` without `sudo`, which misses root-owned daemons, indexers (`tracker`, `updatedb`), or Docker containers holding the mount open.

## See also
- [lsof](/command/lsof)
- [fuser](/command/fuser)
- [umount](/command/umount)
- [How do I see attached drives and partitions, mount a USB or secondary disk, and unmount it safely?](/how/how-list-disks-and-mount-usb-drive)
- [How do I find which running process is holding a specific file or directory open?](/how/how-check-which-process-keeps-file-open)
