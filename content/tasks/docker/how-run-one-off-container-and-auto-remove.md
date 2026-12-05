---
slug: how-run-one-off-container-and-auto-remove
question: How do I run a quick temporary container that deletes itself automatically when it exits?
alsoAsked:
  - run temporary docker container and delete on exit
  - docker run --rm explained
  - one off command inside docker container without leaving stopped container
  - run curl or dns test inside temporary alpine container
  - auto clean up container after running script docker
  - temporary interactive container --rm -it
  - why does docker run --rm not remove named volumes
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-run ]
relatedTasks: [ how-run-container-in-background, how-stop-and-remove-container, how-list-running-and-stopped-containers, how-override-container-entrypoint-for-debugging ]
status: draft
---

## Short answer
Add `--rm` to `docker run` (`docker run --rm <image> <command>`) so Docker automatically removes the container and its writable layer as soon as the command finishes.

```bash
docker run --rm alpine:latest cat /etc/alpine-release
```

## Platforms

### Any shell

#### Steps
1. Run a non-interactive one-off command inside a temporary container and auto-delete it on exit:
   ```bash
   docker run --rm alpine:latest sh -c 'apk add --no-cache curl >/dev/null && curl -I -sS https://example.com | head -n 5'
   ```
   > Runs the command, prints the response headers, and removes the container automatically when the shell exits.

2. Run an interactive one-off shell (`--rm -it`) for quick experiments that should disappear when you type `exit`:
   ```bash
   docker run --rm -it --workdir /workspace --mount type=bind,src="$(pwd)",dst=/workspace node:22-alpine sh
   ```
   > Opens an interactive shell with your current directory mounted at `/workspace` and cleans up the container automatically upon `exit`.

3. Verify no stopped container was left behind in `docker ps -a`:
   ```bash
   docker ps -a --filter "status=exited"
   ```
   > Confirms the temporary container did not remain in your exited container list.

#### Variations
- Run a one-off CLI tool on the same Docker network as your app containers to test service connectivity: `docker run --rm --network my-app-net curlimages/curl:latest -sS http://api:3000/health`
- Run a quick test with a custom temporary name (so you can spot it in `docker ps` while it runs): `docker run --rm --name quick-check alpine:latest echo "ok"`
- In Windows PowerShell, use `${PWD}` instead of `$(pwd)` when bind-mounting your current folder.

## How it works
When `--rm` is passed to `docker run`, Docker registers automatic cleanup of the container's writable layer and metadata as soon as its main process exits (regardless of whether the exit code is `0` or non-zero). It only cleans up the container itself—never the underlying image or any named volumes attached to it.

## Common mistakes
- Using `--rm` on a container whose crash logs you want to inspect afterward; because `--rm` deletes the container immediately when its process exits, a failing container disappears along with its container logs—omit `--rm` when debugging a startup crash.
- Assuming `--rm` deletes named volumes (`-v my-data:/data`); `--rm` only removes the container (and anonymous volumes unless configured otherwise), while named volumes persist until explicitly removed with `docker volume rm`.
- Using `--rm` together with `-d` (detached mode) without realizing the container will vanish the moment its startup command finishes; `--rm` and `-d` are valid together, but if the main process exits immediately, you may never see the container in `docker ps`.

## See also
- [docker-run](/command/docker-run)
- [How do I gracefully stop a running container and delete it afterward?](/how/how-stop-and-remove-container)
- [How do I see all currently running containers as well as stopped ones?](/how/how-list-running-and-stopped-containers)
- [A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?](/how/how-override-container-entrypoint-for-debugging)
