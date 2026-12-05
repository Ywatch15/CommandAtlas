---
slug: how-create-custom-bridge-network
question: How do I put two containers on the same custom network so they can talk by container name?
alsoAsked:
  - connect two docker containers by name on custom network
  - docker network create bridge explained
  - container to container DNS resolution not working default bridge
  - link containers over private network without exposing port to host
  - list and inspect docker networks
  - communicate between api and redis container by name
  - isolate containers on separate bridge networks docker
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-network, docker-run ]
relatedTasks: [ how-connect-running-container-to-network, how-debug-container-dns-and-networking, how-run-container-in-background ]
status: draft
---

## Short answer
Create a custom bridge network with `docker network create <network-name>`, then pass `--network <network-name>` to both containers so they can reach each other by `--name` via Docker's built-in DNS.

```bash
docker network create app-net && docker run -d --name cache --network app-net redis:7-alpine && docker run -d --name web --network app-net nginx:alpine
```

## Platforms

### Any shell

#### Steps
1. Create a user-defined bridge network:
   ```bash
   docker network create app-net
   ```
   > Creates a dedicated isolated bridge network named `app-net` and prints its network ID.

2. Start two containers on `app-net` using clear `--name` values (without needing `-p` on internal services like Redis or a database if the host does not need direct port access):
   ```bash
   docker run -d --name cache --network app-net redis:7-alpine && docker run -d --name web --network app-net nginx:alpine
   ```
   > Connects both `cache` and `web` to `app-net` with automatic DNS resolution between their container names.

3. Test name resolution and connectivity from `web` to `cache` (for example, pinging `cache` or checking TCP port `6379`):
   ```bash
   docker exec web ping -c 2 cache
   ```
   > Resolves `cache` to its IP on `app-net` and prints ICMP replies (`0% packet loss`).

4. List networks and inspect which containers are connected to `app-net`:
   ```bash
   docker network ls && docker network inspect --format '{{range .Containers}}{{.Name}} ({{.IPv4Address}}){{"\n"}}{{end}}' app-net
   ```
   > Lists all Docker networks and prints each connected container's name and IPv4 address on `app-net`.

#### Variations
- Assign a secondary network alias on a container (useful when multiple containers share a role): `docker run -d --name api-v2 --network app-net --network-alias api my-api:2.0`
- Create a custom bridge network with a custom subnet: `docker network create --subnet 172.28.0.0/16 app-net`
- Remove an unused custom network once no containers are attached: `docker network rm app-net`

## How it works
User-defined bridge networks run an embedded Docker DNS server that resolves container names (and network aliases) to container IPs for containers attached to that same network—a feature not provided on the legacy default `bridge` network. Containers on different custom networks are isolated from one another unless explicitly connected to a shared network.

## Common mistakes
- Leaving containers on Docker's default `bridge` network and expecting them to resolve each other by `--name`; automatic container-name DNS resolution works on *user-defined* networks (`docker network create`), not the default `bridge` network.
- Exposing internal databases or Redis ports with `-p 6379:6379` when only sibling containers on `app-net` need to reach them; containers on the same custom network can already communicate over port `6379` without publishing the port to the host.
- Trying to remove a network (`docker network rm app-net`) while a container (even a stopped one) is still attached to it; disconnect or remove the attached containers first.

## See also
- [docker-network](/command/docker-network)
- [docker-run](/command/docker-run)
- [How do I attach an already-running container to a second Docker network without restarting it?](/how/how-connect-running-container-to-network)
- [Container-to-container requests are failing—how do I verify Docker's internal DNS resolution and network connectivity?](/how/how-debug-container-dns-and-networking)
