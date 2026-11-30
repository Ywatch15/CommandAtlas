---
slug: how-remove-dangling-none-images
question: How do I clean up untagged <none> images left behind by repeated builds?
alsoAsked:
  - remove untagged none docker images
  - docker image prune clean dangling images
  - delete old none:none images after docker build
  - free disk space from dangling docker images
  - difference between docker image prune and -a
  - list only dangling docker images
  - clean up untagged build images safely
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-images, docker-rmi, docker-system-prune]
relatedTasks:
  [
    how-remove-all-stopped-containers,
    how-clean-up-buildx-builder-cache,
    how-find-and-remove-orphaned-volumes,
  ]
status: draft
---

## Short answer
List untagged `<none>` images first with `docker images -f dangling=true`, then remove them safely with `docker image prune`.

```bash
docker image prune
```

## Steps
1. Inspect all untagged (dangling) images and their sizes before deleting:
   ```bash
   docker images -f "dangling=true"
   ```
   > Lists every image whose repository and tag are `<none>` and that is no longer referenced by any tagged image.

2. Remove all dangling images (prompts for confirmation):
   ```bash
   docker image prune
   ```
   > Prompts `[y/N]`, deletes unreferenced dangling image layers, and prints `Total reclaimed space: ...`.

3. Verify no dangling images remain:
   ```bash
   docker images -f "dangling=true" -q
   ```
   > Prints empty output when all dangling images are cleaned up.

## How it works
Whenever you rebuild an image with the same tag (such as `my-app:latest`), Docker moves the tag pointer to the new image ID and leaves the previous unreferenced manifest untagged (`<none>:<none>`). `docker image prune` deletes only those unreferenced dangling images—leaving all tagged images and any image used by a container untouched.

## Variations
- Skip the confirmation prompt in CI or cron cleanup: `docker image prune -f`
- Remove *all* unused images (including tagged images not currently attached to any container) older than 7 days: `docker image prune -a --filter "until=168h"`
- Check overall Docker disk usage across images, containers, volumes, and build cache: `docker system df`

## Common mistakes
- Running `docker image prune -a` expecting only `<none>` images to be removed—**warning:** `-a` deletes every *tagged* image not currently used by an existing container, forcing slow re-downloads or rebuilds on next run. Omit `-a` to remove only `<none>` dangling images.
- Confusing `<none>` *intermediate* images (shown only with `docker images -a` or in BuildKit cache) with dangling top-level images; clear stale build cache separately with `docker builder prune`.
- Trying to `docker rmi` an image ID that is still referenced by a stopped container; remove the exited container first (`docker container prune`) before pruning its image.

## See also
- [docker-images](/command/docker-images)
- [docker-rmi](/command/docker-rmi)
- [docker-system-prune](/command/docker-system-prune)
- [How do I preview and delete all exited containers at once without touching running ones?](/how/how-remove-all-stopped-containers)
- [How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?](/how/how-clean-up-buildx-builder-cache)
