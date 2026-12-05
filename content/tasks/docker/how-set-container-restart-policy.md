---
slug: how-set-container-restart-policy
question: How do I configure a container to restart automatically after a crash or server reboot?
alsoAsked:
  - auto restart docker container on crash or reboot
  - docker run --restart unless-stopped vs always
  - update restart policy on existing container docker update
  - stop container with unless-stopped policy permanently
  - why did container not restart after server reboot docker
  - docker restart policies no on-failure always unless-stopped
  - check restart policy of running container
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-run, docker-run ]
relatedTasks: [ how-restart-container-without-recreating, how-stop-and-remove-container, how-diagnose-container-oom-killed-exit-137 ]
status: draft
---

## Short answer
Pass `--restart unless-stopped` on `docker run` when creating a container, or update an existing container's policy in place with `docker update --restart unless-stopped <container>`.

```bash
docker run -d --name web-server --restart unless-stopped -p 8080:80 nginx:alpine
```

## Platforms

### Any shell

#### Steps
1. Start a container with `--restart unless-stopped` so it restarts on crashes and daemon/host reboots unless you explicitly stop it:
   ```bash
   docker run -d --name web-server --restart unless-stopped -p 8080:80 nginx:alpine
   ```
   > Configures the daemon restart policy when creating `web-server`.

2. Update the restart policy on an *already-existing* container without recreating it:
   ```bash
   docker update --restart unless-stopped web-server
   ```
   > Updates the stored restart policy on `web-server` and prints `web-server`.

3. Confirm the active restart policy on the container:
   ```bash
   docker inspect --format '{{.HostConfig.RestartPolicy.Name}} (MaxRetryCount={{.HostConfig.RestartPolicy.MaximumRetryCount}})' web-server
   ```
   > Prints `unless-stopped (MaxRetryCount=0)`.

#### Variations
- Restart only when the container exits with a non-zero error code (up to 5 retries): `docker update --restart on-failure:5 worker`
- Disable automatic restarts on an existing container: `docker update --restart no web-server`
- Restart a container you manually stopped while using `--restart unless-stopped`: run `docker start <container>` (or `docker restart <container>`).

## How it works
The Docker daemon (`dockerd`) monitors container exits and daemon startup. With `unless-stopped`, Docker automatically restarts a container if it exits (including via crash or OOM kill) or when the daemon restarts—*unless* the container was manually stopped (`docker stop`) prior to the daemon restarting. With `always`, Docker even restarts a manually stopped container when the Docker daemon next starts.

## Common mistakes
- Using `--restart always` on a container and wondering why it comes back up after a host reboot even after you ran `docker stop` earlier; `always` restarts containers on daemon startup even when previously stopped manually—use `unless-stopped` instead when you want manual stops respected across reboots.
- Putting a broken entrypoint or bad config inside a `--restart always` or `unless-stopped` container and creating a tight crash loop that burns CPU and fills logs; inspect crash logs with `docker logs --tail 50 <container>` and update the policy to `no` (`docker update --restart no <container>`) while debugging.
- Expecting a restart policy to run if the *Docker daemon itself* is disabled or not running on boot; ensure the host's `docker` service is enabled at boot (`sudo systemctl enable docker` on Linux).

## See also
- [docker-run](/command/docker-run)
- [docker-run](/command/docker-run)
- [How do I restart a stuck container without losing its filesystem or configuration?](/how/how-restart-container-without-recreating)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
