---
slug: how-check-extended-attributes-and-chattr
question: How do I inspect file attributes and protect critical files from accidental deletion or modification with immutable flags?
alsoAsked:
  - make file immutable in linux with chattr
  - check file attributes with lsattr
  - prevent root or user from deleting file
  - set +i attribute on file
  - remove immutable flag from file
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ ls, chmod ]
relatedTasks: [ how-check-and-change-umask, how-watch-filesystem-events-live ]
status: draft
---

## Short answer
Inspect attributes with `lsattr <file>`, set the immutable flag with `sudo chattr +i <file>` to block edits and deletion, and clear it later with `sudo chattr -i <file>`.

```bash
lsattr config.conf && sudo chattr +i config.conf
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect current filesystem attributes and file metadata.

```bash
lsattr config.conf && stat config.conf
```
> Prints attribute flags (such as `e` for extent format) before the filename and shows standard `stat` metadata.

2. Set the immutable flag (`+i`) on the target file.

```bash
sudo chattr +i config.conf
```
> Marks `config.conf` immutable so it cannot be modified, truncated, renamed, linked, or deleted while the flag is set.

3. Verify the `i` flag is present, and clear it when updates are needed.

```bash
lsattr config.conf && sudo chattr -i config.conf && lsattr config.conf
```
> Shows `----i---------e------- config.conf` after setting `+i`, then removes the `i` flag with `-i` and confirms it is cleared.

#### Variations
- Use `+a` (append-only) instead of `+i` when a log or append file should allow new writes at the end but block overwriting or deletion: `sudo chattr +a app.log`.
- Apply recursively across a directory tree when supported: `sudo chattr -R +i /etc/locked-dir`.
- Check attributes across multiple files with `lsattr -a` to include hidden dot-files.

## How it works
`chattr` modifies filesystem-specific inode flags (such as on `ext2`/`ext3`/`ext4`) via `ioctl`, and `lsattr` reads those flags. When the immutable (`i`) flag is active, the kernel enforces immutability even for `root` until the flag is explicitly removed.

## Common mistakes
- **Linux and macOS:** **Warning:** Setting `+i` on system or config files can cause package managers, updates, or services to fail when they try to overwrite them; remove the `-i` flag before running upgrades or edits.
- **Linux and macOS:** Expecting `chattr` to work on all filesystems—support depends on the underlying filesystem driver (not all pseudo or network filesystems support all flags).
- **Linux and macOS:** Forgetting that `rm -f` also fails on an immutable file until `chattr -i` is run.

## See also
- [command](/command/ls)
- [command](/command/chmod)
- [task](/how/how-check-and-change-umask)
