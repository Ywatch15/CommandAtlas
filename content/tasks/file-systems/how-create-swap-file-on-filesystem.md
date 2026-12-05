---
slug: how-create-swap-file-on-filesystem
question: How do I create and enable a swap file on a Linux filesystem to prevent out-of-memory crashes?
alsoAsked:
  - create swap file in linux
  - add swap space to prevent oom
  - fallocate mkswap swapon tutorial
  - enable swapfile on linux
  - check swap memory with free -h
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ df, free ]
relatedTasks: [ how-remove-or-resize-swap-file, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Allocate a swap file with `fallocate` (or `dd`), set permissions to `600`, format with `mkswap`, enable it with `swapon`, and verify with `free -h`.

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && free -h
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Allocate a 2 GB swap file and restrict its permissions to `root` (`0600`).

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
```
> Creates `/swapfile` of size `2G` and sets permissions to `-rw-------` so unprivileged users cannot read swap contents.

2. Initialize the file as a Linux swap area and activate it.

```bash
sudo mkswap /swapfile && sudo swapon /swapfile
```
> Writes swap header metadata to `/swapfile`, prints the swap UUID, and activates it in the kernel.

3. Confirm the active swap space.

```bash
free -h
```
> Displays human-readable memory and swap usage (`Mem:` and `Swap:`), showing the new `2.0Gi` total swap capacity.

#### Variations
- If your filesystem does not support `fallocate` for swap files (such as certain copy-on-write setups), create a zero-filled file with `dd`: `sudo dd if=/dev/zero of=/swapfile bs=1M count=2048`.
- Check current swap devices and priorities with `swapon --show`.
- Persist across reboots by adding `/swapfile none swap sw 0 0` to `/etc/fstab` after testing with `swapon`.

## How it works
`fallocate` reserves disk blocks for `/swapfile`, `mkswap` writes swap space metadata onto those blocks, and `swapon` registers the file with the Linux virtual memory manager as backing swap space when memory pressure rises.

## Common mistakes
- **Linux and macOS:** **Warning:** Leaving a swap file with world-readable permissions (`0644` or looser) can expose sensitive memory contents to local users; always set `sudo chmod 600 /swapfile` before enabling swap.
- **Linux and macOS:** Using swap as a substitute for sizing RAM properly on latency-sensitive workloads, since disk swap is much slower than physical RAM.
- **Linux and macOS:** Creating a swap file on a filesystem where `fallocate` creates sparse/unsupported extents without checking `swapon` output.

## See also
- [command](/command/fallocate)
- [command](/command/mkswap)
- [command](/command/swapon)
- [command](/command/free)
- [task](/how/how-remove-or-resize-swap-file)
