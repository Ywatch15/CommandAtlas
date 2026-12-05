---
slug: how-configure-persistent-mount-in-fstab
question: How do I add a persistent mount entry to /etc/fstab by UUID and test it safely without risking a boot hang?
alsoAsked:
  - add uuid mount to /etc/fstab safely
  - test fstab before rebooting linux
  - mount partition permanently by uuid
  - prevent boot hang from bad fstab entry
  - verify fstab with mount -a and findmnt
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ mount, blkid ]
relatedTasks: [ how-create-filesystem-on-partition, how-set-filesystem-label-and-uuid, how-check-and-repair-ext4-filesystem ]
status: draft
---

## Short answer
Get the partition `UUID` from `blkid`, append a `UUID=...` entry to `/etc/fstab` (using `nofail` on non-critical external/secondary drives), and test with `sudo mount -a` and `findmnt --verify`.

```bash
blkid /dev/sdXN && sudo mount -a && findmnt --verify
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Retrieve the exact `UUID` and `TYPE` of the partition to mount.

```bash
blkid /dev/sdXN
```
> Prints `UUID="<uuid>"` and `TYPE="<fstype>"` for `/dev/sdXN`.

2. Back up `/etc/fstab` and add the `UUID` entry pointing to an existing mount directory.

```bash
sudo cp /etc/fstab /etc/fstab.bak && echo 'UUID=REPLACE-WITH-UUID /mnt/data ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
```
> Creates `/etc/fstab.bak` and appends the `UUID`-based mount line for `/mnt/data` (replace `REPLACE-WITH-UUID` and filesystem type as needed).

3. Validate `/etc/fstab` syntax and mount all entries to verify before rebooting.

```bash
sudo findmnt --verify && sudo mount -a && findmnt /mnt/data
```
> Checks `/etc/fstab` for syntax/target issues, mounts configured filesystems, and confirms `/mnt/data` is actively mounted.

#### Variations
- Use `defaults` for essential root/system filesystems, or `defaults,nofail` for removable/secondary drives so a missing drive does not block boot.
- Check already-mounted targets anytime with `findmnt --target /mnt/data`.
- Unmount and re-test `sudo mount -a` to confirm a fresh mount works cleanly from `/etc/fstab`.

## How it works
At boot (and when `mount -a` runs), the system reads `/etc/fstab` and resolves `UUID=...` via `udev` `/dev/disk/by-uuid/` links rather than shifting `/dev/sdX` device names. `findmnt --verify` parses `/etc/fstab` and kernel mount tables to surface configuration errors early.

## Common mistakes
- **Linux and macOS:** **Warning:** A typo or non-existent mount point in `/etc/fstab` without `nofail` can drop the system into emergency/maintenance mode on boot; always back up `/etc/fstab` and run `sudo findmnt --verify` and `sudo mount -a` before rebooting.
- **Linux and macOS:** Hardcoding `/dev/sdb1` instead of `UUID=...`, which can shift across reboots or controller changes.
- **Linux and macOS:** Forgetting to create the target mount directory (`mkdir -p /mnt/data`) before mounting.

## See also
- [command](/command/mount)
- [command](/command/blkid)
- [command](/command/findmnt)
- [task](/how/how-create-filesystem-on-partition)
- [task](/how/how-set-filesystem-label-and-uuid)
