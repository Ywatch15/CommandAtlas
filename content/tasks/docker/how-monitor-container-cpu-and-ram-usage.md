---
slug: how-monitor-container-cpu-and-ram-usage
question: How do I check live CPU, memory, and network usage across all running containers?
alsoAsked:
  - monitor container CPU and memory usage live docker stats
  - docker stats one shot snapshot without streaming
  - see container memory limit and percentage used docker
  - check container disk I/O and network RX TX docker stats
  - find which container is using most RAM or CPU
  - why does docker stats show high memory percentage
  - format docker stats columns cleanly
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-ps ]
relatedTasks: [ how-limit-container-memory-and-cpu, how-diagnose-container-oom-killed-exit-137, how-check-docker-version-and-daemon-info ]
status: draft
---

## Short answer
Run `docker stats` for a live streaming table of CPU %, memory usage/limit, memory %, network I/O, and block I/O across running containers—or pass `--no-stream` for a single snapshot.

```bash
docker stats --no-stream
```

## Platforms

### Any shell

#### Steps
1. Print a single immediate snapshot of resource usage across all running containers:
   ```bash
   docker stats --no-stream
   ```
   > Displays `CONTAINER ID`, `NAME`, `CPU %`, `MEM USAGE / LIMIT`, `MEM %`, `NET I/O`, `BLOCK I/O`, and `PIDS` and exits immediately.

2. Stream live updating metrics across all running containers:
   ```bash
   docker stats
   ```
   > Refreshes every second with live CPU, memory, and I/O counters (press `Ctrl+C` to exit).

3. Monitor only specific containers or format key columns concisely:
   ```bash
   docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}" web-server api
   ```
   > Prints a clean table showing just the name, CPU percentage, memory used/cap, and memory percentage for the listed containers.

#### Variations
- Include stopped containers in the stats table as well: `docker stats --all --no-stream`
- Check memory usage and limit in mebibytes/gibibytes alongside `PIDS` count to spot thread/process leaks: `docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.PIDs}}"`
- In Windows PowerShell, double-quote `--format` strings (`"{{.Name}}..."`).

## How it works
`docker stats` reads real-time resource counters from the kernel's control groups (`cgroup` v1 or v2) for each running container. Importantly, `MEM %` is calculated against the container's *cgroup memory limit* (when `--memory` is set) or the host/VM's total memory—not against any heap flag you passed inside your runtime (such as Node's `--max-old-space-size` or JVM `-Xmx`).

## Common mistakes
- Assuming a container with no explicit `--memory` limit has unlimited RAM; on Linux without a cgroup cap it can compete for host RAM up to the OOM killer threshold, and on Docker Desktop it is bounded by the Docker VM's memory allocation.
- Confusing `MEM USAGE / LIMIT` with *actual working-set memory* when filesystem page cache is included; on cgroup v2 systems, `MEM USAGE` includes page cache that the kernel can reclaim under memory pressure, whereas approaching the limit without reclaim leads to OOM kills (`exit 137`).
- Forgetting `--no-stream` when piping `docker stats` into another command or script; without `--no-stream`, `docker stats` streams continuously until interrupted.

## See also
- [docker-ps](/command/docker-ps)
- [How do I cap how much RAM and CPU a container is allowed to consume?](/how/how-limit-container-memory-and-cpu)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
- [How do I check my Docker version, storage driver, and whether the Docker daemon is running?](/how/how-check-docker-version-and-daemon-info)
