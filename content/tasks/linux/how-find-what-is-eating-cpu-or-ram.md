---
slug: how-find-what-is-eating-cpu-or-ram
question: My server is sluggish—how do I find which process is eating all my CPU or RAM right now?
alsoAsked:
  - find top CPU consuming processes in linux
  - which program is using all my RAM linux
  - ps sort by memory or cpu usage
  - top command sort by memory shortcut
  - diagnose high CPU load on linux server
  - server is slow check resource hogs terminal
  - snapshot top 10 memory processes without interactive top
category: processes
difficulty: intermediate
platforms: [ unix ]
commands: [ top, ps, sort ]
relatedTasks: [ how-check-ram-and-swap-usage, how-check-system-uptime-and-load, how-stop-frozen-or-runaway-process, how-benchmark-or-inspect-disk-io ]
status: draft
---

## Short answer
Run `top` to monitor CPU and RAM live (press `P` to sort by CPU or `M` to sort by memory), or run `ps aux --sort=-%mem | head -n 11` on Linux for an instant top-10 snapshot.

```bash
ps aux --sort=-%mem | head -n 11
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Capture an instant snapshot of the top 10 processes by CPU usage on Linux:
   ```bash
   ps aux --sort=-%cpu | head -n 11
   ```
   > Prints the column header plus the 10 heaviest CPU consumers with their PIDs, `%CPU`, `%MEM`, RSS memory, and command lines.

2. Capture the top 10 processes by RAM usage on Linux:
   ```bash
   ps aux --sort=-%mem | head -n 11
   ```
   > Prints the 10 processes holding the highest percentage of physical memory (resident set size).

3. Launch live monitoring to watch spikes in real time:
   ```bash
   top
   ```
   > Opens an interactive dashboard refreshing every few seconds; on Linux press `P` (sort by CPU), `M` (sort by RAM), `c` (show full command paths), `1` (show per-core CPU breakdown), and `q` to quit.

#### Variations
- Capture a single non-interactive real-time CPU snapshot from `top` on Linux (great for logging or pasting into an incident ticket): `top -b -n 1 -o %CPU | head -n 20`
- Capture top 10 CPU or RAM consumers on macOS (BSD `ps` uses `-r` for CPU and `-m` to memory instead of `--sort`): `ps aux -r | head -n 11` (CPU) or `ps aux -m | head -n 11` (RAM)
- Show memory in human-readable MB alongside PID and command on Linux: `ps -eo pid,user,%cpu,%mem,rss,comm --sort=-rss | head -n 11`
- Sort `top` by memory directly on launch on Linux: `top -o %MEM` (on macOS: `top -o mem`)

## How it works
`top` and `ps` read per-process CPU ticks and resident memory counters from `/proc/<pid>/stat` and `/proc/<pid>/status` on Linux (or `sysctl` on macOS). Note that `%CPU` in `ps` is averaged over the process's lifetime, whereas `top` measures real-time CPU consumption over the last refresh interval—making `top` more accurate for sudden spikes.

## Common mistakes
- **Linux and macOS:** Looking only at `ps aux --sort=-%cpu` during a sudden spike; because `ps` averages CPU over the process's entire uptime, a long-running daemon that just started spinning 30 seconds ago can appear low in `ps` even while maxing out a core in `top`.
- **Linux and macOS:** Confusing `VSZ` (virtual memory address space) with `RSS` (actual physical RAM used); `VSZ` includes mapped libraries and reserved pages that do not consume physical RAM, so judge real memory pressure by `RSS` and `%MEM`.
- **Linux and macOS:** Seeing high `%wa` (I/O wait) in `top` while per-process `%CPU` is low and blaming CPU; high `wa` means processes are stalled waiting on slow disk I/O—inspect with `iotop` or `iostat` instead.

## See also
- [top](/command/top)
- [ps](/command/ps)
- [sort](/command/sort)
- [How do I check how much memory (RAM) and swap space my system is using?](/how/how-check-ram-and-swap-usage)
- [How do I check how long the server has been running and whether CPU load average is overloaded?](/how/how-check-system-uptime-and-load)
- [The server feels frozen even though CPU is low—how do I check which process is saturating disk I/O?](/how/how-benchmark-or-inspect-disk-io)
