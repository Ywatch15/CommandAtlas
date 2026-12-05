---
slug: how-remove-dangling-none-images
question: How do I clean up untagged `<none>` images left behind by repeated builds?
alsoAsked:
  - delete <none> images in docker
  - remove dangling docker images only
  - docker image prune filter dangling=true
  - why do <none> images appear in docker images
  - clean up untagged old build images without deleting named images
  - preview dangling images before deleting docker
  - remove intermediate or dangling layers docker
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-images, docker-images ]
relatedTasks: [ how-list-and-delete-local-images, how-build-image-from-dockerfile, how-check-docker-disk-usage-and-prune ]
status: draft
---

## Short answer
List dangling images with `docker images -f "dangling=true"`, preview cleanup with `docker image prune --dry-run`, and remove them safely with `docker image prune` without touching tagged images.

```bash
docker images -f "dangling=true" && docker image prune --dry-run
```

## Platforms

### Any shell

#### Steps
1. List all dangling (`<none>` repository and `<none>` tag) images currently stored locally:
   ```bash
   docker images -f "dangling=true"
   ```
   > Prints any untagged images that are not referenced by a repository tag or container.

2. Preview what `docker image prune` will delete without removing anything yet:
   ```bash
   docker image prune --dry-run
   ```
   > Lists the dangling image IDs/layers eligible for removal and shows estimated disk space savings.

3. Remove only dangling images while keeping all tagged images and images in use by containers:
   ```bash
   docker image prune
   ```
   > Prompts for confirmation and deletes unreferenced dangling images, printing `Deleted Images:` and `Total reclaimed space`.

#### Variations
- Prune only dangling images older than 48 hours: `docker image prune --filter "until=48h"`
- Remove *all* unused images (including tagged images not used by any container) after previewing with `--dry-run`: `docker image prune -a --dry-run` (then `docker image prune -a`)
- Remove dangling images by ID manually: `docker rmi $(docker images -f "dangling=true" -q)` (only when at least one dangling ID exists)

## How it works
A "dangling" image is an image whose previous tag was overwritten during a rebuild (for example, building `my-app:latest` again after a code change) and that is no longer referenced by any tag or container. By default (without `-a`), `docker image prune` removes *only* those unreferenced dangling images and leaves all tagged images intact.

## Common mistakes
- Adding `-a` (`docker image prune -a`) when you only wanted to clean `<none>` dangling images—**warning:** `-a` deletes *every* image not currently attached to a container (even tagged base/release images you pulled or built), forcing re-downloads or rebuilds later. Omit `-a` to remove only dangling `<none>` images.
- Expecting `docker image prune` to remove `<none>` images that are *still referenced* by a stopped or running container; Docker keeps layers in use by existing containers until those containers are removed.
- Worrying that `<none>` multi-stage build intermediate layers in a fresh build are lost; BuildKit/Docker manages build cache separately from final tagged images, and `docker image prune` only targets unreferenced image entries.

## See also
- [docker-images](/command/docker-images)
- [docker-images](/command/docker-images)
- [How do I list all downloaded Docker images on my machine and remove unused ones?](/how/how-list-and-delete-local-images)
- [Docker is eating gigabytes of disk space—how do I see what is using it and clean up safely?](/how/how-check-docker-disk-usage-and-prune)
