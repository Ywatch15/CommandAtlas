---
slug: how-limit-container-memory-and-cpu
question: How do I cap how much RAM and CPU a container is allowed to consume?
alsoAsked:
  - limit docker container memory and cpu usage
  - docker run memory limit MB GB
  - cap cpu cores for running docker container
  - update memory limit on already running container
  - prevent docker container from crashing host with OOM
  - docker run --memory vs --memory-reservation
  - throttle container CPU with --cpus flag
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-run, docker-inspect]
relatedTasks:
  [
    how-diagnose-container-oom-killed-exit-137,
    how-check-container-processes-from-host,
    how-view-running-containers,
  ]
status: draft
---

## Short answer
Pass `--memory` and `--cpus` to `docker run` when starting a container, or adjust an already-running container live with `docker update --memory <limit> --cpus <count> <container>`.

```bash
docker run -d --name api --memory=512m --cpus=1.5 my-api:latest
```

## Steps
1. Start a container with hard RAM (`512m`) and CPU (`1.5` cores) limits:
   ```bash
   docker run -d --name api --memory=512m --memory-swap=512m --cpus=1.5 my-api:latest
   ```
   > Launches `api` capped at 512 MiB of RAM (with zero extra swap) and 1.5 CPU cores, printing the container ID.

2. Update limits on an already-running container without recreating it:
   ```bash
   docker update --memory=1g --memory-swap=1g --cpus=2.0 api
   ```
   > Applies the new limits to `api`'s cgroup immediately and prints `api`.

3. Verify the active kernel limits applied to the container:
   ```bash
   docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}}' api
   ```
   > Prints the configured memory limit in bytes and CPU quota in nanocpus (for example, `1073741824 2000000000`).

## How it works
Docker configures Linux kernel cgroups (`memory.max` and `cpu.max` on cgroup v2) for each container. When a container exceeds `--cpus`, the kernel CFS scheduler throttles its CPU time; when it exceeds `--memory` plus `--memory-swap`, the kernel OOM killer terminates the offending process with exit code `137`.

## Variations
- Set a soft memory reservation alongside a hard limit (triggers reclamation under host pressure): `docker run -d --memory=1g --memory-reservation=512m my-api:latest`
- Disable swap for a container completely on Linux by setting `--memory-swap` equal to `--memory`: `docker run -d --memory=512m --memory-swap=512m my-api:latest`
- Set resource limits declaratively in Docker Compose v2+: add `mem_limit: 512m` and `cpus: 1.5` (or `deploy.resources.limits`) under the service definition.

## Common mistakes
- Passing `--memory=512m` without `--memory-swap=512m`—by default Docker allows an extra `512m` of swap (`1g` total), which can mask memory leaks while slowing the container down with heavy disk swapping.
- Setting `--memory` too low on JVM or Node.js apps without matching runtime flags (such as `NODE_OPTIONS="--max-old-space-size=384"`), causing sudden exit `137` OOM kills.
- Trying to raise `--memory` via `docker update` above `--memory-swap` without updating both flags together, which fails unless `--memory-swap` is specified alongside `--memory`.

## See also
- [docker-run](/command/docker-run)
- [docker-inspect](/command/docker-inspect)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
- [How do I see the processes running inside a container directly from the host without execing in?](/how/how-check-container-processes-from-host)
