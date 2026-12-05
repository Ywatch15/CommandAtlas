---
slug: how-check-docker-disk-usage-and-prune
question: Docker is eating gigabytes of disk space—how do I see what is using it and clean up safely?
alsoAsked:
  - check docker disk space usage docker system df
  - free up disk space used by docker safely
  - docker system prune dry run preview
  - reclaim disk space from unused docker images and cache
  - why is docker using so much disk space
  - clean up stopped containers and build cache docker
  - docker system df -v detailed breakdown
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-ps ]
relatedTasks: [ how-list-and-delete-local-images, how-remove-all-stopped-containers, how-remove-dangling-none-images, how-clean-up-buildx-builder-cache ]
status: draft
---

## Short answer
Inspect space across images, containers, volumes, and build cache with `docker system df -v`, then reclaim unused space safely with `docker system prune` (previewing first with `--dry-run` and omitting `--volumes` unless you want volumes deleted).

```bash
docker system df -v
```

## Platforms

### Any shell

#### Steps
1. Check a detailed breakdown of disk space consumed by images, containers, local volumes, and build cache:
   ```bash
   docker system df -v
   ```
   > Prints summary counts and reclaimable space at the top, followed by individual line items for images, containers, volumes, and build cache so you see which category is largest.

2. Preview what `docker system prune` would remove without deleting anything yet:
   ```bash
   docker system prune --dry-run
   ```
   > Lists unused containers, dangling/unreferenced images, build cache, and networks that would be reclaimed along with estimated space savings.

3. Remove unused containers, unreferenced images, and build cache (leaving named volumes untouched by default):
   ```bash
   docker system prune
   ```
   > Prompts for confirmation and removes unused resources; pass `-f` (`--force`) in non-interactive scripts only after verifying `--dry-run`.

4. Confirm how much disk space was reclaimed:
   ```bash
   docker system df
   ```
   > Shows updated `SIZE` and `RECLAIMABLE` columns across all Docker storage categories.

#### Variations
- Also remove *all* unused images (not just dangling ones) after previewing with `--dry-run`: `docker system prune -a --dry-run` (then `docker system prune -a`)
- Include unused volumes in a prune (destructive—only when you are certain no needed database or app data lives in unused volumes): `docker system prune --volumes --dry-run`
- On Docker Desktop (macOS/Windows), also compact the Linux VM disk image after pruning if the host VM file stays large: quit Docker Desktop or adjust disk size/reclaim settings in Docker Desktop preferences.

## How it works
Docker stores image layers, container writable layers, named/anonymous volumes, and BuildKit cache entries under its data root (`docker info --format '{{.DockerRootDir}}'`). `docker system df` queries those stores, and `docker system prune` removes stopped containers, unused networks, build cache, and images that have no container referencing them (with `-a` / `--all`, it also removes *all* unused images, not only dangling `<none>` ones).

## Common mistakes
- Running `docker system prune -a --volumes -f` without previewing first—**warning:** `--volumes` permanently deletes unused named volumes (which can hold database data from stopped or renamed projects), and `-a` removes cached base images you may want to keep locally. Always run `docker system df -v` and `--dry-run` first, and omit `--volumes` unless intentional.
- Assuming `docker system prune` without `-a` deletes unused tagged images (such as an old `node:20-alpine` or `postgres:15` image); without `-a`, Docker only removes *dangling* (`<none>`) images not referenced by any tag or container.
- Pruning on a live host while expecting running containers' writable layers or active build caches to shrink; only *stopped* containers and *unreferenced* layers/cache entries are eligible for pruning.

## See also
- [docker-ps](/command/docker-ps)
- [How do I list all downloaded Docker images on my machine and remove unused ones?](/how/how-list-and-delete-local-images)
- [How do I preview and delete all exited containers at once without touching running ones?](/how/how-remove-all-stopped-containers)
- [How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?](/how/how-clean-up-buildx-builder-cache)
