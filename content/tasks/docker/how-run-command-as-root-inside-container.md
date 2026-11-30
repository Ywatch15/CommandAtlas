---
slug: how-run-command-as-root-inside-container
question: My container runs as a non-root user—how do I exec in as root to debug or install a tool?
alsoAsked:
  - docker exec as root user -u 0
  - open root shell in running docker container
  - permission denied inside docker exec fix
  - install debugging tools inside non-root container
  - docker exec -u root -it container sh
  - check which user docker container is running as
  - run temporary root command in running container
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-exec, docker-ps]
relatedTasks:
  [
    how-override-container-entrypoint-for-debugging,
    how-debug-distroless-or-minimal-container,
    how-view-running-containers,
  ]
status: draft
---

## Short answer
Pass `-u 0` (or `--user root`) to `docker exec -it` to open a shell or run a command as `root` inside an already-running container.

```bash
docker exec -u 0 -it my-app sh
```

## Steps
1. Find the exact container name or ID:
   ```bash
   docker ps --format "table {{.ID}}\t{{.Names}}\t{{.Status}}"
   ```
   > Lists all running containers so you copy the target container name.

2. Open an interactive root shell inside the container (use `sh` if `bash` is not installed):
   ```bash
   docker exec -u 0 -it my-app sh
   ```
   > Drops you into a `#` root prompt inside `my-app` while the container's main process continues running as its configured non-root user.

3. Confirm your effective user inside the exec session:
   ```bash
   id
   ```
   > Prints `uid=0(root) gid=0(root) groups=0(root)`.

## How it works
`docker exec` spawns a new process inside the target container's existing Linux namespaces (PID, network, mount, IPC) without restarting the container. Passing `-u 0` overrides the image's default `USER` instruction only for that exec process, using numeric UID `0` so it works even if `/etc/passwd` lacks a named `root` entry.

## Variations
- Run a single root command without opening an interactive shell: `docker exec -u 0 my-app apt-get update`
- Open a `bash` shell instead of `sh` in Debian/Ubuntu-based containers: `docker exec -u 0 -it my-app bash`
- Run as a specific non-root UID and GID inside the container: `docker exec -u 1000:1000 -it my-app sh`

## Common mistakes
- Installing packages (`apt-get install curl`) inside a running container and expecting them to survive a container recreate; container filesystem changes vanish when the container is replaced, so bake permanent tools into your `Dockerfile` or use an ephemeral sidecar debug container.
- Running `docker exec -it my-app bash` on Alpine or minimal images and hitting `executable file not found`; fall back to `sh` (or use a sidecar container if the image is distroless).
- Using `docker exec -u 0` when the container was launched with `--security-opt=no-new-privileges` or user-namespace remapping, or when a read-only root filesystem (`--read-only`) blocks package installation.

## See also
- [docker-exec](/command/docker-exec)
- [docker-ps](/command/docker-ps)
- [A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?](/how/how-override-container-entrypoint-for-debugging)
- [My container has no bash, sh, or curl installed—how do I debug its network or filesystem from another container?](/how/how-debug-distroless-or-minimal-container)
