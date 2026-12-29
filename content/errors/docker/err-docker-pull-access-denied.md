---
slug: err-docker-pull-access-denied
title: "pull access denied for <x>, repository does not exist or may require 'docker login'"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: pull access denied for <x>, repository does not exist or may require 'docker login': denied: requested access to the resource is denied"
- "Error response from daemon: pull access denied for <x>, repository does not exist or may require 'docker login'"
alsoSeenAs:
- docker pull access denied repository does not exist
- docker run cannot find local image tries to pull from docker hub
- docker login required pull access denied
- ghcr or ecr pull access denied
commands: [docker-pull, docker-run, docker-login, docker-images]
relatedTasks: [how-create-image-from-modified-container, how-limit-container-memory-and-cpu, how-remove-dangling-none-images]
relatedErrors: [err-docker-manifest-unknown, err-docker-pull-rate-limit, err-docker-invalid-reference-format]
status: draft
---

## What it means
Docker could not find the image locally, tried to download it from the registry, and the registry rejected the request. Registries return the same error for misspelled image names and unauthorized private repositories so they do not reveal private repo names.

## Likely causes
1. You mistyped the image name, organization prefix, or registry hostname (for example, `my-local-app` that was never built locally).
2. The image is in a private registry (Docker Hub, GHCR, AWS ECR, GCR) and you are not logged in or your token expired.
3. You built the image locally under a different tag than the one you passed to `docker run` or `compose.yaml`.

## How to fix it

### 1. Check whether the image already exists locally under a different name or tag
```bash
docker images
```
> Lists local repositories and tags. If your local image is `myapp:dev` and you ran `docker run myapp`, Docker tried to pull `library/myapp:latest` from Docker Hub.

### 2. Log in to the target registry for private images
```bash
docker login ghcr.io -u <username>
```
> Prompts for your personal access token or password and prints `Login Succeeded` (omit `ghcr.io` when logging in to Docker Hub).

### 3. Pull the image with its exact registry and repository path
```bash
docker pull ghcr.io/org/myapp:1.0
```
> Downloads the image layers cleanly once authenticated and spelled correctly.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Error wording and `docker login` commands are identical. Note that running `sudo docker pull` on Linux reads `/root/.docker/config.json` instead of your user's `~/.docker/config.json`, which often causes `pull access denied` after logging in without `sudo`.

## Prevent it
- Copy exact `registry/org/image:tag` strings from your registry UI and avoid mixing `sudo docker` with non-sudo `docker login`.

## See also
- [docker-pull](/command/docker-pull)
- [docker-login](/command/docker-login)
- [docker-images](/command/docker-images)
- [docker-run](/command/docker-run)
