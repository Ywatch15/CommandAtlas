---
slug: how-safely-stop-processes-locking-a-drive
question: How do I inspect every process locking a mounted folder or drive and send them a graceful stop signal before unmounting?
alsoAsked:
- find and stop processes locking a mounted drive
- target is busy when unmounting find locking PIDs fuser
- fuser -vm check what is using mount point
- fuser -kim -TERM graceful stop vs fuser -km
- safely release busy USB drive before umount
- why is my mount point still busy after closing terminal
- check processes using a filesystem mount linux
category: processes
difficulty: advanced
platforms: [unix]
commands: [fuser, kill, ps]
relatedTasks: [how-check-which-program-uses-a-file-or-folder, how-close-frozen-program-safely, how-force-kill-stuck-process]
status: draft
---

## Short answer
First move your own shell out of the mounted folder (`cd ~`), inspect every locking process with `sudo fuser -vm <mount-point>`, and send a graceful `SIGTERM` before retrying `umount`.
- **Linux:** `sudo fuser -vm /mnt/usb` then `sudo fuser -kim -TERM /mnt/usb` (**macOS:** `sudo fuser -c /Volumes/USB`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Move your current shell out of the mounted directory (having your terminal's working directory inside the mount is the most common lock):
   ```bash
   cd ~
   ```
   > Releases your own shell's current-working-directory reference to `/mnt/usb`.
2. Inspect every process holding an open file, executable, memory map or working directory on that mount point (Linux):
   ```bash
   sudo fuser -vm /mnt/usb
   ```
   > Prints `USER`, `PID`, `ACCESS` (`c` current directory, `f` open file, `e` running executable, `m` mapped library) and `COMMAND` for every locking process (on macOS, run `sudo fuser -c /Volumes/USB` to print locking PIDs).
3. Inspect the full command line of any unfamiliar PID before stopping it:
   ```bash
   ps -fp 18422
   ```
   > Confirms whether PID `18422` is a safe-to-close shell, an editor with unsaved files, or an active backup/copy job.
4. Send a graceful `SIGTERM` interactively so you confirm each process individually on Linux:
   ```bash
   sudo fuser -kim -TERM /mnt/usb
   ```
   > Prompts `Kill process 18422 ? (y/N)` for each locking process and sends `SIGTERM` (instead of `SIGKILL`) only to those you approve; on macOS, signal confirmed PIDs individually with `kill <PID>`.
5. Verify no processes remain attached and unmount cleanly:
   ```bash
   sudo fuser -vm /mnt/usb || sudo umount /mnt/usb
   ```
   > Unmounts `/mnt/usb` once `fuser` reports zero locking processes.
#### Variations
- Close individual confirmed PIDs manually instead of using `fuser -k`: `kill 18422`
#### Gotchas
- Windows has no `fuser` equivalent; the closest built-in tool to find which process locks a file or drive on Windows is Resource Monitor (`resmon`, CPU tab -> Associated Handles) or Sysinternals `handle.exe`.
- **Warning:** Never run `sudo fuser -km /mnt/usb` without `-i` and `-TERM`—by default `fuser -k` sends uncatchable `SIGKILL` (`-9`) to every process using the mount immediately, which can corrupt active file transfers or databases.

## How it works
The kernel refuses to unmount a filesystem while any process holds an open file descriptor, memory-mapped file or current working directory (`cwd`) on that mount's device ID. `fuser -m` (Linux) / `fuser -c` (macOS) scans active processes for references to that mounted filesystem and lets you inspect or signal them selectively.

## Common mistakes
- **Linux:** Running `sudo fuser -km /mnt/usb` out of habit; without `-TERM` it defaults to `SIGKILL` (`-9`), and without `-i` it kills every matching process with no confirmation.
- **Linux:** Running `fuser -vm /mnt/usb` without `sudo`, which misses root-owned daemons, indexers or other users' shells locking the mount.
- **Linux and macOS:** Forgetting that your *own* second terminal tab or background `tmux` pane is still `cd`'d into `/mnt/usb`.

## See also
- [fuser](/command/fuser)
- [kill](/command/kill)
- [ps](/command/ps)
- [My computer says a file or drive is in use—how do I find which program has it open?](/how/how-check-which-program-uses-a-file-or-folder)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
- [A frozen program ignores normal close requests—when and how should I force-kill it?](/how/how-force-kill-stuck-process)
