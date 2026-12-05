---
slug: how-limit-container-memory-and-cpu
question: How do I cap how much RAM and CPU a container is allowed to consume?
alsoAsked:
  - limit memory and cpu of docker container
  - docker run --memory and --cpus explained
  - update memory or cpu limit on running container docker update
  - prevent docker container from using all host RAM
  - set CPU quota to 1.5 cores in docker run
  - check memory and cpu limits set on container
  - docker --memory-swap explained
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-run, docker-run ]
relatedTasks: [ how-monitor-container-cpu-and-ram-usage, how-diagnose-container-oom-killed-exit-137, how-check-docker-version-and-daemon-info ]
status: draft
---

## Short answer
Set a hard RAM cap with `--memory <size>` (such as `512m` or `2g`) and a CPU core budget with `--cpus <number>` (such as `1.5`) when starting a container—or adjust limits on an existing container with `docker update`.

```bash
docker run -d --name api --memory 512m --cpus 1.5 my-api:latest
```

## Platforms

### Any shell

#### Steps
1. Start a container capped at 512 MiB of memory and 1.5 CPU cores:
   ```bash
   docker run -d --name api --memory 512m --cpus 1.5 my-api:latest
   ```
   > Enforces cgroup memory and CPU bandwidth limits on `api` from creation.

2. Update memory and CPU limits on an existing container without recreating it:
   ```bash
   docker update --memory 768m --cpus 2.0 api
   ```
   > Updates the container's cgroup memory and CPU limits in place and prints `api`.

3. Verify the configured limits and live usage side by side:
   ```bash
   docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}" api
   ```
   > Shows the configured memory ceiling under `LIMIT` (`768MiB`) and live usage against it.

#### Variations
- Prevent a container from using extra swap beyond its RAM cap (set swap total equal to `--memory`): `docker run -d --name worker --memory 512m --memory-swap 512m my-worker:latest`
- Set relative CPU share weight instead of a hard core cap when containers compete during bursts: `docker run -d --name web --cpus 2.0 my-web:latest`
- On Linux, verify swap/cgroup support if `docker run --memory` prints a warning: check `docker info` for cgroup version and swap limit support.

## How it works
Docker translates `--memory` and `--cpus` into Linux kernel control group (`cgroup`) parameters (`memory.max` / `memory.limit_in_bytes` and CFS CPU quota/period). If a process inside the container exceeds its `--memory` cap and cannot reclaim memory, the kernel cgroup OOM killer terminates the process (or container) with exit code `137`.

## Common mistakes
- Setting a `--memory` cap below what your runtime or JVM/Node heap baseline needs without testing, causing frequent OOM kills (`exit code 137`) under normal traffic; monitor real peak `MEM USAGE` in `docker stats` and leave headroom above baseline working set.
- Assuming `--cpus 1.5` pins the container to 1.5 physical cores; rather than pinning to specific cores (`--cpuset-cpus`), `--cpus 1.5` grants up to 1.5 cores' worth of CPU time across available cores within each scheduling period.
- Forgetting that on Docker Desktop (macOS/Windows), containers run inside a single VM whose total memory and CPU count must also be large enough to host all running containers and the VM itself.

## See also
- [docker-run](/command/docker-run)
- [docker-run](/command/docker-run)
- [How do I check live CPU, memory, and network usage across all running containers?](/how/how-monitor-container-cpu-and-ram-usage)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
