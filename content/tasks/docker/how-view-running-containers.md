---
slug: how-view-running-containers
question: "How do I view running Docker containers?"
alsoAsked:
  - "list active docker containers"
  - "see all docker containers including stopped"
  - "check what containers are running"
  - "show docker container ids and ports"
  - "docker list running services"
  - "view container status and uptime"
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-ps, docker-logs, docker-exec ]
relatedTasks: [ how-check-open-ports ]
status: draft
---

## Short answer
Run `docker ps` to list active containers, or `docker ps -a` to include stopped and exited containers.

```bash
docker ps
```

## Platforms

### Any shell

#### Steps
1. Run `docker ps` to see container IDs, image tags, uptime (`STATUS`), exposed port mappings (`PORTS`), and names.
2. Add `-a` (`docker ps -a`) when troubleshooting a service that crashed immediately after startup.
3. Inspect stdout/stderr of a listed container with `docker logs <container_name>` or open a shell inside with `docker exec -it <container_name> sh`.

#### Variations
Show stopped and crashed containers along with running ones:

```bash
docker ps -a
```

Format output cleanly as a compact table showing names, status, and ports:

```bash
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

## How it works
`docker ps` sends a read-only API query to the local Docker daemon (`dockerd` over `/var/run/docker.sock`) and formats container runtime metadata from containerd/runc.

## Common mistakes
- Running plain `docker ps` when debugging a startup failure — crashed containers disappear from `docker ps` immediately unless `-a` is passed.
- Running `docker ps` without group/daemon access (`permission denied while trying to connect to the Docker daemon socket`).
- Looking at the image port (`80/tcp`) without checking the host binding (`0.0.0.0:8080->80/tcp`).

## See also
- Verify host-side port conflicts before binding container ports with `how-check-open-ports`.
