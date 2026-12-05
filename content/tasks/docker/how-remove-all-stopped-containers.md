---
slug: how-remove-all-stopped-containers
question: How do I preview and delete all exited containers at once without touching running ones?
alsoAsked:
  - delete all stopped containers in docker
  - docker container prune dry run preview
  - remove all exited containers command line
  - clean up old stopped containers without affecting running apps
  - list exited containers before removing them docker
  - why does docker container prune not remove running containers
  - prune stopped containers older than 24 hours docker
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-ps, docker-ps ]
relatedTasks: [ how-list-running-and-stopped-containers, how-stop-and-remove-container, how-check-docker-disk-usage-and-prune ]
status: draft
---

## Short answer
Inspect stopped containers with `docker ps -a --filter "status=exited"`, preview removal with `docker container prune --dry-run`, and remove them with `docker container prune`.

```bash
docker ps -a --filter "status=exited" && docker container prune --dry-run
```

## Platforms

### Any shell

#### Steps
1. List all exited/stopped containers so you can verify whether any should be kept for log inspection:
   ```bash
   docker ps -a --filter "status=exited"
   ```
   > Shows every container in `Exited` state along with its `CONTAINER ID`, `IMAGE`, `STATUS`, and `NAMES`.

2. Preview which stopped containers would be removed without deleting anything yet:
   ```bash
   docker container prune --dry-run
   ```
   > Prints the container IDs/names that match the prune filter and estimates reclaimed space without modifying any container.

3. Remove all stopped containers (running and paused containers remain untouched):
   ```bash
   docker container prune
   ```
   > Prompts `Are you sure you want to continue? [y/N]` and deletes all stopped containers on confirmation, printing their IDs and total reclaimed space.

#### Variations
- Prune only stopped containers that exited more than 24 hours ago (safer on shared dev or CI hosts): `docker container prune --filter "until=24h"`
- Skip the interactive prompt in scripts after checking `--dry-run`: `docker container prune -f`
- Remove specific stopped containers by name or ID instead of pruning all of them: `docker rm old-test-1 old-test-2`

## How it works
`docker container prune` targets only containers that are *not* currently running (such as `created`, `exited`, or `dead` containers). It removes each stopped container's writable layer and metadata while leaving running containers, images, networks, and named volumes intact.

## Common mistakes
- Running `docker container prune -f` before checking `docker ps -a --filter "status=exited"` when a container just crashed—**warning:** pruning a stopped container also deletes its container log history and writable layer; inspect `docker logs <name>` on any unexpected `Exited (1)` or `Exited (137)` container before pruning it.
- Assuming `docker container prune` deletes named volumes attached to stopped containers; it does not—named volumes remain on disk until explicitly pruned or removed.
- Confusing `docker container prune` with `docker rm -f $(docker ps -aq)`; `docker container prune` never touches *running* containers, whereas `docker rm -f` on all IDs kills live workloads too.

## See also
- [docker-ps](/command/docker-ps)
- [docker-ps](/command/docker-ps)
- [How do I see all currently running containers as well as stopped ones?](/how/how-list-running-and-stopped-containers)
- [Docker is eating gigabytes of disk space—how do I see what is using it and clean up safely?](/how/how-check-docker-disk-usage-and-prune)
