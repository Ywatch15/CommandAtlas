---
slug: how-restart-container-without-recreating
question: How do I restart a stuck container without losing its filesystem or configuration?
alsoAsked:
  - restart running docker container
  - docker restart vs recreate container
  - reload hung container with custom timeout
  - restart stopped container in docker
  - check container uptime after docker restart
  - does docker restart keep environment variables and ports
  - force restart stuck container docker
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-restart, docker-ps ]
relatedTasks: [ how-stop-and-remove-container, how-set-container-restart-policy, how-run-container-in-background ]
status: draft
---

## Short answer
Run `docker restart <container>` to stop and start the container's main process in place while preserving its container ID, IP settings, port mappings, mounts, and writable layer.

```bash
docker restart web-server
```

## Platforms

### Any shell

#### Steps
1. Restart the container cleanly (defaulting to a 10-second stop grace period):
   ```bash
   docker restart web-server
   ```
   > Sends `SIGTERM` to the container's main process (falling back to `SIGKILL` after the grace timeout if it hangs), starts it again with the original configuration, and prints `web-server`.

2. Use a longer grace timeout (`-t`) if your application needs more time to drain active requests before shutting down:
   ```bash
   docker restart -t 30 api-service
   ```
   > Waits up to 30 seconds for `api-service` to exit gracefully before sending `SIGKILL`, then starts it again.

3. Confirm the container is back up with a fresh uptime counter:
   ```bash
   docker ps --filter "name=api-service"
   ```
   > Shows `api-service` with status `Up Less than a second` (or `Up ... seconds`) and its original port mappings intact.

#### Variations
- Restart multiple containers in one command: `docker restart web-server api-service`
- Restart a container that is currently in `Exited` state: `docker restart stopped-worker`
- Check whether a container restarted automatically on its own earlier: inspect `RestartCount` with `docker inspect --format '{{.RestartCount}}' <container>` or view `docker ps -a`.

## How it works
`docker restart` executes a stop followed by a start on the *existing* container object rather than deleting and recreating it. That means its container ID, network configuration, mounted volumes, and any temporary files written to its writable layer stay intact—whereas image updates, `Dockerfile` changes, or new `-p`/`-e` flags require recreating the container.

## Common mistakes
- Expecting `docker restart` to pick up a newly built image tag or a changed `Dockerfile`/`-e` flag; `docker restart` reuses the existing container definition—stop and remove the old container (or run `docker compose up -d`) to apply image or config changes.
- Using a very short timeout (`-t 1`) on a stateful worker or database container—**warning:** cutting the grace period short can force `SIGKILL` before in-flight writes or connections close cleanly. Use a generous timeout (`-t 30`) for graceful shutdowns.
- Restarting a container without checking `docker logs` first when trying to understand why it became stuck; capture recent logs before restarting if you need to diagnose the root cause.

## See also
- [docker-restart](/command/docker-restart)
- [docker-ps](/command/docker-ps)
- [How do I gracefully stop a running container and delete it afterward?](/how/how-stop-and-remove-container)
- [How do I configure a container to restart automatically after a crash or server reboot?](/how/how-set-container-restart-policy)
