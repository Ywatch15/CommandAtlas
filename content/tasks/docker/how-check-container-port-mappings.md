---
slug: how-check-container-port-mappings
question: How do I see which host ports are mapped to a running container?
alsoAsked:
  - check mapped ports of running docker container
  - docker port command explained
  - find random host port assigned to container docker
  - see port bindings of container in docker ps
  - why is container port not accessible from host
  - check IPv4 and IPv6 port mappings docker
  - list exposed vs published ports of container
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-ps, docker-ps ]
relatedTasks: [ how-run-container-in-background, how-list-running-and-stopped-containers, how-inspect-container-ip-and-config ]
status: draft
---

## Short answer
Run `docker port <container>` to list all host-to-container port mappings for a running container, or pass a container port (`docker port <container> 80/tcp`) to inspect a specific mapping.

```bash
docker port web-server
```

## Platforms

### Any shell

#### Steps
1. List all published port mappings for a running container:
   ```bash
   docker port web-server
   ```
   > Prints each container port and protocol on the left and its mapped host IP and port on the right (for example, `80/tcp -> 0.0.0.0:8080` and `80/tcp -> [::]:8080`).

2. Check the exact host binding for a single container port:
   ```bash
   docker port web-server 80/tcp
   ```
   > Prints only the bound host address(es) for port `80/tcp` (such as `127.0.0.1:8080` or `0.0.0.0:54321` when Docker picked an automatic port).

3. Cross-check container status and port summary alongside other running containers:
   ```bash
   docker ps --filter "name=web-server" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
   ```
   > Displays the container name, uptime status, and formatted `PORTS` column together.

#### Variations
- Connect directly to the mapped host port on IPv4 localhost: `curl -sI "http://$(docker port web-server 80/tcp | head -n 1)"`
- Inspect both published ports and internal container port configuration in JSON: `docker inspect --format '{{json .NetworkSettings.Ports}}' web-server`

## How it works
`docker port` queries the Docker daemon for the active NAT port-forwarding bindings (`HostConfig.PortBindings` / runtime network settings) attached to a running container. A port listed in a `Dockerfile`'s `EXPOSE` instruction is only informational metadata—it is not reachable from the host unless published with `-p` or `--publish`.

## Common mistakes
- Assuming a `Dockerfile` `EXPOSE 3000` line automatically publishes port `3000` to your host machine; `EXPOSE` documents the port the container listens on internally, whereas `-p 3000:3000` publishes it to the host.
- Running `docker port` on a *stopped* container and getting empty output; once a container stops, its active host port bindings are released—inspect the configured bindings on a stopped container with `docker inspect --format '{{json .HostConfig.PortBindings}}' <container>` instead.
- Seeing `127.0.0.1:8080` in `docker port` and wondering why another machine on your LAN cannot reach port `8080`; binding to `127.0.0.1` restricts host access strictly to loopback connections on the host machine itself.

## See also
- [docker-ps](/command/docker-ps)
- [docker-ps](/command/docker-ps)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
- [How do I find a container's internal IP address, mounts, and full JSON configuration?](/how/how-inspect-container-ip-and-config)
