---
slug: how-check-kernel-inotify-watcher-limit
question: My dev server says "System limit for number of file watchers reached"—how do I check and raise the kernel inotify limit?
alsoAsked:
- system limit for number of file watchers reached
- increase fs.inotify.max_user_watches linux
- check current inotify max_user_watches
- enospc file watchers limit dev server
- raise inotify watches permanently sysctl
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [sysctl]
relatedTasks: [how-inspect-kernel-parameters-with-sysctl, how-change-kernel-parameter-temporarily-and-permanently, how-check-and-raise-open-file-limits]
status: draft
---

## Short answer
Inspect `fs.inotify.max_user_watches` with `sysctl`, raise it immediately with `sudo sysctl -w fs.inotify.max_user_watches=524288`, and persist it in `/etc/sysctl.d/`.
- **Linux and macOS:** `sysctl fs.inotify.max_user_watches && sudo sysctl -w fs.inotify.max_user_watches=524288` (Linux)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check the current per-user inotify watch and instance limits:
   ```bash
   sysctl fs.inotify.max_user_watches fs.inotify.max_user_instances
   ```
   > Prints the current maximum number of file watches and inotify instances per user ID.
2. Raise `fs.inotify.max_user_watches` immediately for the running system:
   ```bash
   sudo sysctl -w fs.inotify.max_user_watches=524288
   ```
   > Updates the live kernel setting to `524288` watches per user and prints `fs.inotify.max_user_watches = 524288`.
3. Persist the setting across reboots in a drop-in configuration file:
   ```bash
   echo "fs.inotify.max_user_watches=524288" | sudo tee /etc/sysctl.d/99-inotify.conf && sudo sysctl --system
   ```
   > Writes `/etc/sysctl.d/99-inotify.conf` and reloads all `sysctl` configuration files cleanly.
#### Variations
- Raise `fs.inotify.max_user_instances` (for example to `512`) as well if multiple IDEs, test runners, or containers open many separate inotify instances simultaneously.
- Exclude large dependency folders (such as `node_modules` or `.git`) in your file watcher config to reduce watch count.
#### Gotchas
- `inotify` is Linux-specific; macOS uses FSEvents (`kern.maxfiles` / `ulimit -n` for open descriptors) and Windows uses `ReadDirectoryChangesW` rather than `fs.inotify.*`.

## How it works
Linux's `inotify` subsystem allocates kernel memory per watched inode and caps watches per real user ID via `fs.inotify.max_user_watches`. When recursive watchers (such as Vite, Webpack, Jest, or IDEs) exceed that limit, the kernel returns `ENOSPC` ("No space left on device"), which tools surface as a file watcher limit error.

## Common mistakes
- **Linux and macOS:** Running `sudo sysctl -w` without saving to `/etc/sysctl.d/*.conf`, causing the limit to reset after the next reboot.
- **Linux and macOS:** Setting an excessively huge watch limit on low-RAM machines without considering that each active kernel watch consumes non-swappable kernel memory.

## See also
- [sysctl](/command/sysctl)
- [How do I view and search live tunable kernel settings like memory swappiness or TCP limits?](/how/how-inspect-kernel-parameters-with-sysctl)
- [How do I tune a live kernel parameter with sysctl and persist it across reboots safely?](/how/how-change-kernel-parameter-temporarily-and-permanently)
