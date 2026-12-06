---
slug: troubleshoot-slow-server
title: Troubleshoot a Slow Server
category: processes
difficulty: intermediate
tags: [performance, troubleshooting, cpu, memory, disk-io]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: uptime
    note: Check load averages against your CPU core count to confirm system pressure.
  - command: top
    note: Identify whether CPU time is spent in user code, kernel work, or I/O wait.
  - command: free
    note: Check available memory and swap usage to rule out memory pressure.
  - command: vmstat
    note: Watch run queues, swap-in/swap-out rates, and CPU wait states over time.
  - command: iostat
    note: Measure per-disk throughput, queue depth, and read/write latency.
  - command: df
    note: Verify no mounted filesystem has hit 100% block or inode capacity.
relatedWorkflows: [stop-a-runaway-process, free-up-disk-space, investigate-service-failure]
status: draft
---

## Overview
When a server responds sluggishly, guessing whether CPU, RAM, or storage is at fault wastes valuable incident time. This workflow walks through the core resource subsystems in order—from high-level load down to per-disk latency and free space—so you isolate the real bottleneck in minutes. Targets Linux shells; requires the `sysstat` package for `iostat` (standard `procps` and `coreutils` cover the remaining steps).

## Workflow Execution

### Step 1: Check overall load averages with `uptime`
```bash
uptime
```
Prints the current time, system uptime, logged-in user count, and 1-, 5-, and 15-minute load averages (for example, `load average: 6.42, 4.10, 1.85`). Comparing the 1-minute value to the 15-minute value immediately tells you whether the slowdown is worsening or already subsiding.

Start with `uptime` before opening heavier tools because it takes milliseconds and sets your baseline. Load average on Linux counts both runnable CPU tasks and processes stuck waiting on disk I/O, so a high number confirms pressure without yet naming the cause.

### Step 2: Inspect live CPU breakdown and top tasks with `top`
```bash
top -b -n 1 | head -n 20
```
Captures a single non-interactive snapshot of the `%Cpu(s)` header line and the busiest processes. Look at `us` (user CPU), `sy` (kernel CPU), `wa` (I/O wait), and `id` (idle), along with the top rows in the task list.

Running `top` right after `uptime` splits the investigation cleanly into two paths. High `us` points to a runaway application process, whereas low `us` paired with high `wa` means the CPU is sitting idle waiting on slow storage or swapping.

### Step 3: Check available RAM and swap usage with `free`
```bash
free -h
```
Displays total, used, free, buff/cache, and `available` memory alongside total and used swap space. Focus on the `available` column rather than `free`, since Linux intentionally fills unused RAM with reclaimable disk cache.

Checking `free` before digging into disk metrics prevents misdiagnosing memory exhaustion as a storage failure. When `available` drops near zero and `Swap: used` grows, the kernel starts paging memory to disk, which slows down every process on the host.

### Step 4: Watch live run queues and paging with `vmstat`
```bash
vmstat 2 5
```
Prints five samples spaced 2 seconds apart showing runnable processes (`r`), processes blocked in uninterruptible sleep (`b`), swap-in/swap-out KB/s (`si`, `so`), and CPU wait percentage (`wa`). Always ignore the very first row, which is the cumulative average since boot.

`vmstat` bridges static snapshots and live behavior. Static swap usage in `free` can be harmless if pages were swapped out hours ago, but continuous non-zero `si` and `so` values in `vmstat` prove active memory thrashing is happening right now.

### Step 5: Measure per-disk latency and queue depth with `iostat`
```bash
iostat -xz 2 3
```
Reports extended per-device metrics every 2 seconds for active disks (`-z` hides idle devices), including `r/s`, `w/s`, `r_await`, `w_await` (average latency in milliseconds), `aqu-sz` (queue size), and `%util`. Skip the first block, which averages stats since boot.

If `top` and `vmstat` showed elevated `wa` or blocked (`b`) processes, `iostat` tells you which exact drive is saturated. Rising `r_await` or `w_await` in the tens or hundreds of milliseconds confirms storage contention rather than CPU saturation.

### Step 6: Rule out a full filesystem with `df`
```bash
df -hT -x tmpfs -x devtmpfs && df -ih -x tmpfs -x devtmpfs
```
Lists block usage (`Use%`) and inode usage (`IUse%`) across all real mounted filesystems. Any partition at `100%` blocks writes, stalls logging daemons, and can freeze applications even when CPU and RAM look healthy.

Checking `df` closes the loop on the most overlooked cause of sudden server stalls. If a filesystem is full, hand off immediately to the disk-cleanup workflow before restarting any services.

## References
- [uptime command reference](/command/uptime)
- [top command reference](/command/top)
- [free command reference](/command/free)
- [vmstat command reference](/command/vmstat)
- [iostat command reference](/command/iostat)
- [df command reference](/command/df)
