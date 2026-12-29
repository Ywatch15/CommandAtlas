---
slug: err-docker-executable-file-not-found-in-path
title: "exec: \"<x>\": executable file not found in $PATH"
tool: docker
category: docker
platforms: [any]
difficulty: intermediate
signatures:
- "exec: \"<x>\": executable file not found in $PATH"
- "OCI runtime exec failed: exec failed: unable to start container process: exec: \"<x>\": executable file not found in $PATH: unknown"
- "docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: exec: \"<x>\": executable file not found in $PATH: unknown."
alsoSeenAs:
- docker exec bash executable file not found in PATH
- alpine container bash not found in PATH
- docker run oci runtime create failed executable file not found
- distroless container has no sh or bash
commands: [docker-run, docker-exec, docker-build, docker-inspect]
relatedTasks: [how-build-multi-platform-image-arm-amd64, how-check-container-processes-from-host, how-debug-container-dns-and-networking]
relatedErrors: [err-docker-exec-format-error, err-docker-container-not-running]
status: draft
---

## What it means
The container runtime tried to launch `<x>` as the container's entrypoint, command, or `docker exec` target, but no executable file with that name exists in any directory listed in the container's `$PATH`.

## Likely causes
1. You ran `docker exec -it <container> bash` against an Alpine or minimal image that only ships with `/bin/sh` (not `bash`).
2. The image is `distroless` or `scratch`, which intentionally contains no shell (`sh`/`bash`) or standard CLI utilities at all.
3. In your `Dockerfile`, `CMD` or `ENTRYPOINT` uses JSON exec form with shell syntax (`CMD ["node app.js"]` instead of `CMD ["node", "app.js"]`), so Docker looks for a literal binary named `"node app.js"`.
4. The required binary was not installed in the final multi-stage `Dockerfile` stage, or its path is not on `$PATH`.

## How to fix it

### 1. Try /bin/sh instead of bash when using docker exec
```bash
docker exec -it myapp /bin/sh
```
> Opens a shell inside Alpine and minimal Debian containers where `bash` is not installed.

### 2. Inspect the image's configured ENTRYPOINT, CMD, and PATH
```bash
docker inspect --format 'Entrypoint={{json .Config.Entrypoint}} Cmd={{json .Config.Cmd}} Env={{json .Config.Env}}' myapp:1.0
```
> Reveals whether `CMD`/`ENTRYPOINT` accidentally combined a command and its arguments into one quoted string, or whether `PATH` omits the folder holding your binary.

### 3. Fix Dockerfile exec-form arrays or copy the binary into the final stage
```bash
# Bad:  CMD ["node server.js"]
# Good: CMD ["node", "server.js"]
docker build -t myapp:1.0 .
```
> Splits executable and arguments into separate JSON array elements so the OCI runtime resolves `node` on `$PATH` cleanly.

### 4. Debug distroless or scratch containers using a sidecar or debug image
```bash
docker inspect --format '{{.State.Pid}}' myapp
```
> Confirms the container is running; for `distroless` images that have no shell at all, rely on `docker logs myapp`, `docker cp`, or attach a temporary debug container sharing its network/PID namespace (`docker run --rm -it --network container:myapp busybox sh`).

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Error wording is identical because it comes from the Linux OCI runtime (`runc`) inside Docker.
- **Windows (Git Bash / MSYS2):** Git Bash can rewrite `/bin/sh` into `C:/Program Files/Git/usr/bin/sh` and trigger `executable file not found in $PATH`. Prefix the command with `MSYS_NO_PATHCONV=1 docker exec -it myapp /bin/sh` or pass plain `sh`.

## Prevent it
- Always split `ENTRYPOINT` and `CMD` JSON arrays into one token per element (`["python3", "app.py"]`).
- Use `sh` by default in `docker exec` troubleshooting docs and scripts.

## See also
- [docker-exec](/command/docker-exec)
- [docker-run](/command/docker-run)
- [docker-build](/command/docker-build)
- [docker-inspect](/command/docker-inspect)
