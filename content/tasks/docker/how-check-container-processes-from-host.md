---
slug: how-check-container-processes-from-host
question: How do I see the processes running inside a container directly from the host without execing in?
alsoAsked:
  - view processes inside docker container from host
  - docker top command explained
  - check PIDs inside container without shell
  - see running commands inside distroless container
  - map container process to host PID
  - check if worker process is alive inside container
  - docker top with ps flags aux
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-ps, docker-exec, docker-inspect ]
relatedTasks: [ how-debug-distroless-or-minimal-container, how-limit-container-memory-and-cpu, how-view-running-containers ]
status: draft
---

## Short answer
Run `docker top <container>` to list every running process inside a container directly from the host—even if the container has no `ps`, `sh`, or `bash` installed.

```bash
docker top my-app aux
```

## Platforms

### Any shell

#### Steps
1. Verify the target container is running:
   ```bash
   docker ps --format "table {{.ID}}\t{{.Names}}\t{{.Status}}"
   ```
   > Lists running containers so you copy the exact container name or ID.

2. Inspect all processes running inside the container from the host:
   ```bash
   docker top my-app
   ```
   > Prints each process's host `UID`, host `PID`, `PPID`, CPU time, and command line.

3. Pass standard `ps` formatting flags (such as `aux` or `-eo pid,ppid,user,%cpu,%mem,args`) for resource detail:
   ```bash
   docker top my-app -eo pid,user,%cpu,%mem,comm
   ```
   > Displays host-mapped PIDs alongside user, CPU%, memory%, and executable name.

#### Variations
- Check live CPU, memory, network, and disk I/O across all running containers without `docker top`: `docker stats --no-stream`
- Check only the main PID 1 host process ID via `docker inspect`: `docker inspect --format '{{.State.Pid}}' my-app`
- Combine with `how-debug-distroless-or-minimal-container` when you need a full shell in the same PID/network namespace.

## How it works
Containers share the host Linux kernel, so every process inside a container is also a normal kernel process in the host's root PID namespace (even though the container only sees PID 1, 2, ... inside its own PID namespace). `docker top` queries the Docker daemon to read the container's cgroup/namespace PIDs and passes your flags to the host's `ps` implementation.

## Common mistakes
- Confusing the `PID` printed by `docker top` (which is the **host** PID) with the PID inside the container (`PID 1`); do not run `kill <host-pid>` inside `docker exec`, because inside the container that PID number does not match.
- Trying to run `docker top` on a stopped container, which fails because no processes are running (`is not running`); check exit codes and logs with `docker inspect` and `docker logs` instead.
- Expecting `docker top` formatting flags to behave identically on Docker Desktop (VM) and native Linux; Stick to portable POSIX `ps` options like `-ef` or `aux`.

## See also
- [docker-ps](/command/docker-ps)
- [docker-inspect](/command/docker-inspect)
- [How do I cap how much RAM and CPU a container is allowed to consume?](/how/how-limit-container-memory-and-cpu)
- [My container has no bash, sh, or curl installed—how do I debug its network or filesystem from another container?](/how/how-debug-distroless-or-minimal-container)
