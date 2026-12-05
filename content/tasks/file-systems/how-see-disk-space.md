---
slug: how-see-disk-space
question: "How do I check free disk space in the terminal?"
alsoAsked:
  - "is my storage full on linux"
  - "see disk space left on linux"
  - "check storage usage on server"
  - "is my hard drive full"
  - "show available storage per partition"
  - "how much free space do i have"
  - "folder disk usage summary"
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ df, du, lsblk ]
relatedTasks: [ how-find-large-files ]
status: draft
---

## Short answer
Run `df -h` to inspect free and used space across every mounted filesystem in human-readable units.

```bash
df -h
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Run `df -h` to check percentage used (`Use%`) and available bytes (`Avail`) per mount point (`/` or `/var`).
2. Check inode exhaustion with `df -hi` if disk bytes look free yet writes fail with "No space left on device".
3. Drill into a full mount point with `du -sh /var/* | sort -hr` to locate the heavy directory.

#### Variations
Hide virtual filesystems (`tmpfs`, `devtmpfs`) to show real disks only:

```bash
df -h -x tmpfs -x devtmpfs
```

Inspect block devices and partitions even when unmounted:

```bash
lsblk -f
```

## How it works
`df` queries filesystem metadata directly from mounted superblocks, making it instantaneous regardless of directory count. `du` sums actual block allocations by traversing files inside a target path.

## Common mistakes
- **Linux and macOS:** Looking only at `Use%` and missing 100% inode consumption (`IUse%` via `df -hi`).
- **Linux and macOS:** Running `du -sh /` expecting instant output — `du` walks every directory and takes minutes on large disks.
- **Linux and macOS:** Confusing root's reserved 5% ext4 block margin (`Avail` vs `Size - Used`), which explains why `Use%` hits 100% early for non-root users.

## See also
- Combine `df -h` with `how-find-large-files` to pinpoint individual large files inside a full partition.
