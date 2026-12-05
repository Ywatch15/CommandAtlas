---
slug: how-check-kernel-logs-for-hardware-or-usb-errors
question: A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?
alsoAsked:
- read kernel logs with human timestamps dmesg -T
- check usb or disk errors in dmesg journalctl
- journalctl -k hardware error logs
- see kernel ring buffer errors linux
- debug disconnecting usb drive in kernel log
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [dmesg, journalctl]
relatedTasks: [how-check-if-oom-killer-stopped-a-program, how-list-loaded-kernel-modules-and-drivers, how-check-kernel-boot-parameters-and-cmdline]
status: draft
---

## Short answer
Read the kernel ring buffer with human-readable timestamps using `sudo dmesg -T` or query persistent kernel logs via `journalctl -k`.
- **Linux and macOS:** `sudo dmesg -T | tail -n 50` (or `journalctl -k -p err..alert` on systemd Linux)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print recent kernel ring buffer messages with human-readable timestamps:
   ```bash
   sudo dmesg -T | tail -n 50
   ```
   > Displays the last 50 kernel messages with local date/time stamps so you can spot USB disconnects, I/O errors, or reset events.
2. Query persistent kernel messages filtered by error severity (`err` and above) with `journalctl -k`:
   ```bash
   journalctl -k -p err..alert --no-pager
   ```
   > Prints kernel log entries from the current boot at error, critical, or alert priority without paging.
#### Variations
- Follow live kernel messages as you plug or unplug a USB device: `sudo dmesg -Tw` (or `journalctl -kf`).
- Filter kernel logs for USB or SATA/NVMe subsystems: `sudo dmesg -T | grep -iE 'usb|nvme|sd[a-z]|error|reset'`
- On macOS, kernel logs are queried via `log show --predicate 'sender == "kernel"' --last 15m` rather than Linux `dmesg -T` or `journalctl`.
#### Gotchas
- Windows has no `dmesg` or `journalctl`; inspect Windows System Event Logs for driver/disk/USB errors via `Get-WinEvent -LogName System` in PowerShell or Event Viewer.

## How it works
The Linux kernel writes hardware initialization, driver, USB, and storage messages into an in-memory kernel ring buffer exposed via `/dev/kmsg` and `syslog(2)`. `dmesg` reads and formats that ring buffer (converting monotonic boot timestamps with `-T`), while `systemd-journald` persists kernel messages across boots for `journalctl -k`.

## Common mistakes
- **Linux and macOS:** Relying on `dmesg -T` timestamps across suspend/resume cycles without cross-checking `journalctl -k`, because `dmesg -T` calculates timestamps relative to boot time and can drift after system sleep.
- **Linux and macOS:** Running `dmesg` without `sudo` on distributions where `kernel.dmesg_restrict=1` blocks unprivileged users from reading the ring buffer.

## See also
- [dmesg](/command/dmesg)
- [journalctl](/command/journalctl)
- [A program vanished suddenly with no app log—how do I check kernel logs to see if the OOM killer terminated it?](/how/how-check-if-oom-killer-stopped-a-program)
- [How do I see which kernel modules or device drivers are currently loaded and inspect details about one?](/how/how-list-loaded-kernel-modules-and-drivers)
