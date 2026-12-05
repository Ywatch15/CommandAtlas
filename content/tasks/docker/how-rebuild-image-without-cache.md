---
slug: how-rebuild-image-without-cache
question: Docker keeps using a stale build layer—how do I force a clean rebuild without cache?
alsoAsked:
  - docker build ignore cache stale layer
  - force clean rebuild in docker compose without cache
  - docker build --no-cache vs docker compose build --no-cache
  - why is docker not picking up my latest code or dependency changes
  - bust docker build cache for specific step
  - rebuild docker image from scratch without cached layers
  - clear stale build cache in docker
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-build, docker-compose ]
relatedTasks: [ how-build-image-from-dockerfile, how-clean-up-buildx-builder-cache, how-start-multi-container-app-with-compose ]
status: draft
---

## Short answer
Run `docker build --no-cache -t <name>:<tag> .` for a standalone Dockerfile build—or `docker compose build --no-cache` followed by `docker compose up -d` for a Compose stack—to force every layer to build fresh.

```bash
docker build --no-cache -t my-app:latest .
```

## Platforms

### Any shell

#### Steps
1. Rebuild a standalone image completely without using cached layers:
   ```bash
   docker build --no-cache -t my-app:latest .
   ```
   > Re-executes every instruction in the `Dockerfile` from scratch without reusing prior cached build layers.

2. Or rebuild a Docker Compose service cleanly without cache and recreate its container:
   ```bash
   docker compose build --no-cache api && docker compose up -d api
   ```
   > Rebuilds the `api` image with no layer cache and replaces the running `api` container with the newly built image.

3. Verify the new image timestamp and ID:
   ```bash
   docker images my-app
   ```
   > Shows the newly built `IMAGE ID` and recent `CREATED` timestamp.

#### Variations
- Force a fresh `RUN` step (such as pulling latest OS packages) using a cache-busting `--build-arg` instead of rebuilding *every* layer: `docker build --build-arg CACHEBUSTER="$(date +%s)" -t my-app:latest .` (requires `ARG CACHEBUSTER` above the `RUN` step in the `Dockerfile`)
- Pull fresh upstream base images (`FROM ...`) at the same time in Docker Compose: `docker compose build --no-cache --pull && docker compose up -d`

## How it works
During a build, Docker (and BuildKit) matches each instruction and its inputs against previously cached layers to speed up builds. Passing `--no-cache` disables reusing existing cached layers for that build, forcing fresh execution of steps such as package installs, asset bundling, or external fetches.

## Common mistakes
- Running `docker compose build --no-cache` and forgetting `docker compose up -d`; `build` only builds the image—you still need `docker compose up -d` (or `--force-recreate`) so running containers actually switch to the new image.
- Using `--no-cache` on every routine local build instead of fixing `Dockerfile` layer ordering or `.dockerignore`; `--no-cache` slows down iterative development, so use it when debugging stale caches or forcing fresh external fetches, and optimize layer order for normal builds.
- Assuming `--no-cache` pulls newer remote base images (`FROM ubuntu:24.04` or `FROM node:22-alpine`) if a matching base image already exists locally; pass `--pull` as well when you want to refresh the parent image from the registry.

## See also
- [docker-build](/command/docker-build)
- [docker-compose](/command/docker-compose)
- [How do I build a Docker image from a Dockerfile and tag it with a name and version?](/how/how-build-image-from-dockerfile)
- [How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?](/how/how-clean-up-buildx-builder-cache)
