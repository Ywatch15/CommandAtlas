---
slug: how-write-iso-to-usb-safely
question: How do I inspect the exact target device and write a bootable ISO image to a USB stick without wiping my main drive?
alsoAsked:
  - write linux ISO to USB stick with dd safely
  - create bootable USB drive from linux terminal
  - dd command status=progress oflag=sync explained
  - how to check which /dev/sdX is my USB stick with lsblk
  - unmount USB partitions before running dd linux
  - dd write ISO to /dev/sdb vs /dev/sdb1
  - verify ISO checksum before flashing USB drive
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ lsblk, dd, umount, find ]
relatedTasks: [ how-list-disks-and-mount-usb-drive, how-fix-device-is-busy-when-unmounting, how-check-disk-space-left ]
status: draft
---

## Short answer
Identify the exact whole-disk USB device (`TRAN=usb`) by comparing `lsblk` before and after plugging it in, unmount all of its partitions, and write the verified ISO with `sudo dd if=<image.iso> of=/dev/<disk> bs=4M status=progress oflag=sync`.

```bash
sudo dd if=./ubuntu-24.04.iso of=/dev/sdb bs=4M status=progress oflag=sync
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify the downloaded ISO checksum against the publisher's official SHA-256 hash:
   ```bash
   sha256sum ./ubuntu-24.04.iso
   ```
   > Prints the 64-character digest so you confirm the ISO downloaded without corruption before flashing.

2. Plug in your USB stick and identify its exact block device name, size, transport (`usb`), and model:
   ```bash
   lsblk -o NAME,SIZE,TYPE,TRAN,MODEL,MOUNTPOINTS
   ```
   > Confirms which disk is your USB stick (for example, `sdb`, `SIZE 32G`, `TRAN usb`) as distinct from your internal OS drives (`nvme0n1` or `sda`).

3. Unmount every mounted partition on that USB stick (replace `sdb` with your verified device):
   ```bash
   sudo umount /dev/sdb?* 2>/dev/null; lsblk /dev/sdb
   ```
   > Unmounts any auto-mounted partitions like `/dev/sdb1` and confirms the `MOUNTPOINTS` column for `/dev/sdb` is completely blank.

4. Write the ISO directly to the **whole disk device** (`/dev/sdb`, never a partition like `/dev/sdb1`), then flush buffers before unplugging:
   ```bash
   sudo dd if=./ubuntu-24.04.iso of=/dev/sdb bs=4M status=progress oflag=sync && sync
   ```
   > Streams the ISO in 4 MiB blocks directly to `/dev/sdb` with live throughput progress and synchronous writes, exiting only once all data is safely flushed to flash memory.

#### Variations
- Confirm the USB device explicitly via `/dev/disk/by-id/` so a device-letter shift can never target an internal drive: `ls -l /dev/disk/by-id/usb-*` and pass `of=/dev/disk/by-id/usb-...` (the base device without `-part1`).
- Check the written bytes back against the ISO checksum afterward (compare only the exact byte size of the ISO): `sudo head -c "$(stat -c %s ./ubuntu-24.04.iso)" /dev/sdb | sha256sum`
- Write an ISO to USB on macOS (macOS uses `diskutil list`, `diskutil unmountDisk /dev/diskN`, raw device `/dev/rdiskN`, lowercase `bs=4m`, and no `status=progress`/`oflag=sync`): `sudo dd if=./ubuntu-24.04.iso of=/dev/rdisk4 bs=4m && sync` (press `Ctrl+T` for progress).

## How it works
`dd` copies raw bytes block-by-block from input file (`if=`) to output file (`of=`). Modern Linux installation ISOs are hybrid images containing their own partition table and bootloader at sector 0, so writing them raw to the whole block device (`/dev/sdb`) replaces the USB stick's partition table and makes it directly bootable.

## Common mistakes
- **Linux and macOS:** Mixing up `of=/dev/sda` (your main OS drive) and `of=/dev/sdb` (your USB stick)—**warning:** `dd` does not prompt for confirmation and immediately overwrites the partition table and data on whatever `of=` points to! Always compare `lsblk -o NAME,SIZE,TYPE,TRAN,MODEL,MOUNTPOINTS` before and after inserting the USB stick, and double-check `of=` character by character before pressing Enter.
- **Linux and macOS:** Writing to a partition (`of=/dev/sdb1`) instead of the whole disk (`of=/dev/sdb`), which produces an unbootable USB drive; always target the parent disk device (`sdb`), never a numbered partition (`sdb1`).
- **Linux and macOS:** Unplugging the USB stick immediately after `dd` finishes without `oflag=sync` or `sync`—**warning:** without synchronous flushing, gigabytes of data may still sit in Linux's RAM write cache, leaving a half-written, corrupted USB installer. Always include `oflag=sync` and wait for `sync` to return.
- **Linux and macOS:** Trying to flash a standard **Windows** installer ISO with plain `dd`; Windows ISOs are not hybrid raw-bootable images like Linux ISOs and require a dedicated tool such as Ventoy or WoeUSB instead.

## See also
- [lsblk](/command/lsblk)
- [dd](/command/dd)
- [umount](/command/umount)
- [How do I see attached drives and partitions, mount a USB or secondary disk, and unmount it safely?](/how/how-list-disks-and-mount-usb-drive)
- [Linux says "target is busy" when I try to unmount a drive—how do I see what is locking it and unmount safely?](/how/how-fix-device-is-busy-when-unmounting)
