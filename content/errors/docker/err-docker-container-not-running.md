---
slug: err-docker-container-not-running
title: "Error response from daemon: container <x> is not running"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: container <x> is not running"
- "Error response from daemon: Container <x> is not running"
- "Error response from daemon: Container <x> is restarting, wait until the container is running"
alsoSeenAs:
- docker exec failed container is not running
- cannot open shell inside container because it exited
- container is restarting wait until the container is running
- docker container exits immediately after docker run
commands: [docker-exec, docker-ps, docker-logs, docker-start, docker-inspect]
relatedTasks: [how-check-container-healthcheck-status, how-check-container-processes-from-host, how-diagnose-container-oom-killed-exit-137]
relatedErrors: [err-docker-no-such-container, err-docker-exec-format-error, err-docker-executable-file-not-found-in-path]
status: draft
---

## What it means
You tried to run a command inside a container (usually with `docker exec` or `docker attach`), but the container's main process (PID 1) already exited or is stuck in a restart loop.

## Likely causes
1. The container crashed immediately on startup due to a missing environment variable, bad config, or runtime exception.
2. The container's main command finished its work and exited cleanly (`Exited (0)`), which stops the container automatically.
3. The container was stopped manually or killed by the kernel OOM killer (`Exited (137)`).

## How to fix it

### 1. Check the container's status and exit code
```bash
docker ps -a --filter "name=myapp"
```
> Shows whether the container is `Exited (0)` (finished normally), `Exited (1)` (app error), `Exited (137)` (OOM/SIGKILL), or `Restarting`.

### 2. Read the container logs to see why it stopped
```bash
docker logs --tail 100 myapp
```
> Prints the last 100 lines of stdout and stderr from the stopped container so you can see the exact startup crash or missing config error.

### 3. Check for OOM kills or runtime errors
```bash
docker inspect --format 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} err={{.State.Error}}' myapp
```
> Confirms whether the container was killed for exceeding memory (`oom=true`) or failed at the OCI runtime level (`err=...`).

### 4. Start the container again, or boot a debug shell from its image
```bash
docker start myapp
```
> Restarts the container if it was simply stopped. If it crashes again immediately, inspect the image filesystem offline with `docker run --rm -it --entrypoint sh myapp:1.0`.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms. Use `sh` rather than `bash` when overriding the entrypoint on Alpine-based images.

## Prevent it
- Ensure long-lived service containers run their main daemon in the foreground (for example, `nginx -g "daemon off;"`) so PID 1 does not exit immediately.

## See also
- [docker-exec](/command/docker-exec)
- [docker-logs](/command/docker-logs)
- [docker-ps](/command/docker-ps)
- [docker-start](/command/docker-start)
- [docker-inspect](/command/docker-inspect)
