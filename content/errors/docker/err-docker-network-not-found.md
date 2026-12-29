---
slug: err-docker-network-not-found
title: "Error response from daemon: network <x> not found"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "Error response from daemon: network <x> not found"
- "network <x> declared as external, but could not be found"
alsoSeenAs:
- docker run network not found
- docker compose external network could not be found
- container fails to start after docker network prune
- docker start fails because old network was removed
commands: [docker-network, docker-run, docker-compose, docker-inspect]
relatedTasks: [how-connect-running-container-to-network, how-create-custom-bridge-network, how-debug-container-dns-and-networking]
relatedErrors: [err-docker-daemon-not-running, err-docker-container-not-running]
status: draft
---

## What it means
You asked Docker to attach a container to a named network (via `--network <x>` or `compose.yaml`), or restarted a container whose previous network was deleted, and no network with that name or ID exists on the daemon.

## Likely causes
1. The user-defined bridge network has not been created yet (common when a `compose.yaml` marks a network as `external: true`).
2. `docker system prune` or `docker network prune` deleted the unused network while the container was stopped, so `docker start` now fails.
3. There is a typo in the network name or a Compose project-name prefix mismatch (for example, `myproject_app-net` vs `app-net`).

## How to fix it

### 1. List all existing Docker networks
```bash
docker network ls
```
> Prints every available network name, ID, and driver so you can spot spelling or Compose prefix differences immediately.

### 2. Create the missing user-defined bridge network
```bash
docker network create app-net
```
> Creates `app-net` and prints its network ID so `docker run --network app-net` and `docker compose up` can attach to it.

### 3. Reconnect a stopped container whose old network was pruned
```bash
docker network connect app-net myapp && docker start myapp
```
> Attaches `myapp` to the recreated network before starting it (if the container still references the deleted network ID, disconnect the stale reference or recreate the container).

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms.

## Prevent it
- Let Docker Compose manage project-scoped networks automatically unless two separate Compose stacks genuinely need to share an `external: true` network.
- Recreate containers with `docker compose up -d` after running `docker system prune`.

## See also
- [docker-network](/command/docker-network)
- [docker-run](/command/docker-run)
- [docker-compose](/command/docker-compose)
- [docker-inspect](/command/docker-inspect)
