---
slug: how-debug-container-dns-and-networking
question: Container-to-container requests are failing—how do I verify Docker's internal DNS resolution and network connectivity?
alsoAsked:
  - debug docker container DNS resolution failing
  - container cannot reach another container by name
  - check which docker network a container is on
  - test connection between two docker containers
  - docker embedded DNS 127.0.0.11 troubleshooting
  - why does localhost fail between docker containers
  - inspect docker bridge network connected containers
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-network, docker-exec, docker-inspect ]
relatedTasks: [ how-connect-running-container-to-network, how-debug-distroless-or-minimal-container, how-run-one-off-command-in-compose-service ]
status: draft
---

## Short answer
Inspect the target network with `docker network inspect <network>` to confirm both containers share the same *user-defined* network, then test DNS lookup and TCP connectivity from inside the caller container (or a `netshoot` sidecar).

```bash
docker network inspect app-net --format '{{range .Containers}}{{.Name}}={{.IPv4Address}} {{end}}'
```

## Platforms

### Any shell

#### Steps
1. Verify which networks each container is attached to (containers on different networks—or on the default `bridge`—cannot resolve each other by name):
   ```bash
   docker inspect --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}={{$v.IPAddress}} {{end}}' api db
   ```
   > Prints each container's attached networks and IPs so you confirm both share a common user-defined network.

2. Inspect all containers and aliases registered on that network:
   ```bash
   docker network inspect app-net
   ```
   > Lists every connected container, subnet/gateway CIDR, and IPv4 address on `app-net`.

3. Test DNS resolution and TCP port reachability from inside the calling container (or attach `nicolaka/netshoot` via `--network container:api` if `api` is minimal):
   ```bash
   docker exec api sh -c 'getent hosts db && nc -vz -w 3 db 5432'
   ```
   > Verifies Docker's embedded DNS (`127.0.0.11`) resolves `db` to its container IP and completes a TCP handshake on port `5432`.

#### Variations
- Attach an ephemeral diagnostic container directly to `api`'s network namespace when `api` lacks `nc`, `dig`, or `sh`: `docker run --rm -it --network container:api nicolaka/netshoot`
- Attach a missing running container onto the shared network without restarting it: `docker network connect app-net api`
- Test internal HTTP health endpoints between containers: `docker exec web curl -sv --connect-timeout 3 http://api:8080/health`

## How it works
Containers placed on a user-defined Docker bridge (or Docker Compose default network) receive `/etc/resolv.conf` pointing to Docker's embedded DNS server at `127.0.0.11`, which resolves container names and Compose service names automatically. Containers on the legacy default `bridge` network lack embedded DNS and can only reach each other by IP unless moved to a user-defined network.

## Common mistakes
- Calling `http://localhost:5432` or `127.0.0.1:8080` from inside one container expecting it to reach *another* container; inside each container, `localhost` refers strictly to that container's own loopback interface—always use the target Compose service name or container name (such as `db:5432`).
- Connecting to the *host-mapped* port (`-p 15432:5432`) instead of the container's *internal* listening port (`5432`) when communicating container-to-container over a Docker network.
- Putting containers on the default `bridge` network (via plain `docker run` without `--network`) and expecting `ping db` or `curl http://api` to resolve by name; create a user-defined network (`docker network create app-net`) or use Docker Compose.

## See also
- [docker-network](/command/docker-network)
- [docker-exec](/command/docker-exec)
- [docker-inspect](/command/docker-inspect)
- [How do I attach an already-running container to a second Docker network without restarting it?](/how/how-connect-running-container-to-network)
- [My container has no bash, sh, or curl installed—how do I debug its network or filesystem from another container?](/how/how-debug-distroless-or-minimal-container)
