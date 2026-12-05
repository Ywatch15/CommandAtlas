---
slug: how-diagnose-oom-killer-and-kernel-errors
question: My process vanished suddenly—how do I check kernel logs to see if the OOM killer or a hardware error killed it?
alsoAsked:
  - check if OOM killer killed my process linux
  - process exited with code 137 killed check dmesg
  - read linux kernel error logs with human timestamps
  - journalctl -k search for out of memory events
  - check kernel logs from before unexpected reboot
  - dmesg operation not permitted fix linux
  - find disk I/O or hardware errors in kernel ring buffer
category: linux
difficulty: advanced
platforms: [ unix ]
commands: [ dmesg, journalctl ]
relatedTasks: [ how-check-ram-and-swap-usage, how-read-systemd-service-logs, how-find-what-is-eating-cpu-or-ram, how-check-and-restart-systemd-service ]
status: draft
---

## Short answer
Search kernel messages with human-readable timestamps using `sudo dmesg -T | grep -iE 'oom|killed process'` or `sudo journalctl -k --no-pager | grep -iE 'oom|killed process'` to confirm whether the Linux OOM killer terminated your process.

```bash
sudo dmesg -T | grep -iE 'oom|out of memory|killed process'
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Search the kernel ring buffer with readable wall-clock timestamps for Out-Of-Memory (OOM) terminations:
   ```bash
   sudo dmesg -T | grep -iE 'oom|out of memory|killed process'
   ```
   > Prints lines such as `[Mon Nov 30 14:42:11 2026] Out of memory: Killed process 21904 (node) total-vm:4128940kB, anon-rss:3482100kB` if the kernel killed your app due to RAM or cgroup memory exhaustion.

2. Inspect all recent kernel errors, hardware faults, and disk/filesystem warnings:
   ```bash
   sudo dmesg -T --level=err,crit,alert,emerg | tail -n 50
   ```
   > Displays the 50 most severe recent kernel errors (including disk I/O errors, segfaults, or thermal/hardware alerts) without routine boot noise.

3. Check persistent kernel logs via `journalctl` (covers older timeframes and previous boots even after `dmesg`'s ring buffer wraps or the server reboots):
   ```bash
   sudo journalctl -k -b 0 -p err --no-pager | tail -n 50
   ```
   > Prints kernel-only (`-k`) error messages from the current boot (`-b 0`); change `-b 0` to `-b -1` to inspect what happened right before an unexpected reboot.

#### Variations
- Watch new kernel events live as you reproduce a crash or plug in hardware: `sudo dmesg -Tw`
- Search for segmentation faults (`segfault`) across recent kernel logs: `sudo journalctl -k --since "2 hours ago" --no-pager | grep -i "segfault"`
- Check OOM events across the last 24 hours even if `dmesg` already rolled over: `sudo journalctl -k --since "24 hours ago" --no-pager | grep -iE 'oom|killed process'`
- Inspect a systemd service's own cgroup OOM status directly: `systemctl show myapp.service -p Result -p MemoryCurrent -p MemoryMax`

## How it works
When Linux exhausts available RAM and swap (or a container/systemd cgroup hits its `MemoryMax` cap), the kernel's OOM killer selects a high-memory process and terminates it instantly with `SIGKILL` (exit status `137`), logging the event directly to the kernel ring buffer rather than the application's own log file. `dmesg` reads that live in-memory ring buffer, while `journalctl -k` queries kernel logs stored by `systemd-journald`.

## Common mistakes
- **Linux and macOS:** Checking only the application's log file after a sudden crash; because the OOM killer sends uncatchable `SIGKILL`, the application gets zero chance to log an error before vanishing—always check `dmesg -T` or `journalctl -k`.
- **Linux and macOS:** Running `dmesg` without `sudo` on hardened kernels (`kernel.dmesg_restrict = 1`) and hitting `dmesg: read kernel buffer failed: Operation not permitted`; always run with `sudo`.
- **Linux and macOS:** Relying on `dmesg -T` timestamps to be exact to the second after a laptop or VM has been suspended/resumed; `dmesg -T` computes wall-clock time from boot monotonic time, which can drift across sleep states—use `sudo journalctl -k` for accurate persistent wall-clock timestamps.

## See also
- [dmesg](/command/dmesg)
- [journalctl](/command/journalctl)
- [How do I check how much memory (RAM) and swap space my system is using?](/how/how-check-ram-and-swap-usage)
- [A service crashed or refused to start—how do I inspect its recent logs and follow new errors?](/how/how-read-systemd-service-logs)
