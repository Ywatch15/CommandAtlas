---
slug: how-remove-or-resize-swap-file
question: How do I safely disable and remove an existing swap file?
alsoAsked:
  - delete swap file in linux
  - resize swapfile safely
  - turn off swap and remove /swapfile
  - swapoff and rm swapfile
  - remove swap space linux
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ rm, free ]
relatedTasks: [ how-create-swap-file-on-filesystem, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Disable swap with `sudo swapoff /swapfile`, verify with `free -h`, remove the file with `sudo rm /swapfile`, and remove its `/etc/fstab` entry if present.

```bash
sudo swapoff /swapfile && free -h && sudo rm /swapfile
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Disable the swap file so the kernel moves pages back into RAM or other swap areas.

```bash
sudo swapoff /swapfile
```
> Deactivates `/swapfile` as a swap target and exits with status `0` once pages are evacuated.

2. Check memory and swap status to confirm the swap file is disabled.

```bash
free -h
```
> Shows reduced or `0B` swap total/used depending on any remaining swap devices.

3. Remove the swap file from disk (or recreate a differently sized one).

```bash
sudo rm /swapfile
```
> Deletes `/swapfile` and reclaims its disk blocks; to resize, create a new swap file and run `swapon` again.

#### Variations
- Resize an existing swap file by running `sudo swapoff /swapfile`, recreating `/swapfile` at the new size with `fallocate`/`dd` and `mkswap`, and re-enabling with `sudo swapon /swapfile`.
- Check active swap entries first with `swapon --show`.
- Remove any `/swapfile` line from `/etc/fstab` so the boot process does not attempt to enable a deleted file.

## How it works
`swapoff` tells the kernel to stop allocating new swap pages on `/swapfile` and read any swapped-out pages back into physical RAM (or remaining swap space) before detaching the file. Once detached, `/swapfile` is a normal file that can be removed or recreated at a new size.

## Common mistakes
- **Linux and macOS:** **Warning:** Running `sudo swapoff` when free RAM is lower than the currently swapped-out memory can trigger an out-of-memory kill; check `free -h` first and close heavy processes if needed.
- **Linux and macOS:** Deleting `/swapfile` with `rm` while it is still active via `swapon` without running `swapoff` first.
- **Linux and macOS:** Leaving a stale `/swapfile` entry in `/etc/fstab` after deleting the file.

## See also
- [command](/command/swapoff)
- [command](/command/rm)
- [command](/command/free)
- [task](/how/how-create-swap-file-on-filesystem)
