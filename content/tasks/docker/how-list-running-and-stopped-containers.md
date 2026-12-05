---
slug: how-list-running-and-stopped-containers
question: How do I see all currently running containers as well as stopped ones?
alsoAsked:
  - list all docker containers including exited ones
  - docker ps -a vs docker ps
  - show stopped containers in docker
  - check container exit code and status linux macos windows
  - list only container IDs or names in docker
  - filter docker ps by status exited or running
  - format docker ps output columns cleanly
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-ps ]
relatedTasks: [ how-run-container-in-background, how-stop-and-remove-container, how-view-and-follow-container-logs ]
status: draft
---

## Short answer
Run `docker ps -a` to list every container on the host—both currently running and stopped/exited—along with their IDs, images, statuses, and port mappings.

```bash
docker ps -a
```

## Platforms

### Any shell

#### Steps
1. List all running and stopped containers:
   ```bash
   docker ps -a
   ```
   > Prints a table with `CONTAINER ID`, `IMAGE`, `COMMAND`, `CREATED`, `STATUS` (such as `Up 2 hours` or `Exited (0) 5 minutes ago`), `PORTS`, and `NAMES`.

2. Filter the list to show only exited (stopped) containers so you can spot crashed or finished ones:
   ```bash
   docker ps -a --filter "status=exited"
   ```
   > Displays only containers in the `exited` state along with their exit codes.

3. Print a compact custom table showing container names, images, and statuses without clutter:
   ```bash
   docker ps -a --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
   ```
   > Formats clean tab-aligned columns with headers so you can read long container names and statuses easily.

#### Variations
- List only running containers: `docker ps`
- Print only container IDs (`-q` quiet mode, useful inside scripts or subcommands): `docker ps -aq --filter "status=exited"`
- Show only the 3 most recently created containers regardless of state: `docker ps -a -n 3`
- Filter containers by name substring or label: `docker ps -a --filter "name=api"` or `docker ps --filter "label=env=staging"`

## How it works
Plain `docker ps` queries the Docker daemon for containers in the `running` state only. Passing `-a` (`--all`) includes containers in every lifecycle state (`created`, `running`, `paused`, `restarting`, `exited`, `dead`) because stopped containers remain registered on disk until explicitly removed with `docker rm` or `docker container prune`.

## Common mistakes
- Running plain `docker ps` after a container crashes and assuming it vanished; crashed containers stay in `docker ps -a` with `Exited (1)` or `Exited (137)`, where you can still read their logs with `docker logs <name>`.
- Leaving dozens of stopped one-off containers in `docker ps -a` over time; inspect them with `docker ps -a --filter "status=exited"` and remove unneeded ones with `docker rm <name-or-id>`.
- Assuming `STATUS` shows uptime when a container is restarting in a loop; watch for `Restarting (...)` and check `docker logs` to diagnose crash loops.

## See also
- [docker-ps](/command/docker-ps)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
- [How do I gracefully stop a running container and delete it afterward?](/how/how-stop-and-remove-container)
- [How do I inspect why a container is marked unhealthy and view its recent healthcheck output?](/how/how-check-container-healthcheck-status)
