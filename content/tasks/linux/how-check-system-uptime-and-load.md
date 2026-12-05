---
slug: how-check-system-uptime-and-load
question: How do I check how long the server has been running and whether CPU load average is overloaded?
alsoAsked:
  - check linux server uptime and last reboot time
  - understand linux load average numbers 1 5 15 min
  - is a load average of 4 high on linux
  - check number of CPU cores alongside uptime
  - difference between CPU percent and load average linux
  - uptime command vs top header explained
  - see when linux machine was last booted
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ uptime, top ]
relatedTasks: [ how-find-what-is-eating-cpu-or-ram, how-check-ram-and-swap-usage, how-benchmark-or-inspect-disk-io, how-check-linux-os-and-kernel-version ]
status: draft
---

## Short answer
Run `uptime && nproc` on Linux (or `uptime && sysctl -n hw.ncpu` on macOS) and compare the three load average numbers (1-, 5-, and 15-minute averages) against your total CPU core count.

```bash
uptime && nproc
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print current uptime, logged-in users, and the 1-, 5-, and 15-minute load averages alongside your logical CPU core count:
   ```bash
   uptime && nproc
   ```
   > Prints a line such as `15:14:02 up 42 days,  6:12,  2 users,  load average: 1.40, 1.15, 0.92` followed by the CPU count (for example, `4`).

2. Check the exact timestamp when the machine last booted (GNU/Linux `uptime` only):
   ```bash
   uptime -s
   ```
   > Outputs the exact boot date and time such as `2026-10-19 09:02:11`.

3. If the load average exceeds your core count, take a one-shot `top` header snapshot to see whether CPU (`%us`/`%sy`) or disk I/O wait (`%wa`) is driving the load:
   ```bash
   top -b -n 1 | head -n 15
   ```
   > Shows the `%Cpu(s)` breakdown (`us` user, `sy` kernel, `id` idle, `wa` I/O wait) plus the top active processes on Linux (on macOS, run `top -l 1 | head -n 15`).

#### Variations
- Display human-friendly uptime without load figures (GNU/Linux `uptime` only): `uptime -p`
- View the history of previous reboots and unexpected crashes on Linux: `last -x reboot shutdown | head -n 10`
- Check core count and load together on macOS (macOS does not ship `nproc` or `uptime -s`): `uptime && sysctl -n hw.ncpu && sysctl -n kern.boottime`
- Inspect raw load average and currently runnable threads directly from the Linux kernel: `cat /proc/loadavg`

## How it works
On Linux, `uptime` reads `/proc/uptime` (seconds since boot) and `/proc/loadavg` (exponentially damped averages of processes either running/waiting for CPU **or** blocked in uninterruptible disk I/O wait `D` state). A sustained load average below your `nproc` core count indicates available capacity; a sustained load higher than your core count means work is queuing up.

## Common mistakes
- **Linux and macOS:** Assuming a load average of `4.00` always means the server is overloaded; on a 16-core server a load of `4.00` is only ~25% capacity, whereas on a 1-core VM it means 4x saturation. Always divide load by `nproc`.
- **Linux and macOS:** Assuming high load average always means high CPU usage; Linux includes uninterruptible disk I/O (`D` state) in load averages, so a failing or saturated disk can push load average to `20.0` while CPU sits 90% idle—always check `%wa` in `top`.
- **Linux and macOS:** Looking only at the 1-minute average during a brief cron job or deploy spike; compare the 1-, 5-, and 15-minute values to see whether load is rising (`8.0, 4.0, 1.5`) or recovering (`1.5, 4.0, 8.0`).

## See also
- [uptime](/command/uptime)
- [top](/command/top)
- [My server is sluggish—how do I find which process is eating all my CPU or RAM right now?](/how/how-find-what-is-eating-cpu-or-ram)
- [The server feels frozen even though CPU is low—how do I check which process is saturating disk I/O?](/how/how-benchmark-or-inspect-disk-io)
