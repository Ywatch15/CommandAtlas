---
slug: err-docker-no-such-container
title: "Error response from daemon: No such container: <x>"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: No such container: <x>"
alsoSeenAs:
- docker exec or logs no such container
- docker cannot find container name
- container disappeared after exiting with --rm
- docker compose service name vs container name
commands: [docker-exec, docker-logs, docker-rm, docker-start, docker-stop, docker-ps]
relatedTasks: [how-stop-and-remove-container, how-view-running-containers, how-check-container-healthcheck-status]
relatedErrors: [err-docker-container-not-running, err-docker-container-name-already-in-use]
status: draft
---

## What it means
Docker searched all running and stopped containers in your active Docker context and found no container matching the name or ID you provided.

## Likely causes
1. There is a typo in the container name or ID, or you passed a Docker Compose *service* name (like `api`) to plain `docker exec` instead of the full container name (like `myproject-api-1`).
2. The container was started with `--rm` and deleted itself automatically when it exited.
3. Your CLI is pointed at a different Docker context (for example, `default` instead of `desktop-linux` or a remote host).
4. You passed an image name instead of a container name.

## How to fix it

### 1. List all running and stopped containers to get the exact name
```bash
docker ps -a --format "table {{.ID}}\t{{.Names}}\t{{.Image}}\t{{.Status}}"
```
> Prints the exact container ID and name you should pass to `docker exec`, `docker logs`, `docker start`, or `docker rm`.

### 2. Use docker compose subcommands for Compose services
```bash
docker compose ps && docker compose logs --tail 50 api
```
> Targets services by their short `compose.yaml` service name (`api`) without needing the auto-generated `<project>-api-1` container name.

### 3. Verify your active Docker context
```bash
docker context ls
```
> Shows which Docker daemon (`*` marker) your CLI is talking to. Switch if needed with `docker context use <name>`.

## Platform notes
- **Linux:** Running `sudo docker ps` versus non-sudo `docker ps` can target different daemons if Rootless Docker is installed alongside system Docker.
- **macOS and Windows:** Check `docker context ls` if containers created inside WSL 2 or Colima do not appear under Docker Desktop (or vice versa).

## Prevent it
- Use `docker compose exec <service>` and `docker compose logs <service>` for Compose stacks instead of guessing generated container names.
- Give manually launched long-lived containers explicit names with `--name`.

## See also
- [docker-ps](/command/docker-ps)
- [docker-exec](/command/docker-exec)
- [docker-logs](/command/docker-logs)
- [docker-rm](/command/docker-rm)
- [docker-compose](/command/docker-compose)
