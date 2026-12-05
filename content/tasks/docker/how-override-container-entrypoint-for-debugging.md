---
slug: how-override-container-entrypoint-for-debugging
question: A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?
alsoAsked:
  - override docker entrypoint to get shell when container crashes
  - docker run --entrypoint sh to debug broken startup script
  - container exits immediately on start how to inspect inside
  - replace image ENTRYPOINT and CMD in docker run
  - debug failing entrypoint script in docker container
  - keep temporary debug container alive with sleep
  - why did docker run --entrypoint fail with not found
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-run ]
relatedTasks: [ how-open-shell-inside-running-container, how-run-one-off-container-and-auto-remove, how-view-and-follow-container-logs ]
status: draft
---

## Short answer
Run `docker run --rm -it --entrypoint sh <image>` to bypass a failing `ENTRYPOINT` script and drop straight into an interactive shell where you can inspect files, environment variables, and startup commands manually.

```bash
docker run --rm -it --entrypoint sh my-app:broken
```

## Platforms

### Any shell

#### Steps
1. First check the existing crash logs on the non-`--rm` container so you know what failed:
   ```bash
   docker logs --tail 50 my-app-crashed
   ```
   > Prints the last 50 lines of output before the container exited.

2. Start a temporary container from the same image with `--entrypoint sh` (or `bash`) instead of running the broken startup script:
   ```bash
   docker run --rm -it --entrypoint sh my-app:broken
   ```
   > Replaces the image's `ENTRYPOINT` with `/bin/sh` and opens an interactive shell so the container stays alive while you investigate.

3. Inside that shell, test the real startup command or inspect missing files/env vars directly:
   ```bash
   ls -la && env | sort
   ```
   > Lets you see exact file paths, permissions, and environment variables in the image environment (`exit` removes the temporary container when finished).

#### Variations
- Run a single diagnostic command and exit immediately without an interactive shell: `docker run --rm --entrypoint sh my-app:broken -c "ls -la /app && node -v"`
- Override the entrypoint *and* pass a custom startup command in one run: `docker run --rm -it --entrypoint /bin/sh my-app:broken -c "npm run start:debug"`
- Start a container in the background with a sleep loop so you can attach multiple `docker exec` sessions to it: `docker run -d --name debug-box --entrypoint sh my-app:broken -c "sleep 3600"`

## How it works
In Docker, `ENTRYPOINT` defines the executable that runs when a container starts, and `CMD` supplies default arguments to it. Passing `--entrypoint <executable>` overrides the image's configured `ENTRYPOINT` for that container run (and any trailing arguments after `<image>` become arguments to that new entrypoint—or replace `CMD` when using `sh -c`).

## Common mistakes
- Putting `--entrypoint sh` *after* the image name (`docker run --rm -it my-app:broken --entrypoint sh`), which passes `--entrypoint` and `sh` as arguments to the existing broken `ENTRYPOINT` instead of overriding it; always place `--entrypoint` *before* `<image>`.
- Passing `--entrypoint bash` on an Alpine or minimal image that only has `sh` or `ash`, resulting in `exec: "bash": executable file not found in $PATH`; use `--entrypoint sh` first.
- Leaving a temporary `--entrypoint sh ... sleep 3600` container running after finishing debugging; remember to stop and remove it (`docker rm -f debug-box`) or use `--rm` for foreground sessions.

## See also
- [docker-run](/command/docker-run)
- [How do I open an interactive bash or sh shell inside a running container?](/how/how-open-shell-inside-running-container)
- [How do I run a quick temporary container that deletes itself automatically when it exits?](/how/how-run-one-off-container-and-auto-remove)
- [How do I check a container's logs and watch new output in real time?](/how/how-view-and-follow-container-logs)
