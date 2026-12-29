---
slug: err-docker-no-space-left-on-device
title: "no space left on device"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "write <x>: no space left on device"
- "failed to register layer: write <x>: no space left on device"
- "mkdir <x>: no space left on device"
alsoSeenAs:
- docker build failed no space left on device
- docker pull failed to register layer no space left on device
- docker desktop disk full even though host has space
- var lib docker full out of disk space
commands: [docker-system-df, docker-system-prune, docker-images, docker-ps, docker-volume, docker-rm, docker-rmi]
relatedTasks: [how-check-container-port-mappings, how-check-docker-version-and-daemon-info, how-clean-up-buildx-builder-cache]
relatedErrors: [err-docker-image-in-use-by-container, err-docker-volume-in-use]
status: draft
---

## What it means
The filesystem storing Docker's images, container layers, volumes, and BuildKit cache has run out of free blocks (or inodes), so Docker cannot pull layers, build images, or write container logs.

## Likely causes
1. Old unused images, dangling layers, and BuildKit build cache accumulated over time inside `/var/lib/docker` or Docker Desktop's virtual disk.
2. Stopped containers or runaway JSON container logs filled the storage partition.
3. On macOS or Windows, Docker Desktop's virtual disk image (`Docker.raw` or WSL 2 `ext4.vhdx`) hit its configured size cap even though your host drive still has free space.
4. The partition ran out of inodes (`100% IUse`) from millions of small files inside overlay layers or build contexts.

## How to fix it

### 1. Audit where Docker is using disk space
```bash
docker system df && df -h /var/lib/docker 2>/dev/null || df -h
```
> Shows reclaimable space across Images, Containers, Local Volumes, and Build Cache alongside actual partition free space.

### 2. Clear unused BuildKit cache first (non-destructive to containers)
```bash
docker builder prune
```
> Prompts for confirmation and frees cached build layers without touching running containers, tagged images, or volumes.

### 3. Remove stopped containers and dangling images
```bash
docker ps -a --filter "status=exited"
docker system prune
```
> **Warning:** `docker system prune` permanently deletes all stopped containers, unused networks, dangling images, and unused build cache. Inspect `docker ps -a --filter "status=exited"` first to confirm no stopped container holds uncopied files. Do not add `--volumes` unless you are certain no database relies on an unreferenced volume.

### 4. Remove old unused images if space is still tight
```bash
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}"
docker rmi <image:tag>
```
> Lets you remove specific large obsolete tags selectively instead of wiping every cached base image.

## Platform notes
- **macOS and Windows (Docker Desktop):** If `docker system df` shows plenty of free space yet pulls still fail, increase the Virtual Disk Limit in Docker Desktop under Settings > Resources > Advanced.
- **Linux:** Check inode exhaustion with `df -ih /var/lib/docker` if `df -h` shows free gigabytes yet Docker still reports `no space left on device`.

## Prevent it
- Configure log rotation in `/etc/docker/daemon.json` (`"log-opts": { "max-size": "10m", "max-file": "3" }`) so container logs cannot grow unbounded.
- Periodically prune old build cache with `docker builder prune --filter "until=168h"`.

## See also
- [docker-system-df](/command/docker-system-df)
- [docker-system-prune](/command/docker-system-prune)
- [docker-images](/command/docker-images)
- [docker-volume](/command/docker-volume)
