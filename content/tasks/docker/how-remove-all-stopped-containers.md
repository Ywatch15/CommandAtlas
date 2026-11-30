---
slug: how-remove-all-stopped-containers
question: How do I preview and delete all exited containers at once without touching running ones?
alsoAsked:
  - remove all exited docker containers
  - preview stopped containers before deleting
  - docker container prune vs docker rm
  - clean up dead containers without affecting running services
  - delete containers with exited status docker
  - remove old stopped docker containers safely
  - free space from stopped docker containers
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-ps, docker-rm, docker-system-prune]
relatedTasks:
  [
    how-remove-dangling-none-images,
    how-find-and-remove-orphaned-volumes,
    how-view-running-containers,
  ]
status: draft
---

## Short answer
Preview stopped containers first with `docker ps -a --filter status=exited --filter status=created`, then remove them cleanly with `docker container prune`.

```bash
docker container prune
```

## Steps
1. List all non-running containers (`exited`, `created`, or `dead`) so you can verify none hold needed logs or state:
   ```bash
   docker ps -a --filter "status=exited" --filter "status=created"
   ```
   > Displays every stopped or failed container with its name, image, exit status, and age.

2. Remove all stopped containers with an interactive confirmation prompt:
   ```bash
   docker container prune
   ```
   > Prompts `Are you sure you want to continue? [y/N]` and deletes all stopped containers without touching running or paused ones.

3. Confirm only active containers remain:
   ```bash
   docker ps -a
   ```
   > Shows only running (or intentionally kept) containers.

## How it works
`docker container prune` queries the Docker daemon for containers whose state is not `running` or `paused` and removes their container metadata and writable upper layers. Named or anonymous volumes attached to those containers are **not** deleted unless you also prune volumes separately.

## Variations
- Skip the confirmation prompt in cleanup scripts (verify first with `docker ps -a`): `docker container prune -f`
- Remove only stopped containers older than 24 hours: `docker container prune --filter "until=24h"`
- Remove strictly containers with `exited` status using `docker ps -q` and `docker rm` on Linux/macOS: `docker rm $(docker ps -aq -f status=exited)`

## Common mistakes
- Running `docker rm -f $(docker ps -aq)` without `-f status=exited`—**warning:** without the status filter, `docker rm -f` force-kills and deletes *all* containers, including live production and database containers. Always preview with `docker ps -a` and use `docker container prune` (which never touches running containers).
- Pruning an exited container before reading its crash logs (`docker logs <container>`) or copying out a generated file (`docker cp`).
- Expecting `docker container prune` to reclaim space from leftover named volumes; volumes persist independently and must be inspected with `docker volume ls`.

## See also
- [docker-ps](/command/docker-ps)
- [docker-rm](/command/docker-rm)
- [docker-system-prune](/command/docker-system-prune)
- [How do I clean up untagged <none> images left behind by repeated builds?](/how/how-remove-dangling-none-images)
- [How do I find unused dangling Docker volumes safely and remove them without deleting active database volumes?](/how/how-find-and-remove-orphaned-volumes)
