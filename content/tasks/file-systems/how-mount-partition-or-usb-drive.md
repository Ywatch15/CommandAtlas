---
slug: how-mount-partition-or-usb-drive
question: How do I mount a disk partition or USB drive onto a directory safely?
alsoAsked:
  - mount partition or external USB drive in linux
  - sudo mount /dev/sdb1 /mnt/usb explained
  - mount exfat or fat32 USB stick so non-root user can write
  - mount partition read only to inspect safely
  - wrong fs type bad option bad superblock fix
  - mount drive by UUID or LABEL instead of /dev/sdX
  - where should I mount external drives in linux /mnt vs /media
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ mount, mkdir, lsblk ]
relatedTasks: [ how-unmount-drive-safely, how-list-block-devices-and-partitions, how-find-what-process-locks-mount, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Identify the exact partition with `lsblk -f`, create an empty mount-point directory with `sudo mkdir -p /mnt/usb`, and attach the partition with `sudo mount /dev/<partition> /mnt/usb`.

```bash
sudo mkdir -p /mnt/usb && sudo mount /dev/sdb1 /mnt/usb
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Identify the exact unmounted partition and its filesystem type:
   ```bash
   lsblk -f
   ```
   > Displays partitions such as `sdb1` with `FSTYPE` (`ext4`, `vfat`, `exfat`, `ntfs`) and confirms its `MOUNTPOINTS` column is empty.

2. Create a clean empty directory to serve as the mount point:
   ```bash
   sudo mkdir -p /mnt/usb
   ```
   > Creates `/mnt/usb` if it does not exist yet; prints no output on success.

3. Mount the partition onto `/mnt/usb`:
   ```bash
   sudo mount /dev/sdb1 /mnt/usb
   ```
   > Attaches `/dev/sdb1` into the directory tree at `/mnt/usb` and prints no output on success.

4. Verify the mount succeeded and check permissions and free space:
   ```bash
   mount /mnt/usb && ls -la /mnt/usb | head -n 15
   ```
   > Confirms `/dev/sdb1` is active at `/mnt/usb` and lists the top-level files on the drive.

#### Variations
- Mount a FAT32 (`vfat`), `exfat`, or NTFS USB drive owned by your regular user so you can create and edit files without `sudo`: `sudo mount -o uid="$(id -u)",gid="$(id -g)",fmask=0022,dmask=0022 /dev/sdb1 /mnt/usb`
- Mount a drive strictly read-only (`ro`) so nothing can modify data on it: `sudo mount -o ro /dev/sdb1 /mnt/usb`
- Mount by filesystem `UUID` or `LABEL` rather than `/dev/sdb1`: `sudo mount UUID="8a3f-12c9" /mnt/usb` or `sudo mount LABEL="BACKUP" /mnt/usb`

## How it works
`mount` invokes the Linux `mount(2)` system call to attach a block device's filesystem onto an existing directory node (the mount point). While mounted, any existing files inside that mount-point directory are temporarily hidden, and path lookups under `/mnt/usb` are routed directly to the mounted device's filesystem driver.

## Common mistakes
- **Linux and macOS:** Mounting the raw parent disk (`/dev/sdb`) instead of its partition (`/dev/sdb1`), causing `wrong fs type, bad option, bad superblock`; always mount the partition shown in `lsblk -f`.
- **Linux and macOS:** Mounting onto a non-empty folder that already holds files (such as `/var/log` or a populated `/home/user/data` folder), which hides all existing files underneath until unmounted; always mount onto a dedicated empty directory like `/mnt/usb`.
- **Linux and macOS:** Seeing `mount: /mnt/usb: unknown filesystem type 'exfat'` or `'ntfs'` on minimal Linux installs; install `exfatprogs` or `ntfs-3g` via your package manager before mounting.

## See also
- [mount](/command/mount)
- [mkdir](/command/mkdir)
- [lsblk](/command/lsblk)
- [How do I safely flush writes and unmount a drive or mount point?](/how/how-unmount-drive-safely)
- [Linux says "target is busy" when unmounting—how do I find what process is using the mount and release it?](/how/how-find-what-process-locks-mount)
- [How do I add a persistent mount entry to `/etc/fstab` by UUID and test it safely without risking a boot hang?](/how/how-configure-persistent-mount-in-fstab)
