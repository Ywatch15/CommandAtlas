---
slug: how-clean-up-buildx-builder-cache
question: How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?
alsoAsked:
  - clear docker buildx build cache without deleting images
  - docker builder du check buildkit cache size
  - free disk space used by docker build cache
  - docker builder prune keep storage filter
  - prune old buildx cache older than 7 days
  - why is docker system df showing huge build cache
  - clean buildkit cache safely docker
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-system-prune, docker-build, docker-images]
relatedTasks:
  [
    how-remove-dangling-none-images,
    how-build-multi-platform-image-arm-amd64,
    how-inspect-image-layers-and-size,
  ]
status: draft
---

## Short answer
Inspect cache usage with `docker system df` and `docker builder du`, then remove stale BuildKit cache safely with `docker builder prune --filter "until=168h"` without touching your tagged images or volumes.

```bash
docker builder prune --filter "until=168h"
```

## Steps
1. Check how much disk space BuildKit build cache is consuming compared to images and volumes:
   ```bash
   docker system df && docker builder du
   ```
   > Prints total reclaimable `Build Cache` size plus individual cached build steps and ages.

2. Prune build cache entries unused for more than 7 days (`168h`), keeping recent cache warm for fast rebuilds:
   ```bash
   docker builder prune --filter "until=168h"
   ```
   > Prompts `[y/N]`, deletes stale BuildKit cache records while leaving all tagged images, containers, and volumes intact, and prints `Total reclaimed space`.

3. If you also use a custom `docker-container` Buildx builder (for multi-platform builds), prune that builder's isolated cache separately:
   ```bash
   docker buildx prune --builder multiarch --filter "until=168h"
   ```
   > Reclaims cache inside the named `multiarch` Buildx builder container.

## How it works
BuildKit stores intermediate build steps, downloaded layer caches, and `--mount=type=cache` directories separately from tagged images in `docker images`. `docker builder prune` clears only that BuildKit cache metadata/layers—unlike `docker system prune -a`, which deletes unused images too.

## Variations
- Cap BuildKit cache size automatically while pruning oldest entries first (`--keep-storage`): `docker builder prune --keep-storage=5GB`
- Clear *all* unused build cache immediately (slower next build, maximum space reclaimed): `docker builder prune -a`
- Preview `docker system df -v` to see per-image and per-cache-record sizes before pruning.

## Common mistakes
- Running `docker system prune -a --volumes` to clear build cache—**warning:** `-a --volumes` deletes unused tagged images and *every* unused volume (potentially wiping local databases). Use `docker builder prune` when you only want to free build cache!
- Pruning the default builder (`docker builder prune`) and wondering why disk space stays full when a custom `docker-container` Buildx builder holds 20 GB inside its own state; check `docker buildx ls` and pass `--builder <name>` to `docker buildx prune`.
- Running `docker builder prune -a` right before an offline flight or demo, wiping local `npm`/`apt`/`pip` BuildKit cache mounts needed for fast rebuilds.

## See also
- [docker-system-prune](/command/docker-system-prune)
- [docker-build](/command/docker-build)
- [docker-images](/command/docker-images)
- [How do I clean up untagged <none> images left behind by repeated builds?](/how/how-remove-dangling-none-images)
- [How do I build and push a single Docker image that works on both Apple Silicon (arm64) and Linux servers (amd64)?](/how/how-build-multi-platform-image-arm-amd64)
