---
slug: how-inspect-image-layers-and-size
question: My Docker image is huge—how do I inspect each layer to see which Dockerfile step added the most weight?
alsoAsked:
  - check docker image layer sizes docker history
  - why is my docker image so large
  - inspect dockerfile commands that built an image
  - docker history --no-trunc show full commands
  - find largest layers in docker image
  - reduce docker image size inspect layers
  - see breakdown of docker image size by layer
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-images, docker-inspect, docker-build]
relatedTasks:
  [
    how-remove-dangling-none-images,
    how-clean-up-buildx-builder-cache,
    how-export-and-load-image-offline,
  ]
status: draft
---

## Short answer
Run `docker history --no-trunc <image>` (or format it cleanly with `--format`) to inspect every layer's size and the exact `Dockerfile` instruction that created it.

```bash
docker history --no-trunc --format "table {{.Size}}\t{{.CreatedBy}}" my-app:latest
```

## Steps
1. Check total image size across your local tags first:
   ```bash
   docker images my-app
   ```
   > Shows the combined uncompressed size reported for `my-app:latest`.

2. Inspect each layer's size and full command without truncating long `RUN` lines:
   ```bash
   docker history --no-trunc --format "table {{.Size}}\t{{.CreatedBy}}" my-app:latest
   ```
   > Lists layers from top (newest) to bottom (base image) alongside exact byte sizes (`420MB`, `18.4MB`, `0B`).

3. Filter for only non-zero layers to spot the biggest contributors immediately:
   ```bash
   docker history --no-trunc --format "{{.Size}}\t{{.CreatedBy}}" my-app:latest | grep -v '^0B'
   ```
   > Prints only filesystem-modifying instructions so you see which `RUN`, `COPY`, or `ADD` step inflated the image.

## How it works
Docker images are stacks of immutable read-only filesystem layers, one per filesystem-modifying instruction (`FROM`, `RUN`, `COPY`, `ADD`). `docker history` reads the image's JSON config history and layer metadata to attribute each delta size back to its generating instruction.

## Variations
- Output layer history as human-readable JSON for scripting: `docker history --no-trunc --format '{{json .}}' my-app:latest`
- Compare layer counts and total uncompressed size via `docker inspect`: `docker inspect --format '{{.Size}} {{len .RootFS.Layers}} layers' my-app:latest`
- Shrink bloated layers by combining package installs and cache cleanup into one `RUN` step (`apt-get update && apt-get install -y ... && rm -rf /var/lib/apt/lists/*`) or using multi-stage builds.

## Common mistakes
- Deleting temporary files (`rm -rf /tmp/big-installer`) in a *separate* `RUN` instruction after downloading them; because image layers are append-only, the previous layer still stores the full file size! Always download, install, and clean up inside the same `RUN` instruction.
- Running `docker history` without `--no-trunc` and only seeing the first 45 characters of a multi-line `RUN` command.
- Confusing `docker images` uncompressed virtual size with the compressed push/pull size over a registry; registries transfer gzip/zstd-compressed layers that are typically 2–3x smaller.

## See also
- [docker-images](/command/docker-images)
- [docker-inspect](/command/docker-inspect)
- [docker-build](/command/docker-build)
- [How do I clean up untagged <none> images left behind by repeated builds?](/how/how-remove-dangling-none-images)
- [How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?](/how/how-clean-up-buildx-builder-cache)
