---
slug: how-check-if-oom-killer-stopped-a-program
question: A program vanished suddenly with no app log—how do I check kernel logs to see if the OOM killer terminated it?
alsoAsked:
- check if process was oom killed in linux
- search dmesg and journalctl for out of memory
- killed process exit code 137 oom killer
- find out of memory killer logs
- why did linux kill my process without logs
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [dmesg, journalctl]
relatedTasks: [how-check-kernel-logs-for-hardware-or-usb-errors, how-inspect-kernel-parameters-with-sysctl]
status: draft
---

## Short answer
Search kernel logs for `oom-killer` or `Killed process` using `sudo dmesg -T` or `journalctl -k`.
- **Linux and macOS:** `sudo dmesg -T | grep -iE 'oom|killed process'` (or `journalctl -k | grep -iE 'oom|killed process'`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Search the kernel ring buffer with human-readable timestamps for OOM killer events:
   ```bash
   sudo dmesg -T | grep -iE 'out of memory|oom-killer|killed process'
   ```
   > Prints matching OOM invocation lines including the timestamp, `Killed process <PID> (<name>)`, total virtual memory (`total-vm`), and resident memory (`anon-rss`).
2. Check across current or previous boots in `journalctl` if the ring buffer wrapped or the system rebooted:
   ```bash
   journalctl -k -g 'Out of memory|Killed process' --no-pager
   ```
   > Searches persistent kernel journal logs for OOM events (add `-b -1` to inspect the previous boot).
#### Variations
- View surrounding memory breakdown and cgroup details around an OOM event: `sudo dmesg -T | grep -i -B 5 -A 10 'Killed process'`
- Inspect cgroup-scoped memory limits if the process ran inside a systemd unit or container (`systemd-cgtop` or `journalctl -u <unit>`).
#### Gotchas
- Windows has no Linux OOM killer or `dmesg`/`journalctl`; Windows logs virtual memory exhaustion in the System event log (Event ID 2004, `Resource-Exhaustion-Detector`) rather than killing a process with `SIGKILL`.

## How it works
When system memory or a memory cgroup runs out of reclaimable pages, the Linux kernel's Out-Of-Memory (OOM) killer scores running tasks (`oom_score`), sends `SIGKILL` (`9`) to the chosen victim process, and logs the victim's PID, name, and memory statistics directly to the kernel log. Because `SIGKILL` cannot be caught by the application, the app writes no shutdown log of its own.

## Common mistakes
- **Linux and macOS:** Only checking `dmesg` after a system reboot or heavy log volume when the ring buffer has wrapped; check `journalctl -k -b -1` for earlier boots.
- **Linux and macOS:** Assuming a host-wide OOM occurred when a cgroup memory limit (`memory.max`) triggered a container or systemd slice OOM kill while host RAM still had free space.

## See also
- [dmesg](/command/dmesg)
- [journalctl](/command/journalctl)
- [A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?](/how/how-check-kernel-logs-for-hardware-or-usb-errors)
- [How do I view and search live tunable kernel settings like memory swappiness or TCP limits?](/how/how-inspect-kernel-parameters-with-sysctl)
