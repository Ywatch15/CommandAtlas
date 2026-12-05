---
slug: how-diagnose-container-oom-killed-exit-137
question: My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?
alsoAsked:
  - docker container exited with code 137 OOMKilled
  - check if container died due to out of memory
  - docker inspect State.OOMKilled ExitCode
  - difference between SIGKILL and OOM exit 137 docker
  - check memory limit configured on exited container
  - view docker oom events from daemon history
  - container killed silently with 137 no logs
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-inspect, docker-logs, docker-ps ]
relatedTasks: [ how-limit-container-memory-and-cpu, how-watch-real-time-docker-daemon-events, how-view-running-containers ]
status: draft
---

## Short answer
Run `docker inspect --format 'ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} MemoryLimit={{.HostConfig.Memory}}' <container>` to confirm whether the kernel OOM killer terminated it and see its configured byte limit.

```bash
docker inspect --format 'ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} MemoryLimit={{.HostConfig.Memory}}' my-app
```

## Platforms

### Any shell

#### Steps
1. Check the exited container's `ExitCode`, `OOMKilled` flag, and configured memory limit:
   ```bash
   docker inspect --format 'ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} MemoryLimit={{.HostConfig.Memory}}' my-app
   ```
   > Prints `ExitCode=137 OOMKilled=true MemoryLimit=536870912` if the container's cgroup hit its memory cap (or `OOMKilled=false` if it was killed externally by `docker kill` or a host-wide OOM event).

2. Check recent Docker daemon `oom` events across the last hour:
   ```bash
   docker events --since 1h --until 0s --filter event=oom
   ```
   > Prints timestamped `container oom` events recorded by the Docker daemon without blocking.

3. Inspect the container's final logs and host kernel logs (`dmesg` on Linux) for full context:
   ```bash
   docker logs --tail 50 my-app
   ```
   > Shows the last lines logged before `SIGKILL` (`128 + 9 = 137`); on Linux hosts, also check `sudo dmesg -T | grep -iE 'oom|killed process'` if `OOMKilled` was `false` yet memory pressure occurred.

#### Variations
- Check `OOMKilled` across all exited containers at once: `docker ps -aq -f status=exited | xargs -r docker inspect --format '{{.Name}} Exit={{.State.ExitCode}} OOM={{.State.OOMKilled}}'`
- Raise the container's memory limit on a recreated or running container via `docker run --memory=1g` or `docker update --memory=1g`.
- Inspect live memory consumption vs limit before a crash: `docker stats --no-stream`

## How it works
Exit code `137` means a process received `SIGKILL` (`128 + 9`). When a container exceeds its cgroup memory ceiling (`.HostConfig.Memory`), the kernel OOM killer sends `SIGKILL` and Docker sets `.State.OOMKilled = true`. Because `SIGKILL` cannot be caught by the application, the app usually leaves no crash stack trace in `docker logs`.

## Common mistakes
- Assuming `OOMKilled=false` with `ExitCode=137` rules out memory exhaustion; if the *host* (or Docker Desktop VM) ran out of total RAM and killed the process at the host level, or if a child process was OOM-killed while PID 1 exited differently, `OOMKilled` can report `false`—check `dmesg -T` on Linux or raise Docker Desktop's VM RAM allocation.
- Leaving `MemoryLimit=0` (unlimited) in production, allowing a single leaking container to trigger host-wide OOM kills against other critical services.
- Setting `--memory=512m` for Node.js or Java without capping heap size (`--max-old-space-size` / `-Xmx`), causing the runtime to allocate right past the cgroup cap.

## See also
- [docker-inspect](/command/docker-inspect)
- [docker-logs](/command/docker-logs)
- [docker-ps](/command/docker-ps)
- [How do I cap how much RAM and CPU a container is allowed to consume?](/how/how-limit-container-memory-and-cpu)
- [How do I stream live container lifecycle events (start, die, oom, health_status) for troubleshooting?](/how/how-watch-real-time-docker-daemon-events)
