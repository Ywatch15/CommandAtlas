---
slug: how-mount-iso-or-img-loop-device
question: How do I mount an .iso or raw disk image file to browse its contents without burning or flashing it?
alsoAsked:
  - mount iso file in linux terminal
  - mount raw img file with loop option
  - browse contents of iso image without burning
  - unmount loop iso image safely
  - mount -o loop image.iso
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ mount, mkdir, umount ]
relatedTasks: [ how-create-hard-link-vs-symlink, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Create a mount directory with `mkdir -p`, mount the image with `sudo mount -o loop,ro image.iso /mnt/iso`, browse it, and unmount with `sudo umount /mnt/iso` when finished.

```bash
mkdir -p /mnt/iso && sudo mount -o loop,ro image.iso /mnt/iso
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Create a directory to serve as the mount point.

```bash
mkdir -p /mnt/iso
```
> Creates `/mnt/iso` (or does nothing if it already exists) and exits with status `0`.

2. Mount the `.iso` or raw image file via a loop device.

```bash
sudo mount -o loop,ro image.iso /mnt/iso
```
> Attaches `image.iso` to a loop device and mounts it read-only (`ro`) at `/mnt/iso` so you can list and inspect files without modifying the image.

3. Unmount the image once you finish browsing.

```bash
sudo umount /mnt/iso
```
> Unmounts `/mnt/iso` and releases the underlying loop device.

#### Variations
- Mount a writable raw filesystem image when edits are intended: `sudo mount -o loop disk.img /mnt/img`.
- Inspect active loop mounts with `findmnt /mnt/iso` or `losetup -a`.
- Unmount by image file path as well as mount directory: `sudo umount /mnt/iso`.

## How it works
A loop device lets the Linux kernel treat a regular file (such as an `.iso` or `.img` file) as a block device. `mount -o loop` allocates a free loop device and mounts the filesystem inside the image onto your target directory.

## Common mistakes
- **Linux and macOS:** **Warning:** Do not unmount while your current shell working directory is inside `/mnt/iso`—`cd` out first so `umount` does not fail with `target is busy`.
- **Linux and macOS:** Mounting a partitioned disk image (such as a full SD card `.img` with a partition table) directly via `mount -o loop` without a partition offset can fail with `wrong fs type` or `bad superblock`.
- **Linux and macOS:** Forgetting `ro` on read-only media like `.iso` files, which are immutable ISO 9660 / UDF filesystems.

## See also
- [command](/command/mount)
- [command](/command/mkdir)
- [command](/command/umount)
- [task](/how/how-configure-persistent-mount-in-fstab)
