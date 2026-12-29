---
slug: err-docker-image-in-use-by-container
title: "conflict: unable to remove repository reference \"<x>\" (must force) - container <x> is using its referenced image <x>"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: conflict: unable to remove repository reference \"<x>\" (must force) - container <x> is using its referenced image <x>"
- "Error response from daemon: conflict: unable to delete <x> (must be forced) - image is being used by stopped container <x>"
- "Error response from daemon: conflict: unable to delete <x> (cannot be forced) - image is being used by running container <x>"
alsoSeenAs:
- docker rmi fails image is being used by stopped container
- cannot delete docker image conflict must force
- docker rmi unable to remove repository reference
- image is being used by running container cannot be forced
commands: [docker-rmi, docker-ps, docker-stop, docker-rm, docker-images]
relatedTasks: [how-stop-and-remove-container, how-check-container-port-mappings, how-check-docker-version-and-daemon-info]
relatedErrors: [err-docker-no-space-left-on-device, err-docker-container-name-already-in-use, err-docker-volume-in-use]
status: draft
---

## What it means
Docker refused to delete the image because at least one container—running or stopped—still references that image's layers.

## Likely causes
1. A stopped (exited) container created from that image still exists in `docker ps -a`.
2. A running container is actively using the image (Docker will not delete it even with `-f`).
3. A child image or another local tag references the same image ID.

## How to fix it

### 1. List every container referencing the image
```bash
docker ps -a --filter "ancestor=myapp:1.0"
```
> Prints all running and stopped containers built from `myapp:1.0` (if the error gave a container ID like `a1b2c3d4`, you can also inspect it with `docker ps -a --filter "id=a1b2c3d4"`).

### 2. Stop and remove the referencing container
```bash
docker stop <container-id> && docker rm <container-id>
```
> Stops the container cleanly (skip `docker stop` if its status is already `Exited`) and removes its reference to the image.

### 3. Remove the image cleanly
```bash
docker rmi myapp:1.0
```
> Prints `Untagged:` and `Deleted:` lines once no container references the image.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Error wording and commands are identical across all platforms.

## Prevent it
- Run temporary containers with `docker run --rm` so stopped containers do not linger and block image cleanup.
- Remove exited containers before deleting images when freeing disk space.

## See also
- [docker-rmi](/command/docker-rmi)
- [docker-ps](/command/docker-ps)
- [docker-stop](/command/docker-stop)
- [docker-rm](/command/docker-rm)
- [docker-images](/command/docker-images)
