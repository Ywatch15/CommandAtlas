---
slug: err-docker-manifest-unknown
title: "manifest for <x> not found: manifest unknown"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: manifest for <x> not found: manifest unknown: manifest unknown"
- "manifest for <x> not found: manifest unknown"
alsoSeenAs:
- docker pull manifest unknown
- docker build failed manifest for image tag not found
- image tag does not exist in docker hub
- docker latest tag manifest unknown
commands: [docker-pull, docker-run, docker-build, docker-images]
relatedTasks: [how-clean-up-buildx-builder-cache, how-create-image-from-modified-container, how-inspect-image-layers-and-size]
relatedErrors: [err-docker-pull-access-denied, err-docker-exec-format-error, err-docker-invalid-reference-format]
status: draft
---

## What it means
The image repository exists in the registry, but the exact tag (or digest) you requested does not exist.

## Likely causes
1. There is a typo in the image tag (for example, `node:20-apline` instead of `node:20-alpine`).
2. You omitted the tag, so Docker defaulted to `:latest`, but the publisher does not publish a `:latest` tag.
3. The tag was deleted, deprecated, or has not finished being pushed by a CI pipeline yet.

## How to fix it

### 1. Check the exact tag spelling in your command or Dockerfile
```bash
docker pull node:20-alpine
```
> Pulls cleanly once the tag matches a published tag in the registry.

### 2. Inspect the remote manifest before pulling or building
```bash
docker manifest inspect node:20-alpine | head -n 20
```
> Prints the manifest list and supported architectures if the tag exists, or immediately confirms `no such manifest` if the tag name is wrong.

### 3. Check local images if you meant to use a locally built tag
```bash
docker images
```
> Verifies the exact `REPOSITORY` and `TAG` built on your machine so you can reference it accurately in `docker run` or `FROM`.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms. On Apple Silicon (`arm64`) or Windows containers, if the tag exists only for another OS/architecture, Docker typically prints `no matching manifest for linux/arm64/v8 in the manifest list entries` instead—pass `--platform linux/amd64` when emulation is acceptable.

## Prevent it
- Pin explicit version tags (such as `postgres:16.4-alpine` instead of relying on `:latest`) in Dockerfiles and `compose.yaml`.

## See also
- [docker-pull](/command/docker-pull)
- [docker-build](/command/docker-build)
- [docker-run](/command/docker-run)
- [docker-images](/command/docker-images)
