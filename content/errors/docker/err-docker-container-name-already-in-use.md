---
slug: err-docker-container-name-already-in-use
title: "Conflict. The container name \"/<x>\" is already in use"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: Conflict. The container name \"/<x>\" is already in use by container \"<x>\". You have to remove (or rename) that container to be able to reuse that name."
alsoSeenAs:
- docker run conflict container name already in use
- container name already exists even though docker ps is empty
- cannot recreate docker container with same name
- docker compose conflict container name already in use
commands: [docker-run, docker-ps, docker-rm, docker-start]
relatedTasks: [how-check-container-port-mappings, how-check-docker-version-and-daemon-info, how-debug-distroless-or-minimal-container]
relatedErrors: [err-docker-port-already-allocated, err-docker-no-such-container, err-docker-container-not-running]
status: draft
---

## What it means
Every Docker container—running or stopped—must have a unique name. You passed `--name <x>` (or `container_name:` in Compose), and an existing container already holds that name.

## Likely causes
1. A previous container with that name exited and is still sitting in the stopped list (hidden from plain `docker ps`).
2. A container with that name is still running in the background.
3. A `compose.yaml` file hardcodes `container_name:` and collides with a manually created container or another Compose project.

## How to fix it

### 1. Inspect the existing container (including stopped ones)
```bash
docker ps -a --filter "name=^/myapp$"
```
> Shows whether `myapp` is `Up` or `Exited`, its image, and when it was created so you do not remove the wrong container.

### 2. Restart the existing container if you want to reuse it
```bash
docker start myapp
```
> Starts the stopped container with its existing filesystem and configuration intact.

### 3. Or remove the old stopped container and recreate it
```bash
docker rm myapp && docker run -d --name myapp -p 127.0.0.1:8080:80 nginx
```
> Deletes the stopped container (use `docker stop myapp && docker rm myapp` if it is still running; avoid `docker rm -f` on databases without verifying volumes first) and creates the fresh container.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Error wording and commands are identical across all platforms.

## Prevent it
- Add `--rm` to temporary one-off containers (`docker run --rm --name test ...`) so Docker deletes them automatically when they exit.
- Avoid hardcoding `container_name:` in `compose.yaml` unless strictly required, so Docker Compose can namespace containers per project.

## See also
- [docker-run](/command/docker-run)
- [docker-ps](/command/docker-ps)
- [docker-rm](/command/docker-rm)
- [docker-start](/command/docker-start)
