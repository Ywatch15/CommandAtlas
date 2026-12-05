---
slug: how-connect-running-container-to-network
question: How do I attach an already-running container to a second Docker network without restarting it?
alsoAsked:
  - connect running docker container to another network
  - attach container to bridge network without restart
  - docker network connect container with alias
  - fix container cannot resolve service on different docker network
  - disconnect container from docker network
  - link two running docker containers on custom network
  - add running container to docker compose network
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-network, docker-inspect ]
relatedTasks: [ how-debug-container-dns-and-networking, how-view-running-containers ]
status: draft
---

## Short answer
Run `docker network connect <network> <container>` to attach a live container to an additional user-defined network immediately without restarting it.

```bash
docker network connect app-backend api
```

## Platforms

### Any shell

#### Steps
1. List available Docker networks to confirm the exact target network name:
   ```bash
   docker network ls
   ```
   > Displays all networks (`bridge`, `app-backend`, etc.) and their drivers.

2. Connect the running container to the target network (optionally adding a DNS alias):
   ```bash
   docker network connect --alias api-v2 app-backend api
   ```
   > Adds a virtual network interface inside `api` attached to `app-backend` with zero downtime.

3. Verify the container's attached networks and assigned IP addresses:
   ```bash
   docker inspect --format '{{json .NetworkSettings.Networks}}' api
   ```
   > Prints the JSON map of every network `api` belongs to along with its IP address on each network.

#### Variations
- Assign a static IP address when connecting to a network with a custom subnet: `docker network connect --ip 172.28.0.15 app-backend api`
- Detach a container from a network without stopping it: `docker network disconnect app-backend api`
- Connect a standalone container to a Docker Compose project's network: check the full prefixed network name in `docker network ls` (such as `myproject_default`) and run `docker network connect myproject_default debug-tool`.

## How it works
Docker attaches a new virtual Ethernet (`veth`) pair to the running container's network namespace and registers the container's name (and any `--alias`) in the user-defined network's embedded DNS server (`127.0.0.11`). Existing connections on the container's original network stay uninterrupted.

## Common mistakes
- Connecting two containers on the default `bridge` network and expecting them to resolve each other by container name; Docker's embedded DNS name resolution only works on *user-defined* networks (`docker network create <name>`), not the legacy default `bridge`.
- Disconnecting a container from its only network (`docker network disconnect bridge api`) and losing all network access without realizing it has no remaining interface.
- Hardcoding the container's bridge IP address instead of using its container name or `--alias`; Docker IPs can change across container restarts, whereas container names resolve dynamically on user-defined networks.

## See also
- [docker-network](/command/docker-network)
- [docker-inspect](/command/docker-inspect)
- [Container-to-container requests are failing—how do I verify Docker's internal DNS resolution and network connectivity?](/how/how-debug-container-dns-and-networking)
