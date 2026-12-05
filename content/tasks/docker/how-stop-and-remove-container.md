---
slug: how-stop-and-remove-container
question: How do I gracefully stop a running container and delete it afterward?
alsoAsked:
  - stop and delete docker container
  - docker stop vs docker rm explained
  - remove running container forcefully docker rm -f
  - stop container and remove its anonymous volumes
  - delete stopped container by name or ID
  - why is container still listed after docker stop
  - clean up container after testing docker
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-stop, docker-rm, docker-ps ]
relatedTasks: [ how-run-container-in-background, how-list-running-and-stopped-containers ]
status: draft
---

## Short answer
Stop the container cleanly with `docker stop <name-or-id>`, then remove its stopped container record with `docker rm <name-or-id>`.

```bash
docker stop web-server && docker rm web-server
```

## Platforms

### Any shell

#### Steps
1. Verify the exact container name or ID before stopping or removing it:
   ```bash
   docker ps -a
   ```
   > Shows active and stopped containers with their `NAMES` and `CONTAINER ID` values so you do not target the wrong container.

2. Send a graceful stop signal to the container's main process:
   ```bash
   docker stop web-server
   ```
   > Sends `SIGTERM` first (allowing the app to flush connections/state), waits up to the default 10-second grace period (`-t` to adjust), sends `SIGKILL` only if still running, and prints `web-server`.

3. Remove the stopped container (and any anonymous volumes attached to it if desired with `-v`):
   ```bash
   docker rm -v web-server
   ```
   > Deletes the container's writable filesystem layer and metadata from Docker and prints `web-server`.

4. Confirm the container no longer appears in `docker ps -a`:
   ```bash
   docker ps -a --filter "name=web-server"
   ```
   > Prints only the header row once removed.

#### Variations
- Force-remove a running container in one command without waiting for graceful shutdown: `docker rm -f web-server`
- Customize the grace timeout before `docker stop` falls back to `SIGKILL` (for example, 30 seconds): `docker stop -t 30 web-server`
- Automatically remove a container the moment it exits instead of running `docker rm` manually: pass `--rm` to `docker run` (`docker run --rm ...`).

## How it works
`docker stop` halts the container's processes—first sending `SIGTERM` so PID 1 can shut down cleanly, then `SIGKILL` after the timeout—leaving the container in `Exited` state on disk. `docker rm` deletes that stopped container's writable layer and configuration metadata, while leaving named volumes and the underlying image intact.

## Common mistakes
- Running `docker rm -f <container>` blindly on databases or stateful queues—**warning:** `-f` sends `SIGKILL` immediately without giving the process time to flush buffers or close transactions cleanly, which can corrupt unsaved data. Always run `docker stop <container>` first unless the container is completely hung.
- Expecting `docker stop <container>` to delete the container or free its port immediately while still in `Exited` state; `docker stop` only stops execution—run `docker rm <container>` afterward to remove the container entry.
- Assuming `docker rm` deletes the Docker image or named volumes; `docker rm` only deletes the container itself (and `-v` only removes *anonymous* volumes, never named volumes).

## See also
- [docker-stop](/command/docker-stop)
- [docker-rm](/command/docker-rm)
- [How do I see all currently running containers as well as stopped ones?](/how/how-list-running-and-stopped-containers)
- [How do I run a quick temporary container that deletes itself automatically when it exits?](/how/how-run-one-off-container-and-auto-remove)
- [How do I create a named Docker volume so database data survives container deletion?](/how/how-create-and-persist-named-volume)
