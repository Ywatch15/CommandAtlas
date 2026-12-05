---
slug: how-copy-files-to-or-from-container
question: How do I copy a config file or log between my host machine and a container?
alsoAsked:
  - copy file from docker container to host
  - docker cp command copy file into container
  - extract log file out of stopped docker container
  - copy directory between host and running container docker
  - overwrite nginx config inside container with docker cp
  - docker cp symlink behavior linux macos windows
  - transfer files from container without volume
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-cp ]
relatedTasks: [ how-mount-local-folder-into-container, how-run-container-in-background, how-list-running-and-stopped-containers ]
status: draft
---

## Short answer
Run `docker cp <container>:<container-path> <host-path>` to copy files out of a container, or `docker cp <host-path> <container>:<container-path>` to copy files into a container (even when the container is stopped).

```bash
docker cp web-server:/var/log/nginx/access.log ./access.log
```

## Platforms

### Any shell

#### Steps
1. Copy a log or configuration file out of a container onto your host machine:
   ```bash
   docker cp web-server:/var/log/nginx/access.log ./access.log
   ```
   > Copies `/var/log/nginx/access.log` from `web-server` into `./access.log` on your host and prints no output on success.

2. Copy a local file or directory into a container:
   ```bash
   docker cp ./nginx.conf web-server:/etc/nginx/conf.d/default.conf
   ```
   > Writes `./nginx.conf` into the container's writable layer at `/etc/nginx/conf.d/default.conf` without requiring a running shell inside the container.

3. Reload or restart the service inside the container if it reads configuration at startup or on reload:
   ```bash
   docker exec web-server nginx -s reload
   ```
   > Applies the copied configuration cleanly inside the running container.

#### Variations
- Copy the *contents* of a container directory into an existing host folder without creating a nested subfolder: `docker cp web-server:/etc/nginx/. ./nginx-backup/`
- Preserve original file ownership and permissions when copying from a container to the host: `docker cp -a web-server:/app/output ./output`
- Follow symbolic links when copying out of a container instead of copying the symlink itself: `docker cp -L web-server:/app/current-log.log ./current-log.log`

## How it works
`docker cp` streams file or directory archives directly between the host filesystem and a container's filesystem via the Docker daemon API. Unlike `docker exec`, it works on both running and stopped containers and does not require a shell (`sh` or `bash`) inside the image.

## Common mistakes
- Relying on `docker cp` to persist application data or configuration changes permanently; changes made inside a container's writable layer disappear when the container is recreated or removed, and are not included in your `Dockerfile`—use bind mounts or named volumes for ongoing work.
- Forgetting the colon (`:`) separating the container name from the in-container path (`docker cp ./config.json web-server/etc/app/config.json`), which copies `./config.json` to a local file on your host instead of into the container.
- Using `docker cp` on paths backed by special virtual filesystems inside a container (such as `/proc` or `/sys`), which can fail or copy pseudo-files rather than normal disk files.

## See also
- [docker-cp](/command/docker-cp)
- [How do I mount a local directory into a container so code changes sync live?](/how/how-mount-local-folder-into-container)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
