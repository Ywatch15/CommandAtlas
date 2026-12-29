---
slug: err-docker-port-already-allocated
title: "Bind for <x>:<x> failed: port is already allocated"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Bind for <x>:<x> failed: port is already allocated"
- "Error response from daemon: driver failed programming external connectivity on endpoint <x> (<x>): Bind for <x>:<x> failed: port is already allocated"
- "Error starting userland proxy: listen tcp4 <x>:<x>: bind: address already in use"
alsoSeenAs:
- docker run failed port is already allocated
- docker compose up bind for 0.0.0.0:8080 failed port already allocated
- docker error starting userland proxy address already in use
- cannot start container because port 3000 or 5432 is busy
commands: [docker-run, docker-compose, docker-ps, docker-stop]
relatedTasks: [how-check-container-port-mappings, how-check-docker-version-and-daemon-info, how-debug-distroless-or-minimal-container]
relatedErrors: [err-docker-container-name-already-in-use, err-docker-daemon-not-running]
status: draft
---

## What it means
Docker tried to publish a container port onto a host port (for example, `-p 8080:80`), but another container or host process is already listening on that same host IP and port.

## Likely causes
1. Another running Docker container is already publishing the same host port.
2. A local service on your host (such as Nginx, PostgreSQL, or a local dev server) is already bound to that port.
3. Two services inside the same `compose.yaml` file map to the same host port.
4. On Windows, Hyper-V or WSL reserved an excluded port range that includes your target port.

## How to fix it

### 1. Check whether another container is using the port
```bash
docker ps --format "table {{.ID}}\t{{.Names}}\t{{.Ports}}"
```
> Lists all running containers and their host port bindings. Look for the conflicting port (for example, `0.0.0.0:8080->80/tcp`).

### 2. Stop the conflicting container if it is no longer needed
```bash
docker stop <container-name>
```
> Stops the container and releases the host port cleanly.

### 3. Find a non-Docker process holding the port on the host
```bash
sudo ss -tulpn 'sport = :8080'
```
> Shows the exact process name and PID listening on port `8080` on Linux (on macOS, run `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN`). Stop that service or choose a different host port.

### 4. Publish the container on a different free host port
```bash
docker run -d --name myapp -p 127.0.0.1:8081:80 nginx
```
> Maps host port `8081` to container port `80` (the right side stays `80`; only the left host port changes).

## Platform notes
- **PowerShell and cmd:** Find which Windows process holds port `8080` with `Get-NetTCPConnection -LocalPort 8080 | Select-Object LocalAddress,LocalPort,State,OwningProcess` (or `netstat -ano | findstr :8080` in `cmd`). If nothing listens on the port yet Docker still fails, check Windows excluded port ranges with `netsh interface ipv4 show excludedportrange protocol=tcp`.
- **macOS:** Use `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN` instead of `ss`.

## Prevent it
- Bind development containers to distinct ports or localhost (`-p 127.0.0.1:8081:80`) and stop unused Compose stacks with `docker compose down`.

## See also
- [docker-run](/command/docker-run)
- [docker-compose](/command/docker-compose)
- [docker-ps](/command/docker-ps)
- [docker-stop](/command/docker-stop)
