---
slug: how-export-and-load-image-offline
question: How do I save a Docker image to a tarball and load it on an air-gapped server without a registry?
alsoAsked:
  - docker save image to tar file and load offline
  - transfer docker image without docker hub or registry
  - docker save vs docker export difference
  - compress docker save output with gzip
  - import docker image tar.gz on offline server
  - save multiple docker images into one tar archive
  - move docker image to air-gapped linux host
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-save-load, docker-load, docker-images ]
relatedTasks: [ how-backup-and-restore-docker-volume, how-build-multi-platform-image-arm-amd64, how-inspect-image-layers-and-size ]
status: draft
---

## Short answer
Export the image (including its layers and tag) with `docker save -o image.tar <image:tag>`, copy the tarball to the offline machine, and import it with `docker load -i image.tar`.

```bash
docker save my-app:1.2.0 | gzip > my-app-1.2.0.tar.gz
```

## Platforms

### Any shell

#### Steps
1. Verify the exact image repository and tag you want to export:
   ```bash
   docker images my-app
   ```
   > Confirms the exact `REPOSITORY:TAG` (exporting by tag preserves the name and tag inside the tarball).

2. Save and gzip-compress the image into a portable archive:
   ```bash
   docker save my-app:1.2.0 | gzip > my-app-1.2.0.tar.gz
   ```
   > Writes all image layers, config metadata, and tag `my-app:1.2.0` into `my-app-1.2.0.tar.gz` (roughly 2–3x smaller than uncompressed `.tar`).

3. Copy `my-app-1.2.0.tar.gz` to the air-gapped server (for example via `scp`), then load it into that server's Docker engine:
   ```bash
   docker load -i my-app-1.2.0.tar.gz
   ```
   > Decompresses and imports all layers automatically and prints `Loaded image: my-app:1.2.0`.

4. Confirm the image is ready to run offline:
   ```bash
   docker images my-app
   ```
   > Shows `my-app` with tag `1.2.0` in the offline host's local image list.

#### Variations
- Save multiple images (for example, app + nginx + postgres) into a single tarball: `docker save my-app:1.2.0 nginx:1.27-alpine | gzip > stack-images.tar.gz`
- Save an image for a specific CPU architecture (for example, building `linux/amd64` on an Apple Silicon Mac for an x86 Linux server): `docker save --platform linux/amd64 my-app:1.2.0 | gzip > my-app-amd64.tar.gz` (or build directly with `docker buildx build --platform linux/amd64 -o type=docker,dest=my-app.tar .`)
- Stream directly to a remote server over SSH without writing an intermediate file locally: `docker save my-app:1.2.0 | gzip | ssh user@203.0.113.10 "gunzip | docker load"`

## How it works
`docker save` packages an image's manifest, JSON configuration, tags, and immutable filesystem layers into a standard OCI/Docker tarball. On the target host, `docker load` (which auto-detects `.tar` and `.tar.gz` streams) unpacks those layers into the local image store without contacting any remote registry.

## Common mistakes
- Confusing `docker save` / `docker load` (for *images*) with `docker export` / `docker import` (which flatten a *container* into a single layer and lose `ENV`, `CMD`, `ENTRYPOINT`, `EXPOSE`, and image history). Always use `docker save` and `docker load` for moving runnable images.
- Saving an image by its raw hex ID (`docker save a1b2c3d4`) instead of `name:tag`; loading an ID-only tarball creates an untagged `<none>:<none>` image that you have to re-tag manually with `docker tag`.
- Exporting an `arm64` image from an Apple Silicon Mac and loading it onto an `amd64` Linux server, causing `exec format error`; verify target architecture with `docker inspect --format '{{.Architecture}}' <image>` before transferring.

## See also
- [docker-save-load](/command/docker-save-load)
- [docker-load](/command/docker-load)
- [docker-images](/command/docker-images)
- [How do I build and push a single Docker image that works on both Apple Silicon (arm64) and Linux servers (amd64)?](/how/how-build-multi-platform-image-arm-amd64)
- [How do I back up a named Docker volume to a .tar.gz file and restore it later?](/how/how-backup-and-restore-docker-volume)
