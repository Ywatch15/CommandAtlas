---
slug: clean-up-docker-disk-space
title: Clean Up Docker Disk Space
category: docker
difficulty: beginner
tags: [docker, disk-space, cleanup, maintenance, images]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: docker-images
    note: Inspect disk usage and list dangling or unused images before deleting anything.
  - command: docker-rm
    note: Remove stopped containers that still hold references to old images and writable layers.
  - command: docker-rmi
    note: Delete specific unwanted or dangling images to reclaim storage selectively.
  - command: docker-system-prune
    note: Reclaim remaining stopped containers, unused networks, dangling images, and build cache in one step.
relatedWorkflows: [free-up-disk-space, containerize-and-run-an-app, run-a-local-stack-with-compose]
status: draft
---

## Overview
Repeated `docker build` runs leave behind gigabytes of untagged dangling images, exited containers, and stale build cache that can quietly fill your disk. This workflow previews Docker disk usage first, clears exited containers that block image removal, deletes unwanted images selectively, and runs a controlled prune without wiping your database volumes. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Docker Engine or Docker Desktop running.

## Workflow Execution

### Step 1: Audit images and reclaimable space with `docker-images`
```bash
docker system df && docker images --filter "dangling=true"
```
Prints a summary table of space used and reclaimable across `Images`, `Containers`, `Local Volumes`, and `Build Cache`, followed by untagged `<none>` images left behind by rebuilds.

Inspecting usage first shows where the gigabytes actually sit (often Build Cache or old images) and prevents deleting images or volumes you still need.

### Step 2: Remove stopped containers with `docker-rm`
```bash
docker ps -a --filter "status=exited"
docker rm <container-id-1> <container-id-2>
```
**Warning:** Removing a stopped container permanently deletes any files written inside its writable layer that were not stored in a mounted volume. Review the `docker ps -a --filter "status=exited"` list first before passing container IDs to `docker rm` (or run `docker container prune` to remove all stopped containers after confirmation).

Removing exited containers *before* removing images is essential because Docker refuses to delete any image still referenced by a stopped container.

### Step 3: Remove specific old images with `docker-rmi`
```bash
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}"
docker rmi myapp:0.9
```
**Warning:** Verify the exact repository and tag before running `docker rmi`—deleting a base image forces a fresh download on your next build.

Lists all images with their sizes so you can delete specific obsolete tags cleanly with `docker rmi` without touching active base images you still build from daily.

### Step 4: Sweep remaining unused artifacts with `docker-system-prune`
```bash
docker system prune
```
**Warning:** `docker system prune` prompts for confirmation and removes all stopped containers, unused networks, dangling images, and unused build cache. Avoid adding `--volumes` unless you are 100% certain no stopped database container holds important data in an unused volume—`--volumes` permanently destroys unreferenced volumes with no undo.

Running `docker system prune` (or `docker system prune -a` if you also want to delete *all* unused tagged images) clears leftover build cache and dangling layers in one sweep. Re-run `docker system df` afterward to confirm the reclaimed space.

## References
- [docker-images command reference](/command/docker-images)
- [docker-rm command reference](/command/docker-rm)
- [docker-rmi command reference](/command/docker-rmi)
- [docker-system-prune command reference](/command/docker-system-prune)
