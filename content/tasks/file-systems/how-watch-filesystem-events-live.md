---
slug: how-watch-filesystem-events-live
question: How do I watch a directory in real time for file creations, edits, or deletions?
alsoAsked:
  - watch directory for file changes in linux
  - monitor folder live for new or deleted files
  - inotifywait watch directory changes
  - real time file change notification linux
  - track file modifications in folder
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ find, ls ]
relatedTasks: [ how-check-extended-attributes-and-chattr, how-sync-directories-with-rsync ]
status: draft
---

## Short answer
Run `inotifywait -m -r -e create,modify,delete /path/to/dir` to stream real-time filesystem events as files are created, modified, or deleted.

```bash
inotifywait -m -r -e create,modify,delete /path/to/dir
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify the target directory and its initial contents.

```bash
ls -la /path/to/dir
```
> Lists files and subdirectories in `/path/to/dir` and exits with status `0`.

2. Start continuous monitoring (`-m`) across subdirectories (`-r`) for create, modify, and delete events.

```bash
inotifywait -m -r -e create,modify,delete /path/to/dir
```
> Blocks and prints one line per event (such as `/path/to/dir/ CREATE file.txt` or `MODIFY app.log`) whenever matching changes occur.

3. Test by creating, modifying, and deleting a file in another terminal or shell, then stop with `Ctrl+C`.

```bash
touch /path/to/dir/test.tmp && echo "hi" >> /path/to/dir/test.tmp && rm /path/to/dir/test.tmp
```
> Triggers `CREATE`, `MODIFY`, and `DELETE` lines in the `inotifywait` output stream.

#### Variations
- Include renames (`moved_to`, `moved_from`) in addition to creates, edits, and deletes: `inotifywait -m -r -e create,modify,delete,moved_to,moved_from /path/to/dir`.
- Format timestamps and event details cleanly: `inotifywait -m -r --timefmt '%Y-%m-%d %H:%M:%S' --format '%T %w%f %e' -e create,modify,delete /path/to/dir`.
- Exclude noisy paths (such as `.git`) using `--exclude '\.git/'`.

## How it works
`inotifywait` (from `inotify-tools`) registers a watch with the Linux kernel `inotify` subsystem for specified paths and event masks. The kernel pushes event notifications to the watching process as filesystem operations occur, avoiding polling overhead.

## Common mistakes
- **Linux and macOS:** **Warning:** Watching very large directory trees with `-r` can hit the kernel `fs.inotify.max_user_watches` limit and fail with `Failed to watch ...; upper limit on inotify watches reached`; scope watches to specific directories or increase the sysctl limit carefully.
- **Linux and macOS:** Leaving out `-m` (`--monitor`) causes `inotifywait` to exit after the very first event instead of watching continuously.
- **Linux and macOS:** Expecting `inotifywait` to work reliably across all network filesystems (such as NFS) where remote changes may not generate local `inotify` events.

## See also
- [command](/command/find)
- [command](/command/ls)
- [task](/how/how-sync-directories-with-rsync)
