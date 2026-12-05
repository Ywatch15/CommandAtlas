---
slug: how-pull-specific-image-tag
question: How do I download a specific version of an image from Docker Hub before running it?
alsoAsked:
  - pull specific docker image tag version
  - docker pull postgres 16 alpine
  - why avoid latest tag in docker pull
  - download docker image for specific architecture arm64 or amd64
  - pull all tags of a docker image from registry
  - check if image pulled cleanly in docker
  - pull private registry image docker pull
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-pull ]
relatedTasks: [ how-run-container-in-background, how-list-and-delete-local-images ]
status: draft
---

## Short answer
Run `docker pull <image>:<tag>` (such as `docker pull postgres:16-alpine`) to download an exact pinned version of an image before starting containers.

```bash
docker pull postgres:16-alpine
```

## Platforms

### Any shell

#### Steps
1. Pull the exact image tag you need from the registry:
   ```bash
   docker pull postgres:16-alpine
   ```
   > Downloads each image layer in parallel, verifies layer digests, and prints the pulled image digest (`Digest: sha256:...`).

2. Confirm the exact tag and size are stored locally:
   ```bash
   docker images postgres:16-alpine
   ```
   > Prints the `postgres` `16-alpine` entry with its local `IMAGE ID` and `SIZE`.

#### Variations
- Pull an image for a specific CPU architecture (such as `linux/amd64` or `linux/arm64`): `docker pull --platform linux/amd64 redis:7-alpine`
- Pull from a non-Docker-Hub registry (such as GitHub Container Registry): `docker pull ghcr.io/owner/app:v1.4.0`
- Pull a quiet summary without per-layer progress bars (useful in scripts/CI): `docker pull -q redis:7-alpine`

## How it works
A Docker image reference has the form `[registry/][namespace/]repository[:tag]`, defaulting to `docker.io/library/<repository>` on Docker Hub and tag `latest` if `:tag` is omitted. `docker pull` fetches the manifest for that tag and downloads only the layers not already present in Docker's local layer cache.

## Common mistakes
- Relying on `:latest` in production or team setups; `latest` is just a mutable tag convention (and some images do not even define one) that can shift between minor or major versions unexpectedly—pin explicit version tags like `postgres:16.4-alpine` or `node:22.11.0-alpine`.
- Assuming `docker pull <image>:<tag>` updates containers that are *already* running from an older version of that tag; existing containers keep using the image layers they were created with until recreated (`docker compose up -d --force-recreate` or stopping and running a new container).
- Pulling a massive image with dozens of tags using `-a` (`--all-tags`), which downloads every historical tag in the repository and can fill your disk quickly; specify exact tags instead.

## See also
- [docker-pull](/command/docker-pull)
- [How do I list all downloaded Docker images on my machine and remove unused ones?](/how/how-list-and-delete-local-images)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
