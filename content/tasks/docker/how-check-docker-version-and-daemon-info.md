---
slug: how-check-docker-version-and-daemon-info
question: How do I check my Docker version, storage driver, and whether the Docker daemon is running?
alsoAsked:
  - check if docker daemon is running linux macos windows
  - docker version vs docker info explained
  - cannot connect to the docker daemon error fix
  - check docker storage driver and root directory
  - get docker client and server version numbers
  - check total CPUs and RAM available to docker
  - verify docker installation works from terminal
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-ps, docker-ps ]
relatedTasks: [ how-monitor-container-cpu-and-ram-usage, how-check-docker-disk-usage-and-prune, how-switch-remote-docker-hosts-with-context ]
status: draft
---

## Short answer
Run `docker version` to check client and daemon versions and connectivity, and `docker info` to inspect the storage driver, container/image counts, OS/architecture, and allocated resources.

```bash
docker version && docker info --format '{{.ServerVersion}} | Driver: {{.Driver}} | CPUs: {{.NCPU}} | Mem: {{.MemTotal}}'
```

## Platforms

### Any shell

#### Steps
1. Check both the Docker CLI (`Client`) and background daemon (`Server`) versions and confirm daemon connectivity:
   ```bash
   docker version
   ```
   > Prints `Client` version/OS/architecture followed by `Server` engine details; if `Server` fails to connect, the Docker daemon is stopped, unreachable, or requires `sudo` / permission adjustments on Linux.

2. Inspect system-wide Docker daemon details (storage driver, Docker root directory, running/stopped container counts, image count, and total CPU/memory):
   ```bash
   docker info
   ```
   > Displays daemon configuration and runtime summary including `Storage Driver`, `Docker Root Dir`, `Containers`, `Images`, `CPUs`, and `Total Memory`.

3. Extract only specific fields cleanly for quick checks or scripts:
   ```bash
   docker info --format "Driver: {{.Driver}}\nRootDir: {{.DockerRootDir}}\nCPUs: {{.NCPU}}\nMemBytes: {{.MemTotal}}"
   ```
   > Prints just the selected daemon properties without scrolling through the full `docker info` output.

#### Variations
- Check only the client version even when the daemon is offline: `docker version --format '{{.Client.Version}}'`
- On Linux, check and start the system `docker` service if the daemon is down: `systemctl is-active docker || sudo systemctl start docker`
- In Windows PowerShell, double-quote `--format` templates (`"{{.Driver}}"`).

## How it works
`docker version` queries the local CLI binary and asks the configured Docker daemon (`dockerd` or Docker Desktop's engine) for its version info. `docker info` queries the daemon for runtime state, storage driver metadata, kernel/OS details, and resource limits enforced on the daemon host.

## Common mistakes
- Seeing `Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?` on Linux and forgetting that either `docker` service needs starting (`sudo systemctl start docker`) or your user needs to be in the `docker` group and logged in again (`sudo usermod -aG docker "$USER"`).
- Confusing `docker version` with `docker info`; `docker version` confirms client/server versions and reachability, while `docker info` shows storage driver, resource totals, and daemon state.
- Assuming `Total Memory` and `CPUs` in `docker info` match your physical laptop hardware when using Docker Desktop or a VM; Docker Desktop runs inside a VM whose CPU and memory allocation you configure in Docker Desktop settings.

## See also
- [docker-ps](/command/docker-ps)
- [docker-ps](/command/docker-ps)
- [How do I check live CPU, memory, and network usage across all running containers?](/how/how-monitor-container-cpu-and-ram-usage)
- [Docker is eating gigabytes of disk space—how do I see what is using it and clean up safely?](/how/how-check-docker-disk-usage-and-prune)
- [How do I manage a remote server's Docker daemon over SSH from my local terminal using contexts?](/how/how-switch-remote-docker-hosts-with-context)
