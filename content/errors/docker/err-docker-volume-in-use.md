---
slug: err-docker-volume-in-use
title: "Error response from daemon: remove <x>: volume is in use - [<x>]"
tool: docker
category: docker
platforms: [any]
difficulty: intermediate
signatures:
- "Error response from daemon: remove <x>: volume is in use - [<x>]"
alsoSeenAs:
- docker volume rm failed volume is in use
- cannot delete docker volume even after stopping container
- docker volume is still attached to exited container
commands: [docker-volume, docker-ps, docker-stop, docker-rm]
relatedTasks: [how-stop-and-remove-container, how-check-container-port-mappings, how-check-docker-version-and-daemon-info]
relatedErrors: [err-docker-image-in-use-by-container, err-docker-no-space-left-on-device]
status: draft
---

## What it means
Docker refused to delete the named volume because one or more containers—running or stopped—still mount it. The container IDs inside `[<x>]` at the end of the error message are the exact containers holding the reference.

## Likely causes
1. A stopped (exited) container still mounts the volume—stopping a container does not detach its volume mounts until the container itself is removed.
2. A running container (such as a database or worker) is actively using the volume.
3. A Docker Compose stack was stopped with `docker compose stop` instead of removed with `docker compose down`.

## How to fix it

### 1. Find every container attached to the volume
```bash
docker ps -a --filter "volume=pgdata"
```
> Lists all running and stopped containers mounting `pgdata` (even if they are exited and hidden from plain `docker ps`).

### 2. Stop and remove the referencing container after verifying data is backed up
```bash
docker stop <container-id> && docker rm <container-id>
```
> Detaches the volume reference cleanly without touching the volume's data yet.

### 3. Delete the volume only when you are certain the data is no longer needed
```bash
docker volume ls
docker volume rm pgdata
```
> **Warning:** `docker volume rm` permanently destroys all data stored inside the volume (such as database tables) with no undo. Confirm the exact volume name in `docker volume ls` and verify you have a backup before removing it.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Error wording and commands are identical across all platforms.

## Prevent it
- When tearing down a disposable dev stack in Compose, use `docker compose down -v` (only when you intentionally want to wipe dev volumes) instead of manually hunting down containers one by one.
- Back up named database volumes (`pg_dump`, `mysqldump`, or a `tar` export) before deleting containers and volumes.

## See also
- [docker-volume](/command/docker-volume)
- [docker-ps](/command/docker-ps)
- [docker-stop](/command/docker-stop)
- [docker-rm](/command/docker-rm)
