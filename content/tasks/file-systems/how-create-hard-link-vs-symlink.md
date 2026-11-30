---
slug: how-create-hard-link-vs-symlink
question: How do I create a hard link or symbolic link and tell when two paths share the same underlying file?
alsoAsked:
- create hard link vs soft link in linux
- how to make a symlink with ln
- check if two files point to the same inode
- symbolic link vs hard link linux
- ln -s vs hard link
category: file-systems
difficulty: beginner
supportedOS: [linux, macos]
commands: [ls]
relatedTasks: [how-find-and-clean-broken-symlinks, how-mount-iso-or-img-loop-device]
status: draft
---

## Short answer
Use `ln target link_name` to create a hard link or `ln -s target link_name` to create a symbolic link, then compare inode numbers with `stat` or `ls -i`.

```bash
ln -s /etc/hosts ./hosts-link
```

## Steps
1. Create a hard link and a symbolic link pointing to an existing regular file.

```bash
ln source.txt hardlink.txt && ln -s source.txt symlink.txt
```
> Creates `hardlink.txt` as a second directory entry for `source.txt` and `symlink.txt` as a symbolic link pointing to `source.txt`, exiting with status `0`.

2. Compare inode numbers and link counts using `ls -li`.

```bash
ls -li source.txt hardlink.txt symlink.txt
```
> Prints leading inode numbers, file types (`-` for regular files, `l` for symlinks), and hard link counts; `source.txt` and `hardlink.txt` share the same inode, while `symlink.txt` has its own inode and `-> source.txt` target.

3. Inspect detailed inode and device ID metadata with `stat`.

```bash
stat -c '%n: inode=%i dev=%d links=%h' source.txt hardlink.txt symlink.txt
```
> On GNU/Linux, prints each filename alongside its inode number, device ID, and hard link count; equal inode and device IDs confirm two paths share the same underlying file.

## How it works
A hard link adds another directory entry pointing directly to the same inode on the same filesystem; the file data remains until the hard link count drops to zero and no process holds it open. A symbolic link is a separate special file containing a text path that the kernel resolves when accessed, so it can cross filesystems or point to directories and non-existent targets.

## Variations
- On macOS/BSD, use `stat -f '%N: inode=%i dev=%d links=%l'` instead of GNU `stat -c`.
- Use `ln -sf new_target existing_symlink` to replace an existing symbolic link cleanly.
- Use `readlink -f symlink.txt` to resolve a symlink chain to its canonical target path.

## Common mistakes
- **Warning:** Deleting the original file or moving a target referenced by a relative symlink can break symbolic links or leave dangling links; verify link dependencies before removing files.
- Attempting to hard-link across different mount points or filesystems fails with `Invalid cross-device link`.
- Creating a hard link to a directory is disallowed on most Linux filesystems to prevent directory cycles.

## See also
- [command](/command/ln)
- [command](/command/ls)
- [command](/command/stat)
- [task](/how/how-find-and-clean-broken-symlinks)
