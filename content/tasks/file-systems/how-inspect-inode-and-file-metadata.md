---
slug: how-inspect-inode-and-file-metadata
question: How do I inspect a file's inode number, exact byte size, link count, and access/modify/change timestamps?
alsoAsked:
  - check inode number and hard link count of file linux
  - ls command format strings linux vs macos
  - difference between atime mtime ctime and birth time
  - get exact byte size and octal permissions of file ls
  - check which filesystem device ID holds a file
  - ls -c vs ls -f macos illegal option fix
  - inspect inode metadata without changing atime
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ ls ]
relatedTasks: [ how-create-hard-link-vs-symlink, how-check-free-disk-space-and-inodes, how-find-files-by-age-mtime-ctime ]
status: draft
---

## Short answer
Run `ls <path>` on Linux (or `ls -x <path>` on macOS) to inspect a file's inode number, exact byte size, link count, octal permissions, owner/group IDs, and `Access`/`Modify`/`Change`/`Birth` timestamps.

```bash
ls /etc/hosts
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display full inode metadata for a file or directory on Linux:
   ```bash
   ls /etc/hosts
   ```
   > Prints exact size in bytes, allocated 512-byte blocks, IO block size, device ID, `Inode` number, hard `Links` count, octal and symbolic `Access` mode, `Uid`/`Gid`, and `Access` (`atime`), `Modify` (`mtime`), `Change` (`ctime`), and `Birth` (`btime`) timestamps (on macOS/BSD, run `ls -x /etc/hosts`).

2. Extract compact custom fields for scripting on GNU/Linux (`-c`):
   ```bash
   ls -c 'inode=%i links=%h mode=%a size=%s mtime=%y name=%n' /etc/hosts
   ```
   > Prints a single machine-parsable summary line with no multi-line formatting.

3. Run the macOS/BSD equivalent (`-f`) when working on macOS:
   ```bash
   ls -f 'inode=%i links=%l mode=%Lp size=%z mtime=%Sm name=%N' /etc/hosts
   ```
   > Prints the matching metadata fields using BSD `ls` format specifiers.

#### Variations
- Inspect a symbolic link itself rather than following it to its target: `ls /var/www/current` (add `-L` on GNU/Linux or `-L` on macOS only when you *want* to dereference and inspect the target file)
- Check the underlying filesystem properties (total blocks, free blocks, block size, filesystem type) containing a path on GNU/Linux: `ls -f /var/log`

## How it works
`ls` invokes the kernel's `statx(2)` / `ls(2)` system call on the target path and formats the fields stored inside the filesystem's inode structure. Importantly, `ls` inspects metadata *without* opening or reading the file's data blocks, so it never alters the file's `atime` or `mtime`.

## Common mistakes
- **Linux and macOS:** Using GNU `ls -c` flags on macOS (or BSD `ls -f` format strings on Linux); `-f` means *filesystem status* on GNU `ls` and *format string* on BSD/macOS `ls`.
- **Linux and macOS:** Confusing `mtime` (when file *contents* were last written) with `ctime` (when file *metadata*—permissions, owner, hard-link count, or contents—last changed; `ctime` cannot be backdated with `touch`).
- **Linux and macOS:** Running `ls` on a symlink without `-L` and thinking the tiny byte size (the length of the target path string) is the target file's size; pass `ls -L <symlink>` to inspect the target file's real size and inode.

## See also
- [ls](/command/ls)
- [How do I create a hard link or symbolic link and tell when two paths share the same underlying file?](/how/how-create-hard-link-vs-symlink)
- [How do I check available disk blocks and free inodes on every mounted filesystem?](/how/how-check-free-disk-space-and-inodes)
- [How do I find files created, modified, or metadata-changed within the last hour or older than N days?](/how/how-find-files-by-age-mtime-ctime)
