---
slug: how-override-container-entrypoint-for-debugging
question: A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?
alsoAsked:
  - docker run override entrypoint with sh or bash
  - debug crashing docker container that exits immediately
  - cannot docker exec into exited container fix
  - inspect files inside image that fails on startup
  - docker run --entrypoint sh -it image
  - test startup command manually inside container
  - bypass docker entrypoint script on boot
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-run, docker-exec]
relatedTasks:
  [
    how-run-command-as-root-inside-container,
    how-debug-distroless-or-minimal-container,
    how-create-image-from-modified-container,
  ]
status: draft
---

## Short answer
Start a fresh temporary container from the same image with `--entrypoint sh` (and `--rm` so it cleans up on exit) to open an interactive shell before the crashing startup script runs.

```bash
docker run --rm -it --entrypoint sh my-app:latest
```

## Steps
1. Launch a temporary interactive shell overriding the image's `ENTRYPOINT`:
   ```bash
   docker run --rm -it --entrypoint sh my-app:latest
   ```
   > Bypasses the failing entrypoint/command and opens an interactive shell inside the image's filesystem.

2. Inspect the original `ENTRYPOINT` and `CMD` in another terminal if you want to run them step by step:
   ```bash
   docker inspect --format '{{.Config.Entrypoint}} {{.Config.Cmd}}' my-app:latest
   ```
   > Prints the exact startup binary and arguments defined in the image so you can execute and debug them manually inside the shell.

3. Check environment variables, file permissions, or missing config files inside the shell before exiting:
   ```bash
   ls -la /app && env | sort
   ```
   > Reveals missing files, bad permissions, or unset environment variables; typing `exit` removes the temporary container automatically (`--rm`).

## How it works
`docker exec` only works on *running* containers, so a container that crashes immediately on boot exits before you can attach. Passing `--entrypoint sh` to `docker run` replaces the image's `ENTRYPOINT` and clears its `CMD` for that one container, keeping PID 1 alive as an interactive shell so you can inspect the exact runtime environment.

## Variations
- Override entrypoint with `bash` instead of `sh`: `docker run --rm -it --entrypoint bash my-app:latest`
- Also pass the same environment file and volume mounts used in production so the shell sees identical state: `docker run --rm -it --env-file .env -v my_vol:/data --entrypoint sh my-app:latest`
- Override the entrypoint on an *existing* stopped container's filesystem by snapshotting it first with `docker commit` and running `--entrypoint sh` on the snapshot.

## Common mistakes
- Passing `sh` *after* the image name (`docker run --rm -it my-app:latest sh`) when the image defines an `ENTRYPOINT`—Docker passes `sh` as an argument *to* the crashing `ENTRYPOINT` instead of replacing it. Always use `--entrypoint sh` *before* the image name.
- Debugging inside a `docker run` container without passing the `-v` volumes or `--env-file` used by your failing container, leading to false conclusions.
- Forgetting `--rm` while iterating on debug containers, leaving dozens of stopped containers cluttering `docker ps -a`.

## See also
- [docker-run](/command/docker-run)
- [docker-exec](/command/docker-exec)
- [My container runs as a non-root user—how do I exec in as root to debug or install a tool?](/how/how-run-command-as-root-inside-container)
- [My container has no bash, sh, or curl installed—how do I debug its network or filesystem from another container?](/how/how-debug-distroless-or-minimal-container)
